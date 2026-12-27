import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import { test } from "node:test";
import { createRoot } from "react-dom/client";
import { parseHTML } from "linkedom";
import { HostQuestionDock } from "../components/host-question-dock.tsx";

const dom = parseHTML("<html><body></body></html>");
Object.assign(globalThis, {
	window: dom.window, document: dom.document, HTMLElement: dom.window.HTMLElement,
	IS_REACT_ACT_ENVIRONMENT: true,
});

function setHidden(hidden: boolean) {
	Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
}

function okBody(withQuestion: boolean) {
	return {
		code: "ABC123",
		question: withQuestion ? {
			id: 1, tool: "probe", kind: "quiz", question: "What is 2 + 2?", mode: "single",
			multiSelect: false, options: [{ letter: "A", label: "3", value: "3" }, { letter: "B", label: "4", value: "4" }],
			revealed: false,
		} : null,
		distribution: [], answeredCount: 0, meanConfidence: null, reaction: null, guests: [],
	};
}

const ok = (withQuestion = true) => async () => new Response(JSON.stringify(okBody(withQuestion)), { status: 200 });
const fail = (status: number, error = "boom") => async () => new Response(JSON.stringify({ error }), { status });

// The dock used to render "Loading question…" forever whenever /api/room/host
// answered non-200 (e.g. 404 for a solo session with no room) or threw.
async function settle(host: Element, re: RegExp, timeoutMs = 1500) {
	const start = Date.now();
	while (Date.now() - start < timeoutMs && !re.test(host.textContent ?? "")) {
		await act(async () => { await new Promise((r) => setTimeout(r, 25)); });
	}
	return host.textContent ?? "";
}

async function wait(ms: number) {
	await act(async () => { await new Promise((r) => setTimeout(r, ms)); });
}

async function mount(script: Array<() => Promise<Response>>) {
	const original = globalThis.fetch;
	const calls: RequestInit[] = [];
	globalThis.fetch = ((_url: string, init?: RequestInit) => {
		calls.push(init ?? {});
		const step = script[Math.min(calls.length - 1, script.length - 1)]!;
		return Promise.resolve(step());
	}) as typeof fetch;
	const host = document.createElement("div"); document.body.append(host);
	const root = createRoot(host);
	await act(async () => root.render(<HostQuestionDock chatId="c1" tool="quiz" />));
	return {
		host, calls,
		async unmount() {
			await act(async () => root.unmount());
			globalThis.fetch = original;
			setHidden(false);
			host.remove();
		},
	};
}

test("host question dock: 404 (room closed/swept) is terminal 'Sesi kelas berakhir', polling stops", async () => {
	for (const error of ["No room for this session", "No such room"]) {
		const dock = await mount([fail(404, error)]);
		try {
			const text = await settle(dock.host, /Sesi kelas berakhir\./);
			assert.match(text, /Sesi kelas berakhir\./);
			assert.doesNotMatch(text, /Loading question…/);
			const count = dock.calls.length;
			await wait(1200);
			assert.equal(dock.calls.length, count, "poll interval must stop on ended");
			assert.equal(dock.calls[0]?.credentials, "same-origin");
		} finally { await dock.unmount(); }
	}
});

test("host question dock: 401 is terminal auth with login CTA, polling stops", async () => {
	const dock = await mount([fail(401, "Host login required")]);
	try {
		const text = await settle(dock.host, /Sesi login berakhir/);
		assert.match(text, /Sesi login berakhir — masuk kembali untuk melanjutkan\./);
		const link = dock.host.querySelector('[data-testid="host-question-auth"] a');
		assert.equal(link?.getAttribute("href"), "/login");
		const count = dock.calls.length;
		await wait(1200);
		assert.equal(dock.calls.length, count, "poll interval must stop on auth");
		assert.doesNotMatch(text, /Loading question…/);
	} finally { await dock.unmount(); }
});

test("host question dock: first-load network failure and question:null still render proper states", async () => {
	const failed = await mount([async () => { throw new Error("offline"); }]);
	try {
		const text = await settle(failed.host, /Pertanyaan gagal dimuat \(gangguan jaringan\)\./);
		assert.match(text, /Pertanyaan gagal dimuat \(gangguan jaringan\)\./);
		assert.doesNotMatch(text, /Loading question…/);
	} finally { await failed.unmount(); }

	const empty = await mount([ok(false)]);
	try {
		const text = await settle(empty.host, /Belum ada pertanyaan\. Pertanyaan baru akan muncul di sini\./);
		assert.match(text, /Belum ada pertanyaan\. Pertanyaan baru akan muncul di sini\./);
	} finally { await empty.unmount(); }
});

test("host question dock: one transient blip keeps the live card + 'penyegaran gagal', no full error", async () => {
	const dock = await mount([ok(true), fail(503), ok(true)]);
	try {
		await settle(dock.host, /What is 2 \+ 2\?/);
		const text = await settle(dock.host, /penyegaran gagal/);
		assert.match(text, /· penyegaran gagal/);
		assert.match(text, /What is 2 \+ 2\?/);
		assert.doesNotMatch(text, /Pertanyaan gagal dimuat/);
		assert.equal(dock.host.querySelector('[data-testid="host-question-error"]'), null);
		// Next successful poll clears the hint and keeps the card.
		const start = Date.now();
		while (Date.now() - start < 2000 && /penyegaran gagal/.test(dock.host.textContent ?? "")) await wait(50);
		assert.doesNotMatch(dock.host.textContent ?? "", /penyegaran gagal/);
		assert.match(dock.host.textContent ?? "", /What is 2 \+ 2\?/);
	} finally { await dock.unmount(); }
});

test("host question dock: 3 consecutive failures after a state show full error; 5 show reload hint", async () => {
	const three = await mount([ok(true), fail(500), fail(500), fail(500)]);
	try {
		await settle(three.host, /What is 2 \+ 2\?/);
		const text = await settle(three.host, /Pertanyaan gagal dimuat \(kode 500\)\./, 4000);
		assert.match(text, /Pertanyaan gagal dimuat \(kode 500\)\./);
	} finally { await three.unmount(); }

	const five = await mount([ok(true), fail(500), fail(500), fail(500), fail(500), fail(500)]);
	try {
		await settle(five.host, /What is 2 \+ 2\?/);
		const text = await settle(five.host, /Perlu pembaruan halaman/, 6000);
		assert.match(text, /Perlu pembaruan halaman — muat ulang\./);
		const btn = five.host.querySelector('[data-testid="host-question-stale"] button');
		assert.ok(btn, "reload button");
		assert.equal(btn.textContent, "Muat ulang");
		const count = five.calls.length;
		await wait(1200);
		assert.equal(five.calls.length, count, "poll interval must stop on stale");
	} finally { await five.unmount(); }
});

test("host question dock: polling pauses while document.hidden and resumes on visible", async () => {
	setHidden(true);
	const dock = await mount([ok(true)]);
	try {
		await wait(1200);
		assert.equal(dock.calls.length, 0, "no fetch while hidden");
		setHidden(false);
		await act(async () => {
			document.dispatchEvent(new dom.window.Event("visibilitychange"));
			await new Promise((r) => setTimeout(r, 50));
		});
		const text = await settle(dock.host, /What is 2 \+ 2\?/);
		assert.match(text, /What is 2 \+ 2\?/);
		assert.ok(dock.calls.length >= 1);
	} finally { await dock.unmount(); }
});
