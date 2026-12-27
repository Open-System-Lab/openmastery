/** Client confirmation flow for "Hapus akun": click opens the confirm block,
 *  typed HAPUS enables the submit, wrong/absent phrase never submits, and a
 *  server refusal surfaces an inline alert without navigating away. */
import React, { act } from "react";
(globalThis as Record<string, unknown>).React = React;
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { Root } from "react-dom/client";
import { parseHTML } from "linkedom";
import { BuyCreditCta, DeleteAccountZone } from "../components/settings/profil-section.tsx";

const dom = parseHTML("<html><body></body></html>");
Object.assign(globalThis, {
	window: dom.window,
	document: dom.document,
	Element: dom.window.Element,
	HTMLElement: dom.window.HTMLElement,
	HTMLInputElement: dom.window.HTMLInputElement,
	Node: dom.window.Node,
	Event: dom.window.Event,
	IS_REACT_ACT_ENVIRONMENT: true,
});
Object.defineProperty(dom.document, "oninput", { configurable: true, value: null });
const { createRoot } = await import("react-dom/client");
let root: Root | undefined;
let host: HTMLDivElement | undefined;
const originalFetch = globalThis.fetch;
const byTest = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;

async function click(el: HTMLElement) {
	assert.ok(el);
	await act(async () => el.click());
}
const setInputValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value")!.set!;
async function type(value: string) {
	const input = byTest("profil-delete-phrase") as HTMLInputElement;
	await act(async () => {
		// Call the prototype setter so React's value tracker sees the change.
		setInputValue.call(input, value);
		input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
		input.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
	});
}

afterEach(async () => {
	await act(async () => root?.unmount());
	host?.remove();
	root = undefined;
	host = undefined;
	globalThis.fetch = originalFetch;
});

test("Hapus akun requires the typed HAPUS confirmation and posts only then", async () => {
	const calls: { url: string; init?: RequestInit }[] = [];
	globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
		calls.push({ url: String(url), init });
		return Response.json({ error: "Gagal menghapus akun. Coba lagi." }, { status: 500 });
	}) as typeof fetch;
	host = document.createElement("div") as unknown as HTMLDivElement;
	document.body.append(host);
	root = createRoot(host);
	await act(async () => root!.render(React.createElement(DeleteAccountZone)));

	await click(byTest("profil-delete-account"));
	assert.ok(byTest("profil-delete-confirm"));
	const submit = byTest("profil-delete-submit") as HTMLButtonElement;
	assert.equal(submit.disabled, true, "submit disabled before the phrase");

	await type("hapus");
	assert.equal((byTest("profil-delete-submit") as HTMLButtonElement).disabled, true, "wrong case stays disabled");
	assert.equal(calls.length, 0);

	await type("HAPUS");
	assert.equal((byTest("profil-delete-submit") as HTMLButtonElement).disabled, false);
	await click(byTest("profil-delete-submit"));
	await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
	assert.equal(calls.length, 1);
	assert.equal(calls[0]!.url, "/api/account/delete");
	assert.equal(calls[0]!.init?.method, "POST");
	assert.deepEqual(JSON.parse(String(calls[0]!.init?.body)), { confirm: "HAPUS" });
	assert.match(byTest("profil-delete-error").textContent ?? "", /Gagal menghapus akun/);

	await click(byTest("profil-delete-cancel"));
	assert.equal(byTest("profil-delete-confirm"), null, "cancel closes the confirm block");
});

test("Beli kredit closes the Settings dialog when navigating to /harga", async () => {
	let closed = 0;
	host = document.createElement("div") as unknown as HTMLDivElement;
	document.body.append(host);
	root = createRoot(host);
	await act(async () => root!.render(React.createElement(BuyCreditCta, { checkoutReady: true, onNavigate: () => { closed++; } })));
	const link = byTest("profil-buy") as HTMLAnchorElement;
	assert.equal(link.getAttribute("href"), "/harga");
	await click(link);
	assert.equal(closed, 1, "onClose fires before navigating to billing");
});
