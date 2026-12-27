/**
 * Credit rate card for AI replies. Product rule (src/core/plans.ts
 * PRICE_TABLE_COPY): 1 kredit = 1 balasan AI, including automatic replies.
 * Every model — built-in, subscription, the custom endpoint, or a legacy
 * saved alias like `custom:cheap` — bills the default cheap tier; an unknown
 * model falls back to that same tier instead of rendering "Unpriced".
 *
 * Shared by the model picker, the session stats panel and the host turn pill
 * so the numbers agree: a session's credits used == its metered AI turns.
 */
export const DEFAULT_TURN_CREDITS = 1;
export const DEFAULT_CREDIT_TIER = "cheap";

export interface CreditRate {
	credits: number;
	/** Tier label shown in tooltips (the cheap/custom default tier). */
	tier: string;
}

/** Known model stamps → tier; anything else keeps the default cheap tier. */
const RATE_CARD: Readonly<Record<string, CreditRate>> = {
	"custom:cheap": { credits: DEFAULT_TURN_CREDITS, tier: DEFAULT_CREDIT_TIER },
	"custom:deepseek/deepseek-v4.1-flash-1214": { credits: DEFAULT_TURN_CREDITS, tier: DEFAULT_CREDIT_TIER },
};

export function turnCreditRate(model: string | undefined): CreditRate {
	return (model && RATE_CARD[model]) || { credits: DEFAULT_TURN_CREDITS, tier: DEFAULT_CREDIT_TIER };
}

/** Credits one assistant reply costs (min 1 — no model is a free path). */
export function turnCredits(model: string | undefined): number {
	return turnCreditRate(model).credits;
}

/** Total credits for the turns recorded in a session. */
export function sessionCredits(turns: readonly { model: string }[]): number {
	return turns.reduce((sum, turn) => sum + turnCredits(turn.model), 0);
}

import { DEFAULT_LANG, type Lang } from "./i18n.ts";
import { creditAmountLabel } from "./turn-limits.ts";

export function creditLabel(credits: number, lang: Lang = DEFAULT_LANG): string {
	return creditAmountLabel(credits, lang);
}

/** Model-picker badge: the credit price of one reply on this model. */
export function creditRateLabel(model: string | undefined, lang: Lang = DEFAULT_LANG): string {
	const n = turnCredits(model);
	return lang === "en" ? `${n} ${n === 1 ? "credit" : "credits"}/reply` : `${n} kredit/balasan`;
}
