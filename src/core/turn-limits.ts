/**
 * ONE source of truth for the free-plan turn meter: weekly cap, per-session
 * cap and the weekly reset (Monday 00:00 WIB). The server gate, the landing
 * copy (/login, /signup, /api/limits) and the in-room upgrade wall all read
 * these numbers — never hardcode 60 or 20 anywhere else.
 */
import { DEFAULT_LANG, type Lang } from "./i18n.ts";

export const TURN_LIMITS = {
	weekly: 60,
	perSession: 20,
	// Weekly reset is Monday 00:00 WIB (UTC+7, no DST).
	tzOffsetMinutes: 7 * 60,
	resetLabel: "Senin 00.00 WIB",
} as const;

/** Localized reset label for UI chrome; Indonesian keeps TURN_LIMITS.resetLabel. */
export function resetLabel(lang: Lang = DEFAULT_LANG): string {
	return lang === "en" ? "Monday 00:00 WIB" : TURN_LIMITS.resetLabel;
}

export type TurnLimitScope = "week" | "session";

/** Per-plan limits: `null` = unlimited (paid plans; see src/core/plans.ts). */
export interface TurnLimitConfig {
	weekly: number | null;
	perSession: number | null;
}

export interface TurnQuota {
	weekly: { used: number; limit: number | null };
	session: { used: number; limit: number | null };
	/** Remaining turns on each free cap (null = unlimited): server-computed so the client renders as-is. */
	weeklyLeft: number | null;
	sessionLeft: number | null;
	/** Remaining prepaid turns for the host (credit ledger balance, >= 0). */
	credit: number;
	blocked: TurnLimitScope | null;
	resetsAt: number;
}

export interface TurnWallCopy {
	title: string;
	body: string;
}

const MINUTE_MS = 60_000;
const WEEK_MS = 7 * 24 * 60 * MINUTE_MS;

/** UTC epoch ms of the Monday 00:00 WIB that opened the week containing `now`. */
export function weekStartMs(now: number): number {
	const offset = TURN_LIMITS.tzOffsetMinutes * MINUTE_MS;
	const shifted = new Date(now + offset);
	const daysSinceMonday = (shifted.getUTCDay() + 6) % 7;
	return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() - daysSinceMonday) - offset;
}

/** UTC epoch ms of the next weekly reset (Monday 00:00 WIB). */
export function weekResetsAt(now: number): number {
	return weekStartMs(now) + WEEK_MS;
}

export function buildTurnUsage(
	weeklyUsed: number,
	sessionUsed: number,
	now: number,
	limits: TurnLimitConfig = TURN_LIMITS,
	credit = 0,
): TurnQuota {
	const weekly = { used: weeklyUsed, limit: limits.weekly };
	const session = { used: sessionUsed, limit: limits.perSession };
	const balance = typeof credit === "number" && Number.isFinite(credit) && credit > 0 ? Math.floor(credit) : 0;
	const blockedFree: TurnLimitScope | null =
		limits.weekly !== null && weeklyUsed >= limits.weekly
			? "week"
			: limits.perSession !== null && sessionUsed >= limits.perSession
				? "session"
				: null;
	// Prepaid credits bypass both free caps: a positive balance never blocks.
	const blocked = balance > 0 ? null : blockedFree;
	const weeklyLeft = weekly.limit === null ? null : Math.max(0, weekly.limit - weeklyUsed);
	const sessionLeft = session.limit === null ? null : Math.max(0, session.limit - sessionUsed);
	return { weekly, session, weeklyLeft, sessionLeft, credit: balance, blocked, resetsAt: weekResetsAt(now) };
}

/** Landing copy (login/signup) derived from the same config. */
export const FREE_PLAN_COPY =
	`Gratis: ${TURN_LIMITS.weekly} kredit AI/minggu · ${TURN_LIMITS.perSession} per sesi (teks). Reset ${TURN_LIMITS.resetLabel}.`;

