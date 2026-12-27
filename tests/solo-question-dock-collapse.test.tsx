/** Solo QuestionDock parity with HostQuestionDock: the expanded card header
 *  carries the collapse toggle (label + counter + "Collapse ▴"), and the folded
 *  bar is the one-line summary (label + question + counter + "Answer").
 *  Collapse state is per question: same toolCallId keeps it, a new one opens. */
import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoot } from "react-dom/client";
import { parseHTML } from "linkedom";
import { QuestionDock } from "../components/question-dock.tsx";

const dom = parseHTML("<html><body></body></html>");
Object.assign(globalThis, {
	window: dom.window,
	document: dom.document,
	HTMLElement: dom.window.HTMLElement,
	IS_REACT_ACT_ENVIRONMENT: true,
});

const quizInput = {
	question: "Which planet is closest to the sun?",
	options: [{ label: "Venus" }, { label: "Mercury" }, { label: "Mars" }],
	correctAnswer: "Mercury",
	explanation: "Mercury is the innermost planet.",
};

test("solo question dock: expanded header shows the collapse toggle; folded bar shows summary + Answer", () => {
	const expanded = renderToStaticMarkup(
		<QuestionDock
			toolName="quiz"
			toolCallId="p1"
			input={quizInput as never}
			expanded
			counter="#2"
			onExpand={() => {}}
			onCollapse={() => {}}
			onSubmit={() => {}}
			dictationClaim={false}
		/>,
	);
	assert.match(expanded, /data-testid="question-dock-toggle"/);
	assert.match(expanded, /aria-expanded="true"/);
	assert.match(expanded, /Cek/);
	assert.match(expanded, /#2/);
	assert.match(expanded, /Lipat ▴/);
	assert.match(expanded, /Which planet is closest to the sun\?/);

	const collapsed = renderToStaticMarkup(
		<QuestionDock
			toolName="quiz"
			toolCallId="p1"
			input={quizInput as never}
			expanded={false}
			counter="#2"
			onExpand={() => {}}
			onCollapse={() => {}}
			onSubmit={() => {}}
			dictationClaim={false}
		/>,
	);
	assert.match(collapsed, /invisible h-0 overflow-hidden/, "the full form stays hidden while folded");
	assert.match(collapsed, /data-testid="question-dock-bar"/);
	assert.match(collapsed, /Cek/);
	assert.match(collapsed, /Which planet is closest to the sun\?/);
	assert.match(collapsed, /data-testid="question-dock-counter"[^>]*>#2</);
	assert.match(collapsed, /Jawab/);
});

test("solo question dock: header toggle folds and expands; same question keeps state, new question opens expanded", async () => {
	const host = document.createElement("div");
	document.body.append(host);
	const root = createRoot(host);
	let expands = 0;
	let collapses = 0;
	const render = async (toolCallId: string, question: string) =>
		act(async () =>
			root.render(
				<QuestionDock
					toolName="quiz"
					toolCallId={toolCallId}
					input={{ ...quizInput, question } as never}
					counter="#2"
					onExpand={() => { expands++; }}
					onCollapse={() => { collapses++; }}
					onSubmit={() => {}}
					dictationClaim={false}
				/>,
			),
		);
	const click = async (selector: string) => {
		const el = host.querySelector<HTMLButtonElement>(selector);
		assert.ok(el, `missing ${selector}`);
		await act(async () => el.click());
	};
	const expanded = () =>
		!!host.querySelector('[data-testid="question-dock-toggle"]') && !host.querySelector('[data-testid="question-dock-bar"]');
	try {
		await render("q1", "First probe question?");
		assert.ok(expanded(), "a new question arrives expanded");
		assert.equal(host.querySelector('[data-testid="question-dock-toggle"]')?.getAttribute("aria-expanded"), "true");

		await click('[data-testid="question-dock-toggle"]');
		assert.equal(collapses, 1);
		assert.equal(expanded(), false);
		const bar = host.querySelector('[data-testid="question-dock-bar"]');
		assert.ok(bar, "collapsed renders the one-line summary bar");
		assert.match(bar.textContent ?? "", /Cek/);
		assert.match(bar.textContent ?? "", /First probe question\?/);
		assert.match(bar.textContent ?? "", /#2/);
		assert.notEqual(host.querySelector(".invisible.h-0.overflow-hidden"), null, "expanded form hidden while folded");
		assert.equal(host.querySelector(".invisible.h-0.overflow-hidden")?.getAttribute("data-testid"), null, "form wrapper carries the hidden classes");

		// Same question id keeps its collapse state across a re-render.
		await render("q1", "First probe question?");
		assert.equal(expanded(), false, "same question stays collapsed");
		assert.ok(host.querySelector('[data-testid="question-dock-bar"]'));

		await click('[data-testid="question-dock-bar"]');
		assert.equal(expands, 1);
		assert.ok(expanded(), "bar expands back to the full card");

		// Collapse again, then a NEW question id must arrive expanded.
		await click('[data-testid="question-dock-toggle"]');
		assert.equal(expanded(), false);
		await render("q2", "Second probe question?");
		assert.ok(expanded(), "a new question resets to expanded");
		assert.equal(host.querySelector('[data-testid="question-dock-bar"]'), null);
		assert.match(host.textContent ?? "", /Second probe question\?/);
	} finally {
		await act(async () => root.unmount());
		host.remove();
	}
});
