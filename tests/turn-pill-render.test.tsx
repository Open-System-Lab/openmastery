/** SSR pins — the turn/credit pill renders ONLY for the explicit host role,
 *  carries remaining prepaid + free quota and never on guest/projector. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { TurnCounterPill } from "../components/chat.tsx";
import { buildTurnUsage } from "../src/core/turn-limits.ts";

const usage = buildTurnUsage(23, 7, 0);

describe("TurnCounterPill", () => {
	it("host: prints remaining free quota, tone normal, aria-label carries the breakdown", () => {
		const html = renderToStaticMarkup(<TurnCounterPill role="host" usage={usage} />);
		assert.match(html, /data-testid="turn-pill"/);
		assert.match(html, /data-tone="normal"/);
		assert.match(html, /Sisa kuota gratis sesi 13\/20/);
		assert.match(html, /aria-label="kuota gratis 37 dari 60 pekan ini · sesi 13 dari 20 · reset Senin 00\.00 WIB"/);
	});
	it("host amber and red tones from the same usage object", () => {
		assert.match(renderToStaticMarkup(<TurnCounterPill role="host" usage={buildTurnUsage(48, 7, 0)} />), /data-tone="amber"/);
		const zero = renderToStaticMarkup(<TurnCounterPill role="host" usage={buildTurnUsage(60, 7, 0)} />);
		assert.match(zero, /data-tone="red"/);
		assert.match(zero, /Kredit habis/);
	});
	it("host with credit: remaining prepaid + free quota; low balance turns amber", () => {
		const html = renderToStaticMarkup(<TurnCounterPill role="host" usage={buildTurnUsage(52, 7, 0)} credit={128} />);
		assert.match(html, /Sisa kredit 128 · kuota gratis 8\/60/);
		assert.match(html, /128·8\/60/);
		assert.match(html, /data-tone="normal"/);
		const low = renderToStaticMarkup(<TurnCounterPill role="host" usage={buildTurnUsage(52, 7, 0)} credit={10} />);
		assert.match(low, /data-tone="amber"/);
		assert.match(low, /Sisa kredit 10 · kuota gratis 8\/60/);
	});
	it("guest and projector never render it", () => {
		for (const role of ["guest", "projector", undefined] as const) {
			assert.equal(renderToStaticMarkup(<TurnCounterPill role={role} usage={usage} />), "");
		}
	});
});