export function freePlanCopy(lang: Lang = DEFAULT_LANG): string {
	return lang === "en"
		? `Free: ${TURN_LIMITS.weekly} AI credits/week · ${TURN_LIMITS.perSession} per session (text). Resets ${resetLabel("en")}.`
		: FREE_PLAN_COPY;
}

/** Marketing §2 writes the reset as "Senin, 00.00 WIB"; derived from resetLabel. */
function resetCopy(lang: Lang): string {
	const label = resetLabel(lang);
	const sep = label.indexOf(" ");
	const rest = sep < 0 ? label : label.slice(sep + 1);
	return `${label.slice(0, sep < 0 ? label.length : sep)}, ${lang === "en" ? rest : rest.replace(":", ".")}`;
}

/** In-room turn wall copy with the live counters (60/60, 20/20) — marketing
 * §2 (t_f27847c4/paket-copy-v2-nosekolah.md). */
export function turnWallCopy(usage: TurnQuota, lang: Lang = DEFAULT_LANG): TurnWallCopy | null {
	if (!usage.blocked) return null;
	if (usage.blocked === "week") {
		return lang === "en"
			? {
				title: `This week's credits are used up (${usage.weekly.used}/${usage.weekly.limit})`,
				body: `Come back ${resetCopy("en")} — or buy credits to keep going now.`,
			}
			: {
				title: `Kredit minggu ini habis (${usage.weekly.used}/${usage.weekly.limit})`,
				body: `Kembali ${resetCopy("id")} — atau isi kredit untuk lanjut sekarang.`,
			};
	}
	return lang === "en"
		? {
			title: `This session is at ${usage.session.used} credits`,
			body: "Start a new session, or use prepaid credits to continue this one.",
		}
		: {
			title: `Kuota gratis sesi ini habis (${usage.session.used}/${usage.session.limit})`,
			body: "Mulai sesi baru, atau pakai kredit prabayar untuk lanjut di sesi ini.",
		};
}

/** Prepaid credit balance carried on the /api/limits?chatId= payload (usage.credit). */
export type TurnCredit = number | null | undefined;

/** Prepaid balance at or below this many credits turns the pill amber. */
export const LOW_CREDIT_WARNING = 10;

