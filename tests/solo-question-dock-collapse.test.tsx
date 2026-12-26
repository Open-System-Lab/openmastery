/** Solo QuestionDock parity with HostQuestionDock: the expanded card header
 *  carries the collapse toggle (label + counter + "Collapse ▴"), and the folded
 *  bar is the one-line summary (label + question + counter + "Answer"). */
import React from "react";
import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { QuestionDock } from "../components/question-dock.tsx";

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
	assert.match(expanded, /Check/);
	assert.match(expanded, /#2/);
	assert.match(expanded, /Collapse ▴/);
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
	assert.match(collapsed, /Check/);
	assert.match(collapsed, /Which planet is closest to the sun\?/);
	assert.match(collapsed, /data-testid="question-dock-counter"[^>]*>#2</);
	assert.match(collapsed, /Answer/);
});
