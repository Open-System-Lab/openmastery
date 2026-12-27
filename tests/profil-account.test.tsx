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
const { BillingHeader, PricingList } = await import("../components/pricing-list.tsx");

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
	const body = (await res.json()) as { email: string; displayName: string; role: string; credits: number; checkoutReady: boolean; usage: { weekly: { used: number; limit: number | null }; weeklyLeft: number | null; sessionLeft: number | null; credit: number; resetsAt: number } };
	assert.equal(body.email, "profil@example.com");
	assert.equal(body.displayName, "Fitra Fep");
	assert.equal(body.credits, 0);
	assert.equal(typeof body.role, "string");
	assert.equal(typeof body.checkoutReady, "boolean");
	assert.equal(body.usage.weekly.limit, 60);
	assert.equal(body.usage.weekly.used, 0);
	assert.equal(body.usage.weeklyLeft, 60);
	assert.equal(body.usage.sessionLeft, 20);
	assert.equal(body.usage.credit, 0);
	assert.equal(typeof body.usage.resetsAt, "number");
});

test("Profil section renders identity rows, Beli kredit, legal links and Keluar", () => {
	const html = renderToStaticMarkup(<SettingsDialogBody initialSection="profil" onClose={() => {}} />);
	assert.match(html, /data-testid="section-profil"/);
	assert.match(html, /data-testid="settings-nav-profil"/);
	assert.match(html, /data-testid="profil-name"/);
	assert.match(html, /data-testid="profil-email"/);
	assert.match(html, /data-testid="profil-credit"/);
	assert.match(html, /data-testid="profil-free-credit"/);
	assert.match(html, /Kuota gratis/);
	assert.match(html, /Kredit prabayar/);
	assert.match(html, /20 per sesi · reset Senin 00:00 WIB/);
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

test("Profil section renders the destructive Hapus akun zone after ordinary rows", () => {
	const html = renderToStaticMarkup(<SettingsDialogBody initialSection="profil" onClose={() => {}} />);
	assert.match(html, /data-testid="profil-danger-zone"/);
	assert.match(html, /data-testid="profil-delete-account"/);
	assert.match(html, />Hapus akun</);
	const logoutAt = html.indexOf('data-testid="profil-logout"');
	const dangerAt = html.indexOf('data-testid="profil-danger-zone"');
	assert.ok(logoutAt >= 0 && dangerAt > logoutAt, "Hapus akun is the last zone");
});

test("POST /api/account/delete deletes the host's rows, retains anonymised paid invoices, is idempotent, and leaves other hosts alone", async () => {
	const { resetRoomDbForTests, createRoom, joinGuest, setChatOwner, hostOwnsChat, hostByEmail, roomDb } = await import("../src/server/rooms.ts");
	const { hostById } = await import("../src/server/rooms.ts");
	const { createChat } = await import("../src/server/chats.ts");
	const { writeHostSettingsSection } = await import("../src/server/host-settings.ts");
	const { POST } = await import("../app/api/account/delete/route.ts");
	resetRoomDbForTests();
	const db = roomDb();
	const a = resolveGoogleHost({ googleSub: "sub-delete-a", email: "delete-a@example.com", displayName: "Hapus A" });
	const b = resolveGoogleHost({ googleSub: "sub-delete-b", email: "delete-b@example.com", displayName: "Tetap B" });
	assert.ok(a.ok && b.ok);
	assert.notEqual(a.host.id, b.host.id);

	// Host A owns a chat + room with guest/question/answer/reaction, settings, credits, invoices, file.
	const chatA = createChat("Sesi Hapus") as { id: string };
	const chatB = createChat("Sesi Tetap") as { id: string };
	setChatOwner(chatA.id, a.host.id, "teaching", "room");
	setChatOwner(chatB.id, b.host.id, "teaching", "solo");
	const room = createRoom(chatA.id, a.host.id);
	assert.ok(room.ok);
	const code = room.room.code;
	const guest = joinGuest(code, "Tamu Satu");
	assert.ok(guest.ok);
	db.prepare("INSERT INTO questions (code, tool_call_id, tool, payload, created_at) VALUES (?, 'tc1', 'quiz', '{}', ?)").run(code, Date.now());
	const qid = Number((db.prepare("SELECT id FROM questions WHERE code = ?").get(code) as { id: number }).id);
	db.prepare("INSERT INTO answers (question_id, guest_id, letters, created_at) VALUES (?, ?, '[]', ?)").run(qid, guest.guestId, Date.now());
	db.prepare("INSERT INTO reactions (question_id, signature, text, created_at) VALUES (?, 'sig', 'ok', ?)").run(qid, Date.now());
	db.prepare("INSERT INTO turn_meter (host_id, chat_id, created_at) VALUES (?, ?, ?)").run(a.host.id, chatA.id, Date.now());
	db.prepare("INSERT INTO credit_ledger (host_id, delta, reason, ref, created_at) VALUES (?, 5, 'pack', 'INV-PAID', ?)").run(a.host.id, Date.now());
	writeHostSettingsSection(a.host.id, "appearance", { theme: "x" });
	db.prepare("INSERT INTO invoices (number, host_id, plan, amount, status, doku_url, doku_session, created_at, paid_at) VALUES ('INV-PAID', ?, 'paket1', 10000, 'paid', 'https://pay', 'sess', ?, ?)").run(a.host.id, Date.now(), Date.now());
	db.prepare("INSERT INTO invoices (number, host_id, plan, amount, status, created_at) VALUES ('INV-PENDING', ?, 'paket1', 10000, 'pending', ?)").run(a.host.id, Date.now());
	const userDir = path.join(tmp, "users", a.host.id);
	fs.mkdirSync(userDir, { recursive: true });
	fs.writeFileSync(path.join(userDir, "catatan.txt"), "secret");

	const cookie = cookieHeader(makeHostCookieValue(a.host.id, Date.now(), 0));
	const url = "https://openmastery.app/api/account/delete";
	const wrong = await POST(new Request(url, { method: "POST", headers: { cookie }, body: JSON.stringify({ confirm: "hapus" }) }));
	assert.equal(wrong.status, 400);
	const res = await POST(new Request(url, { method: "POST", headers: { cookie }, body: JSON.stringify({ confirm: "HAPUS" }) }));
	assert.equal(res.status, 200);
	const body = (await res.json()) as {
		ok: boolean; alreadyDeleted: boolean;
		deleted: { chats: number; rooms: number; guests: number; questions: number; answers: number; reactions: number; hostFiles: boolean };
		retained: { invoicesAnonymised: number; invoicesDeleted: number };
	};
	assert.equal(body.ok, true);
	assert.equal(body.alreadyDeleted, false);
	assert.equal(body.deleted.chats, 1);
	assert.equal(body.deleted.rooms, 1);
	assert.equal(body.deleted.guests, 1);
	assert.equal(body.deleted.questions, 1);
	assert.equal(body.deleted.answers, 1);
	assert.equal(body.deleted.reactions, 1);
	assert.equal(body.deleted.hostFiles, true);
	assert.equal(body.retained.invoicesAnonymised, 1);
	assert.equal(body.retained.invoicesDeleted, 1);

	// Host A: tombstoned, PII gone, sessions revoked (account route 401), chat+data gone.
	const deletedHost = hostById(a.host.id);
	assert.equal(deletedHost?.status, "deleted");
	assert.match(deletedHost?.email ?? "", /^deleted\+/);
	assert.equal(hostByEmail("delete-a@example.com"), null);
	assert.equal(hostOwnsChat(chatA.id, a.host.id), false);
	assert.equal(fs.existsSync(path.join(tmp, "chats", `${chatA.id}.json`)), false);
	assert.equal(fs.existsSync(userDir), false);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM rooms WHERE code = ?").get(code) as { n: number }).n), 0);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM guests WHERE code = ?").get(code) as { n: number }).n), 0);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM questions WHERE code = ?").get(code) as { n: number }).n), 0);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM answers WHERE question_id = ?").get(qid) as { n: number }).n), 0);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM reactions WHERE question_id = ?").get(qid) as { n: number }).n), 0);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM host_settings WHERE host_id = ?").get(a.host.id) as { n: number }).n), 0);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM credit_ledger WHERE host_id = ?").get(a.host.id) as { n: number }).n), 0);
	assert.equal(Number((db.prepare("SELECT count(*) AS n FROM turn_meter WHERE host_id = ?").get(a.host.id) as { n: number }).n), 0);
	const paid = db.prepare("SELECT host_id, doku_url, doku_session FROM invoices WHERE number = 'INV-PAID'").get() as { host_id: string; doku_url: string; doku_session: string };
	assert.match(paid.host_id, /^deleted:/);
	assert.equal(paid.doku_url, "");
	assert.equal(paid.doku_session, "");
	assert.equal(db.prepare("SELECT 1 FROM invoices WHERE number = 'INV-PENDING'").get(), undefined);
	// Revoked cookie: without the test breakglass seam the account route is 401.
	const savedTestHost = process.env.KUIS2_TEST_HOST;
	delete process.env.KUIS2_TEST_HOST;
	const anon = await GET(new Request("https://openmastery.app/api/account", { headers: { cookie } }));
	if (savedTestHost !== undefined) process.env.KUIS2_TEST_HOST = savedTestHost;
	assert.equal(anon.status, 401);

	// Host B untouched.
	const keepB = hostById(b.host.id);
	assert.equal(keepB?.status, "active");
	assert.equal(hostOwnsChat(chatB.id, b.host.id), true);
	assert.equal(fs.existsSync(path.join(tmp, "chats", `${chatB.id}.json`)), true);

	// Idempotent replay with the same signed cookie + confirm.
	const replay = await POST(new Request(url, { method: "POST", headers: { cookie }, body: JSON.stringify({ confirm: "HAPUS" }) }));
	assert.equal(replay.status, 200);
	const replayBody = (await replay.json()) as { ok: boolean; alreadyDeleted: boolean; deleted: { chats: number } };
	assert.equal(replayBody.ok, true);
	assert.equal(replayBody.alreadyDeleted, true);
	assert.equal(replayBody.deleted.chats, 0);
	// Anonymous caller is rejected.
	const anonPost = await POST(new Request(url, { method: "POST", body: JSON.stringify({ confirm: "HAPUS" }) }));
	assert.equal(anonPost.status, 401);
});

test("billing pages hide Masuk for logged-in hosts, keep it for visitors, and show credit packs", () => {
	const authedHeader = renderToStaticMarkup(<BillingHeader authed />);
	assert.doesNotMatch(authedHeader, />Masuk</);
	assert.doesNotMatch(authedHeader, /href="\/login"/);
	const anonHeader = renderToStaticMarkup(<BillingHeader authed={false} />);
	assert.match(anonHeader, /href="\/login"[^>]*>Masuk</);

	const authedList = renderToStaticMarkup(<PricingList authed checkoutReady={false} />);
	assert.doesNotMatch(authedList, /Masuk dengan Google/);
	assert.match(authedList, /Paket 100/);
	assert.match(authedList, /Checkout belum aktif/);
	const anonList = renderToStaticMarkup(<PricingList authed={false} checkoutReady={false} />);
	assert.match(anonList, /Masuk dengan Google untuk membeli paket kredit/);
});
