/** Settings → Profil: account route + the section renders name/email, credit + buy link, legal links, Keluar. */
import React from "react";
(globalThis as Record<string, unknown>).React = React;
import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kuis2-profil-"));
process.env.LH_DATA_DIR = tmp;
process.env.KUIS2_DB_PATH = path.join(tmp, "rooms.db");

const { resolveGoogleHost, resetRoomDbForTests } = await import("../src/server/rooms.ts");
const { makeHostCookieValue } = await import("../src/server/room-auth.ts");
const { GET } = await import("../app/api/account/route.ts");
const { SettingsDialogBody } = await import("../components/settings/settings-dialog.tsx");
const profil = await import("../components/settings/profil-section.tsx");
const { renderToStaticMarkup } = await import("react-dom/server");

const cookieHeader = (value: string) => `kuis2_host=${encodeURIComponent(value)}`;

test("/api/account is host-gated and returns name/email/credits", async () => {
	resetRoomDbForTests();
	const anon = await GET(new Request("https://openmastery.app/api/account"));
	assert.equal(anon.status, 401);

	const created = resolveGoogleHost({ googleSub: "sub-profil-1", email: "profil@example.com", displayName: "Fitra Fep" });
	assert.ok(created.ok);
	const cookie = cookieHeader(makeHostCookieValue(created.host.id, Date.now(), 0));
	const res = await GET(new Request("https://openmastery.app/api/account", { headers: { cookie } }));
	assert.equal(res.status, 200);
	const body = (await res.json()) as { email: string; displayName: string; role: string; credits: number; checkoutReady: boolean };
	assert.equal(body.email, "profil@example.com");
	assert.equal(body.displayName, "Fitra Fep");
	assert.equal(body.credits, 0);
	assert.equal(typeof body.role, "string");
	assert.equal(typeof body.checkoutReady, "boolean");
});

test("Profil section renders identity rows, Beli kredit, legal links and Keluar", () => {
	const html = renderToStaticMarkup(<SettingsDialogBody initialSection="profil" onClose={() => {}} />);
	assert.match(html, /data-testid="section-profil"/);
	assert.match(html, /data-testid="settings-nav-profil"/);
	assert.match(html, /data-testid="profil-name"/);
	assert.match(html, /data-testid="profil-email"/);
	assert.match(html, /data-testid="profil-credit"/);
	assert.match(html, /data-testid="profil-legal"/);
	assert.match(html, /href="\/privasi"/);
	assert.match(html, /href="\/ketentuan"/);
	assert.match(html, /data-testid="logout"/);
	assert.match(html, />Keluar</);
});

test("Beli kredit links to /harga when checkout is ready, quiet note otherwise", () => {
	const { BuyCreditCta } = profil;
	const ready = renderToStaticMarkup(<BuyCreditCta checkoutReady />);
	assert.match(ready, /href="\/harga"[^>]*>Beli kredit/);
	const blocked = renderToStaticMarkup(<BuyCreditCta checkoutReady={false} />);
	assert.match(blocked, /data-testid="profil-buy-soon"/);
	assert.match(blocked, /Beli kredit · segera hadir/);
	assert.doesNotMatch(blocked, /href=/);
});