/** Dot-thousands plain integer: 1250 → "1.250", no decimals, never negative. */
export function formatCreditNumber(n: number): string {
	const v = typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
	return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "128 kredit" / "1.250 kredit" — the one balance formatter (no decimals). */
export function creditAmountLabel(n: number, lang: Lang = DEFAULT_LANG): string {
	if (lang === "en") return `${formatCreditNumber(n)} ${formatCreditNumber(n) === "1" ? "credit" : "credits"}`;
	return `${formatCreditNumber(n)} kredit`;
}

/** Zero state: prepaid 0 and the weekly free quota exhausted. */
export const CREDIT_ZERO_COPY = `Kredit habis. Kuota gratis mingguan kembali ${TURN_LIMITS.resetLabel}.`;

export function creditZeroCopy(lang: Lang = DEFAULT_LANG): string {
	return lang === "en"
		? "Out of credits. The weekly free quota returns Monday 00:00 WIB."
		: CREDIT_ZERO_COPY;
}

/** Free-quota rule line (per-session cap + weekly reset). */
export const FREE_RULE_COPY = `${TURN_LIMITS.perSession} per sesi · reset ${TURN_LIMITS.resetLabel}`;

export function freeRuleCopy(lang: Lang = DEFAULT_LANG): string {
	return lang === "en"
		? `${TURN_LIMITS.perSession} per session · resets ${resetLabel("en")}`
		: FREE_RULE_COPY;
}

export interface CreditBalance {
	/** Prepaid pack balance (credit_ledger sum, >= 0). */
	prepaid: number;
	/** Free weekly quota left; null = unlimited. */
	weeklyLeft: number | null;
	weeklyLimit: number | null;
	/** Free per-session quota left; null = unlimited. */
	sessionLeft: number | null;
	sessionLimit: number | null;
	/** The free cap that runs out first (fewer turns left); ties → week. */
	binding: "week" | "session" | null;
	bindingLeft: number | null;
	bindingLimit: number | null;
	/** Prepaid 0 AND the weekly free quota exhausted. */
	zero: boolean;
	/** Prepaid 0 and only the session cap is exhausted. */
	sessionBlocked: boolean;
	/** 0 < prepaid <= LOW_CREDIT_WARNING. */
	low: boolean;
	resetLabel: string;
}

function positiveCredit(credit: unknown): number {
	return typeof credit === "number" && Number.isFinite(credit) && credit > 0 ? Math.floor(credit) : 0;
}

/** Derive both buckets (free quota left + prepaid balance) from one TurnQuota. */
export function creditBalanceView(usage: TurnQuota, credit: TurnCredit = usage.credit): CreditBalance {
	const prepaid = positiveCredit(credit);
	// Render the server-computed remaining fields when present; fall back to
	// deriving them for older payloads (same formula).
	const weeklyLeft = usage.weekly.limit === null ? null
		: typeof usage.weeklyLeft === "number" && Number.isFinite(usage.weeklyLeft) ? Math.max(0, Math.floor(usage.weeklyLeft))
			: Math.max(0, usage.weekly.limit - usage.weekly.used);
	const sessionLeft = usage.session.limit === null ? null
		: typeof usage.sessionLeft === "number" && Number.isFinite(usage.sessionLeft) ? Math.max(0, Math.floor(usage.sessionLeft))
			: Math.max(0, usage.session.limit - usage.session.used);
	let binding: CreditBalance["binding"] = null;
	if (weeklyLeft !== null && sessionLeft !== null) binding = weeklyLeft <= sessionLeft ? "week" : "session";
	else if (weeklyLeft !== null) binding = "week";
	else if (sessionLeft !== null) binding = "session";
	const bindingLeft = binding === "week" ? weeklyLeft : binding === "session" ? sessionLeft : null;
	const bindingLimit = binding === "week" ? usage.weekly.limit : binding === "session" ? usage.session.limit : null;
	const zero = prepaid === 0 && weeklyLeft !== null && weeklyLeft === 0;
	const sessionBlocked = prepaid === 0 && !zero && sessionLeft !== null && sessionLeft === 0;
	return {
		prepaid, weeklyLeft, weeklyLimit: usage.weekly.limit, sessionLeft, sessionLimit: usage.session.limit,
		binding, bindingLeft, bindingLimit, zero, sessionBlocked,
		low: prepaid > 0 && prepaid <= LOW_CREDIT_WARNING,
		resetLabel: TURN_LIMITS.resetLabel,
	};
}

/** '42/60 gratis' (weekly binds) or '18/20 sesi gratis' (session binds). */
export function freeRemainingLabel(balance: CreditBalance, lang: Lang = DEFAULT_LANG): string | null {
	if (balance.bindingLeft === null || balance.bindingLimit === null) return null;
	const free = lang === "en"
		? (balance.binding === "session" ? "free this session" : "free")
		: (balance.binding === "session" ? "sesi gratis" : "gratis");
	return `${balance.bindingLeft}/${balance.bindingLimit} ${free}`;
}

/** "128 kredit prabayar · 42/60 gratis" / "42/60 gratis" / zero copy / null. */
export function creditBalanceLabel(usage: TurnQuota, credit: TurnCredit = usage.credit, lang: Lang = DEFAULT_LANG): string | null {
	const b = creditBalanceView(usage, credit);
	if (b.zero) return creditZeroCopy(lang);
	if (b.sessionBlocked) return lang === "en" ? "Session limit reached" : "Sesi habis";
	const free = freeRemainingLabel(b, lang);
	const prepaid = b.prepaid > 0
		? (lang === "en"
			? `${formatCreditNumber(b.prepaid)} prepaid ${b.prepaid === 1 ? "credit" : "credits"}`
			: `${creditAmountLabel(b.prepaid, lang)} prabayar`)
		: null;
	if (prepaid && free) return `${prepaid} · ${free}`;
	if (prepaid) return prepaid;
	return free;
}

/** Names which free cap is blocking (never a summed number). */
export function blockedScopeLabel(usage: TurnQuota, lang: Lang = DEFAULT_LANG): string | null {
	if (usage.blocked === "week") return lang === "en" ? "Free weekly quota used up" : "Kuota gratis pekan ini habis";
	if (usage.blocked === "session") return lang === "en" ? "Free session quota used up" : "Kuota gratis sesi ini habis";
	return null;
}

/** Profil free-quota value: "42/60" or "Tak terbatas". */
export function freeQuotaShortLabel(usage: TurnQuota, credit: TurnCredit = usage.credit, lang: Lang = DEFAULT_LANG): string {
	const b = creditBalanceView(usage, credit);
	if (b.weeklyLimit === null) return lang === "en" ? "Unlimited" : "Tak terbatas";
	return lang === "en"
		? `${b.weeklyLeft} of ${b.weeklyLimit} left`
		: `sisa ${b.weeklyLeft} dari ${b.weeklyLimit}`;
}

export interface TurnPillModel {
	/** Full label, ≥640 px: 'Sisa: 128 kredit · 42/60 gratis'. */
	text: string;
	/** Phone label (<640 px) so the pill never wraps next to the room code. */
	compact: string;
	ariaLabel: string;
	tone: "normal" | "amber" | "red";
}

/**
 * Host header pill: remaining prepaid credits + the free quota cap that runs
 * out next (or the zero / "sesi habis" state). Amber when prepaid is low (≤10)
 * or free is ≥80 % used; red at zero/blocked. Null only for unlimited plans
 * with no prepaid balance (nothing to show).
 */
export function turnPillModel(usage: TurnQuota, credit: TurnCredit = usage.credit, lang: Lang = DEFAULT_LANG): TurnPillModel | null {
	const b = creditBalanceView(usage, credit);
	const unlimitedFree = b.weeklyLimit === null && b.sessionLimit === null;
	if (unlimitedFree && b.prepaid === 0) return null;
	const en = lang === "en";
	const breakdown = [
		b.prepaid > 0 ? `${en ? "Prepaid credits" : "Kredit prabayar"} ${creditAmountLabel(b.prepaid, lang)}` : null,
		b.weeklyLimit !== null ? (en ? `free quota ${b.weeklyLeft} of ${b.weeklyLimit} this week` : `kuota gratis ${b.weeklyLeft} dari ${b.weeklyLimit} pekan ini`) : null,
		b.sessionLimit !== null ? (en ? `session ${b.sessionLeft} of ${b.sessionLimit}` : `sesi ${b.sessionLeft} dari ${b.sessionLimit}`) : null,
		b.weeklyLimit !== null ? `${en ? "resets" : "reset"} ${resetLabel(lang)}` : null,
	].filter(Boolean).join(" · ");

	if (b.zero) {
		const label = en ? "Out of credits" : "Kredit habis";
		return { text: label, compact: label, ariaLabel: `${creditZeroCopy(lang)} ${breakdown}`, tone: "red" };
	}
	if (b.sessionBlocked) {
		const label = en ? "Session limit reached" : "Sesi habis";
		return { text: label, compact: label, ariaLabel: `${en ? "Free session quota used up" : "Kuota gratis sesi ini habis"} · ${breakdown}`, tone: "red" };
	}
	const nearFree = (b.weeklyLimit !== null && usage.weekly.used / b.weeklyLimit >= 0.8)
		|| (b.sessionLimit !== null && usage.session.used / b.sessionLimit >= 0.8);
	const tone: TurnPillModel["tone"] = b.low ? "amber" : b.prepaid === 0 && nearFree ? "amber" : "normal";
	const prepaidPart = b.prepaid > 0 ? formatCreditNumber(b.prepaid) : null;
	const freePart = b.bindingLeft !== null && b.bindingLimit !== null
		? (en
			? (b.binding === "session" ? `Session turns left: ${b.bindingLeft}/${b.bindingLimit}` : `free quota ${b.bindingLeft}/${b.bindingLimit}`)
			: (b.binding === "session" ? `Giliran sesi ini: ${b.bindingLeft}/${b.bindingLimit}` : `kuota gratis ${b.bindingLeft}/${b.bindingLimit}`))
		: null;
	const freeOnly = freePart
		? (en ? freePart.charAt(0).toUpperCase() + freePart.slice(1) : b.binding === "session" ? freePart : `Sisa ${freePart}`)
		: "";
	const text = en
		? prepaidPart && freePart
			? `${prepaidPart} ${b.prepaid === 1 ? "credit" : "credits"} left · ${freePart}`
			: prepaidPart
				? `${prepaidPart} ${b.prepaid === 1 ? "credit" : "credits"} left`
				: freeOnly
		: prepaidPart && freePart
			? `Sisa kredit ${prepaidPart} · ${freePart}`
			: prepaidPart ? `Sisa kredit ${prepaidPart}` : freeOnly;
	const compact = b.prepaid > 0
		? `${formatCreditNumber(b.prepaid)}${b.bindingLeft !== null ? `·${b.bindingLeft}/${b.bindingLimit}` : ""}`
		: `${b.bindingLeft}/${b.bindingLimit}`;
	return { text, compact, ariaLabel: breakdown || text, tone };
}

/** Dashboard row per host: '23/60 kredit AI pekan ini · reset Senin 00.00 WIB'
 * plus ' · Kredit AI: N' when a positive balance is present. */
export function turnUsageRow(usage: TurnQuota, credit: TurnCredit = usage.credit, lang: Lang = DEFAULT_LANG): string | null {
	const c = positiveCredit(credit);
	const parts: string[] = [];
	if (usage.weekly.limit !== null) {
		parts.push(lang === "en"
			? `${usage.weekly.used}/${usage.weekly.limit} AI credits this week · resets ${resetLabel("en")}`
			: `${usage.weekly.used}/${usage.weekly.limit} kredit AI pekan ini · reset ${TURN_LIMITS.resetLabel}`);
	}
	if (c > 0) parts.push(lang === "en" ? `AI credits: ${c}` : `Kredit AI: ${c}`);
	return parts.length ? parts.join(" · ") : null;
}

/** Machine-readable refusal message for the 402 turn_limit envelope. */
export function turnLimitError(usage: TurnQuota, lang: Lang = DEFAULT_LANG): string {
	if (lang === "en") {
		return usage.blocked === "week"
			? `This week's credits are used up (${usage.weekly.used}/${usage.weekly.limit}). Come back ${resetCopy("en")} — or buy credits to keep going now.`
			: `This session is at ${usage.session.used} credits. Start a new session, or buy credits.`;
	}
	return usage.blocked === "week"
		? `Kredit minggu ini habis (${usage.weekly.used}/${usage.weekly.limit}). Kembali ${resetCopy("id")} — atau isi kredit untuk lanjut sekarang.`
		: `Sesi ini sudah ${usage.session.used} kredit. Mulai sesi baru, atau isi kredit.`;
}

/** ONE turn = ONE user-visible assistant reply: any persisted assistant
 * message for the turn (text, tool-call card or question pose all render in
 * the transcript). A turn that fails before any assistant output is not metered. */
export function hasVisibleAssistantReply(messages: readonly { role?: unknown; content?: unknown }[]): boolean {
	return messages.some((message) => {
		if (message.role !== "assistant") return false;
		const content = message.content;
		if (typeof content === "string") return content.trim().length > 0;
		return Array.isArray(content) && content.length > 0;
	});
}
