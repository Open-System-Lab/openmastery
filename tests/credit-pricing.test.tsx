import React from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderWithInteractionLayers as renderToStaticMarkup } from "./interaction-layer-render.tsx";
import { creditLabel, creditRateLabel, sessionCredits, subscriptionLabel, turnCreditRate, turnCredits, turnPillModel, buildTurnUsage, type ModelCatalogEntry, type TurnUsage } from "../src/core/index.ts";
import { ModelMenuList } from "../components/settings/model-menu.tsx";
import { StatsBar } from "../components/stats-bar.tsx";

const step = { inputTokens: 1000, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0, reasoningTokens: 0 };
const turn = (model: string, id: string): TurnUsage => ({ id, messageId: id, at: "2026-12-26T00:00:00Z", model, steps: [step] });

describe("credit rate card", () => {
	it("maps the custom cheap model + its legacy alias to the default cheap tier and never leaves a model unpriced", () => {
		for (const model of ["custom:cheap", "custom:deepseek/deepseek-v4.1-flash-1214", "openai:gpt-5", "nope/unknown", undefined]) {
			assert.deepEqual(turnCreditRate(model), { credits: 1, tier: "cheap" });
			assert.equal(turnCredits(model), 1, `${String(model)} bills min 1 kredit`);
			assert.equal(creditRateLabel(model), "1 kredit/balasan");
			assert.equal(creditRateLabel(model, "en"), "1 credit/reply");
		}
		assert.equal(sessionCredits([turn("custom:cheap", "a"), turn("custom:deepseek/deepseek-v4.1-flash-1214", "b")]), 2);
		assert.equal(creditLabel(13), "13 kredit");
		assert.equal(creditLabel(2, "en"), "2 credits");
		assert.equal(creditLabel(1, "en"), "1 credit");
	});

	it("host turn pill counts the same unit one per reply, so its session total equals the stats credits", () => {
		const turns = [turn("custom:cheap", "a"), turn("custom:deepseek/deepseek-v4.1-flash-1214", "b")];
		const usage = buildTurnUsage(sessionCredits(turns), sessionCredits(turns), Date.now());
		assert.equal(turnPillModel(usage)?.text, "Giliran sesi ini: 18/20");
		assert.equal(turnPillModel(usage, usage.credit, "en")?.text, "Session turns left: 18/20");
	});
});

describe("model picker shows credit price", () => {
	it("renders the custom deepseek model with a credit price instead of Unpriced", () => {
		const model: ModelCatalogEntry = {
			id: "deepseek/deepseek-v4.1-flash-1214", provider: "custom", name: "deepseek/deepseek-v4.1-flash-1214",
			input: ["text", "image"], reasoning: true, supportedLevels: ["off"], cost: null, maxTokens: 8192, contextWindow: 1_048_576,
		};
		const html = renderToStaticMarkup(<ModelMenuList models={[model]} effectiveId="deepseek/deepseek-v4.1-flash-1214" effectiveProvider="custom" onPick={() => {}} />);
		assert.ok(html.includes("1 kredit/balasan"));
		assert.ok(html.includes("custom · deepseek/deepseek-v4.1-flash-1214"));
		assert.ok(!html.includes("Unpriced"));
		assert.ok(!html.includes("Price unavailable"));
	});

	it("keeps CLI and subscription labels distinct", () => {
		assert.equal(subscriptionLabel("chatgpt:gpt-5"), "ChatGPT");
	});
});

describe("session stats report credits", () => {
	it("summary reads credits, not dollars, for the reported custom/legacy session", () => {
		const turns = Array.from({ length: 13 }, (_, i) => turn(i % 2 ? "custom:cheap" : "custom:deepseek/deepseek-v4.1-flash-1214", `t${i}`));
		const html = renderToStaticMarkup(<StatsBar turns={turns} contextTokens={39_500} />);
		assert.match(html, /data-testid="stats-cost">13 kredit</);
		assert.ok(!html.includes("Unpriced"));
		assert.ok(!html.includes("$"));
	});
});

describe("pre-first-turn pill", () => {
	it("shows 0 kredit / 0 credits instead of a bare dash", () => {
		const html = renderToStaticMarkup(<StatsBar chatId="new-session" turns={[]} contextTokens={null} />);
		assert.match(html, /data-testid="stats-cost">0 kredit</);
		assert.equal(creditLabel(0, "en"), "0 credits");
	});
});
