/** SESSION STATS card: remaining credit (prepaid + free quota), zero state CTA, and Sisa → Profil. */
import React, { act, useRef } from "react";
import assert from "node:assert/strict";
import test from "node:test";
import { createRoot } from "react-dom/client";
import { parseHTML } from "linkedom";
import { StatsBar } from "../components/stats-bar.tsx";
import { InteractionLayersProvider } from "../components/interaction-layers.tsx";
import { ProfilSection } from "../components/settings/profil-section.tsx";
import { buildTurnUsage } from "../src/core/turn-limits.ts";
import type { ModelCatalogResponse, TurnUsage } from "../src/core/index.ts";

(globalThis as Record<string, unknown>).React = React;
const dom = parseHTML("<html><body></body></html>");
const idle = (cb: () => void) => setTimeout(cb, 0);
Object.assign(globalThis, { window: dom.window, document: dom.document, Element: dom.window.Element,
	HTMLElement: dom.window.HTMLElement, CustomEvent: dom.window.CustomEvent, IS_REACT_ACT_ENVIRONMENT: true,
	self: globalThis, requestIdleCallback: idle, cancelIdleCallback: (id: ReturnType<typeof setTimeout>) => clearTimeout(id) });
Object.assign(dom.window, { requestIdleCallback: idle, cancelIdleCallback: (id: ReturnType<typeof setTimeout>) => clearTimeout(id) });

const turn: TurnUsage = { id: "t1", messageId: "m1", at: "fixture", model: "fixture:a", steps: [{ inputTokens: 1000, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0, reasoningTokens: 0 }] };

test("session stats shows remaining prepaid + free quota and zero state; Profil splits buckets", async () => {
	const originalFetch = globalThis.fetch;
	const catalog: ModelCatalogResponse = { models: [], providers: [], defaults: null, slots: { strong: null, cheap: null, vision: null }, rolePins: {} as ModelCatalogResponse["rolePins"] };
	let accountCredits = 128;
	globalThis.fetch = async (input) => {
		const url = String(input);
		if (url === "/api/models") return Response.json(catalog);
		if (url === "/api/settings") return Response.json({ settings: { models: {} } });
		if (url === "/api/chats/fixture") return Response.json({ settings: {} });
		if (url === "/api/account") return Response.json({
			email: "a@example.com", displayName: "Fitra", role: "host", credits: accountCredits, checkoutReady: true,
			usage: buildTurnUsage(accountCredits === 0 ? 60 : 18, 0, Date.now(), undefined, accountCredits),
		});
		throw new Error(`unexpected fixture request ${url}`);
	};
	function Fixture({ usage, credit }: { usage: ReturnType<typeof buildTurnUsage>; credit: number }) {
		const bodyRef = useRef<HTMLDivElement>(null);
		return <div ref={bodyRef} data-testid="session-body">
			<StatsBar chatId="fixture" turns={[turn]} contextTokens={42_000} portalHostRef={bodyRef} usage={usage} credit={credit} checkoutReady />
		</div>;
	}
	const host = document.createElement("div"); document.body.append(host);
	const root = createRoot(host);
	try {
		await act(async () => root.render(<InteractionLayersProvider><Fixture usage={buildTurnUsage(18, 7, 0)} credit={128} /></InteractionLayersProvider>));
		const summary = () => host.querySelector<HTMLButtonElement>('[data-testid="stats-summary"]')!;
		await act(async () => summary().click());
		const detail = () => host.querySelector('[data-testid="stats-detail"]')!;
		assert.ok(detail());
		assert.match(detail().textContent ?? "", /Kredit terpakai sesi ini7/);
		const remaining = detail().querySelector<HTMLButtonElement>('[data-testid="stats-remaining"]')!;
		assert.equal(remaining.textContent, "sisa 128");
		assert.match(detail().textContent ?? "", /Kuota gratis pekan ini42\/60 sisa · reset Senin 00\.00 WIB/);
		assert.match(detail().textContent ?? "", /Kuota gratis sesi ini13\/20 sisa/);
		assert.equal(detail().querySelector('[data-testid="stats-blocked"]'), null);
		await act(async () => remaining.click());
		assert.equal(summary().getAttribute("aria-expanded"), "true");

		// Session-only block, prepaid 0: all three buckets rendered separately and the block is named.
		await act(async () => root.render(<InteractionLayersProvider><Fixture usage={buildTurnUsage(23, 20, 0)} credit={0} /></InteractionLayersProvider>));
		const blocked = host.querySelector('[data-testid="stats-blocked"]');
		assert.equal(blocked?.textContent, "Kuota gratis sesi ini habis");
		assert.match(host.querySelector('[data-testid="stats-free-weekly"]')?.textContent ?? "", /37\/60 sisa · reset Senin 00\.00 WIB/);
		assert.match(host.querySelector('[data-testid="stats-free-session"]')?.textContent ?? "", /0\/20 sisa/);
		assert.equal(host.querySelector('[data-testid="stats-remaining"]')?.textContent, "sisa 0");

		// Zero state: prepaid 0 and weekly free exhausted → sentence + Beli kredit CTA.
		await act(async () => root.render(<InteractionLayersProvider><Fixture usage={buildTurnUsage(60, 20, 0)} credit={0} /></InteractionLayersProvider>));
		const zero = host.querySelector('[data-testid="stats-credit-zero"]')!;
		assert.ok(zero);
		assert.match(zero.textContent ?? "", /Kredit habis\. Kuota gratis mingguan kembali Senin 00\.00 WIB\./);
		assert.equal(zero.querySelector('[data-testid="profil-buy"]')?.textContent, "Beli kredit");

		// Profil row splits the buckets: free quota (weekly left/limit) + prepaid balance.
		await act(async () => root.render(<ProfilSection />));
		await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
		assert.equal(host.querySelector('[data-testid="profil-free-credit-value"]')?.textContent, "sisa 42 dari 60");
		assert.equal(host.querySelector('[data-testid="profil-credit-value"]')?.textContent, "128");
		assert.match(host.textContent ?? "", /\(reset Senin 00\.00 WIB\)/);
		assert.match(host.textContent ?? "", /\(tidak kedaluwarsa\)/);
		accountCredits = 0;
		await act(async () => root.render(<ProfilSection key="reload" />));
		await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });
		assert.equal(host.querySelector('[data-testid="profil-free-credit-value"]')?.textContent, "sisa 0 dari 60");
		assert.equal(host.querySelector('[data-testid="profil-credit-value"]')?.textContent, "0");
		assert.match(host.querySelector('[data-testid="profil-credit-zero"]')?.textContent ?? "", /Kredit habis\. Kuota gratis mingguan kembali Senin 00\.00 WIB\./);
		assert.equal(host.querySelector('[data-testid="profil-buy"]')?.textContent, "Beli kredit");
	} finally {
		await act(async () => root.unmount()); host.remove(); globalThis.fetch = originalFetch;
	}
});
