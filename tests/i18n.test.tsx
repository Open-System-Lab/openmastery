import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
	CHROME,
	DEFAULT_LANG,
	FREE_PLAN_COPY,
	creditAmountLabel,
	creditBalanceLabel,
	creditZeroCopy,
	freePlanCopy,
	freeQuotaShortLabel,
	freeRuleCopy,
	langFromCookieHeader,
	priceTableCopy,
	sanitizeUserSettings,
	t,
	tf,
	turnPillModel,
	turnWallCopy,
	type ChromeKey,
} from "../src/core/index.ts";
import { parseGeneralSettingsBody } from "../src/server/settings-body.ts";
import { SignOutButton } from "../components/sign-out-button.tsx";
import { LangProvider } from "../components/i18n.tsx";

const PROPER_NOUNS = new Set(["Dictation", "Admin", "Agent", "Probe", "Recall"]);

test("i18n: every chrome entry has non-empty ID and EN copy; EN is not a copy of ID except proper nouns", () => {
	const keys = Object.keys(CHROME) as ChromeKey[];
	assert.ok(keys.length >= 100, `expected a full dictionary, got ${keys.length}`);
	for (const key of keys) {
		const { id, en } = CHROME[key];
		assert.ok(id.trim().length > 0, `${key} ID empty`);
		assert.ok(en.trim().length > 0, `${key} EN empty`);
		if (id === en) assert.ok(PROPER_NOUNS.has(id), `${key} EN copy identical to ID: ${id}`);
	}
});

test("i18n: Indonesian stays the default and keeps the pinned copy", () => {
	assert.equal(DEFAULT_LANG, "id");
	assert.equal(t("id", "billing.signIn"), "Masuk");
	assert.equal(t("en", "billing.signIn"), "Sign in");
	assert.equal(t("id", "profil.signOut"), "Keluar");
	assert.equal(t("en", "profil.signOut"), "Sign out");
	assert.equal(t("id", "profil.buyCredit"), "Beli kredit");
	assert.equal(t("en", "profil.buyCredit"), "Buy credits");
	assert.equal(t("id", "billing.title"), "Paket");
	assert.equal(t("en", "billing.title"), "Plans");
	assert.equal(t("id", "dock.noQuestion"), "Belum ada pertanyaan. Pertanyaan baru akan muncul di sini.");
	assert.equal(t("en", "dock.noQuestion"), "No pending question. New questions will appear here.");
	assert.equal(t("id", "dock.collapse"), "Lipat ▴");
	assert.equal(t("en", "dock.collapse"), "Collapse ▴");
	assert.equal(t("id", "dock.revealContinue"), "Tampilkan & lanjut");
	assert.equal(t("en", "dock.revealContinue"), "Reveal & continue");
	assert.equal(tf("en", "dock.meanConfidence", { v: "72%" }), "mean confidence 72%");
});

test("i18n: cookie resolution defaults to Indonesian and honors om_lang", () => {
	assert.equal(langFromCookieHeader(null), "id");
	assert.equal(langFromCookieHeader("other=1"), "id");
	assert.equal(langFromCookieHeader("om_lang=xx"), "id");
	assert.equal(langFromCookieHeader("a=b; om_lang=en; c=d"), "en");
	assert.equal(langFromCookieHeader("om_lang=id"), "id");
});

test("i18n: credit & quota copy switches language; ID copy is byte-identical to the shipped strings", () => {
	assert.equal(t("id", "dock.submitAnswer"), "Kirim jawaban");
	assert.equal(t("en", "dock.submitAnswer"), "Submit answer");
	assert.equal(t("id", "dock.submitHint"), "↵ kirim · ⇧↵ baris baru");
	assert.equal(t("en", "dock.submitHint"), "↵ submits · ⇧↵ newline");
	assert.equal(creditAmountLabel(128), "128 kredit");
	assert.equal(creditAmountLabel(128, "en"), "128 credits");
	assert.equal(creditAmountLabel(1, "en"), "1 credit");
	assert.equal(creditZeroCopy(), "Kredit habis. Kuota gratis mingguan kembali Senin 00.00 WIB.");
	assert.match(creditZeroCopy("en"), /^Out of credits\./);
	assert.equal(freeRuleCopy(), "20 per sesi · reset Senin 00.00 WIB");
	assert.equal(freeRuleCopy("en"), "20 per session · resets Monday 00:00 WIB");
	assert.equal(freePlanCopy(), FREE_PLAN_COPY);
	assert.match(freePlanCopy("en"), /^Free: 60 AI credits\/week/);

	const usage = {
		weekly: { used: 10, limit: 60 },
		session: { used: 3, limit: 20 },
		weeklyLeft: 10,
		sessionLeft: 17,
		credit: 128,
		blocked: null as null,
		resetsAt: 0,
	};
	assert.equal(creditBalanceLabel(usage), "128 kredit prabayar · 10/60 gratis");
	assert.equal(creditBalanceLabel(usage, usage.credit, "en"), "128 prepaid credits · 10/60 free");
	assert.equal(freeQuotaShortLabel({ ...usage, weekly: { used: 0, limit: null }, weeklyLeft: null }), "Tak terbatas");
	assert.equal(freeQuotaShortLabel({ ...usage, weekly: { used: 0, limit: null }, weeklyLeft: null }, usage.credit, "en"), "Unlimited");
	assert.equal(turnPillModel(usage)?.text, "Sisa kredit 128 · kuota gratis 10/60");
	assert.equal(turnPillModel(usage, usage.credit, "en")?.text, "128 credits left · free quota 10/60");

	const blocked = { ...usage, blocked: "week" as const };
	assert.match(turnWallCopy(blocked)!.title, /^Kredit minggu ini habis \(10\/60\)$/);
	assert.match(turnWallCopy(blocked, "en")!.title, /^This week's credits are used up \(10\/60\)$/);
});

test("i18n: price table copy switches language; ID keeps the marketing copy", () => {
	assert.equal(priceTableCopy().title, "Paket");
	assert.equal(priceTableCopy("en").title, "Plans");
	assert.equal(priceTableCopy("en").cta, "Buy credits");
	assert.equal(priceTableCopy("en").note, "One-time payment. Credits never expire.");
});

test("i18n: language lives in the general settings blob and rejects unsupported values", () => {
	const ok = parseGeneralSettingsBody({ autoUpdate: false, language: "en" });
	assert.equal(ok.ok, true);
	if (ok.ok) assert.deepEqual(ok.settings, { autoUpdate: false, language: "en" });
	const bad = parseGeneralSettingsBody({ language: "fr" });
	assert.equal(bad.ok, false);
	const sanitized = sanitizeUserSettings({ version: 1, general: { autoUpdate: false, language: "en" } });
	assert.equal(sanitized?.general?.language, "en");
	const dropped = sanitizeUserSettings({ version: 1, general: { language: "fr" } });
	assert.equal(dropped?.general?.language, undefined);
});

test("i18n: React chrome follows the provider (ID default, EN when set)", () => {
	assert.match(renderToStaticMarkup(createElement(SignOutButton)), />Keluar</);
	const en = renderToStaticMarkup(createElement(LangProvider, { initialLang: "en", children: createElement(SignOutButton) }));
	assert.match(en, />Sign out</);
	const id = renderToStaticMarkup(createElement(LangProvider, { initialLang: "id", children: createElement(SignOutButton) }));
	assert.match(id, />Keluar</);
});
