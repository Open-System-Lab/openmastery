import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import type { PluginInference, PluginInfo, PluginLearningData } from "../src/core/plugins.ts";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kuis2-host-plugins-"));
process.env.LH_DATA_DIR = tmp;
process.env.KUIS2_DB_PATH = path.join(tmp, "rooms.db");
process.env.KUIS2_TEST_HOST = "0";
process.env.ADMIN_EMAILS = "admin@example.com";

const { readHostPlugins, writeHostPlugin, isHostPluginEnabled, hostPluginCatalog, pluginOfferedToHost } =
	await import("../src/server/host-plugins.ts");
const { resetRoomDbForTests, resolveGoogleHost, hostSessionVersion } = await import("../src/server/rooms.ts");
const { makeHostCookieValue } = await import("../src/server/room-auth.ts");
const { createPluginHost } = await import("../src/server/plugin-host.ts");
import type { PluginAgentService } from "../src/core/plugin-agents.ts";
import type { PluginWorkerService } from "../src/core/plugin-workers.ts";

resetRoomDbForTests();
const a = resolveGoogleHost({ googleSub: "sub-a", email: "a@example.com", displayName: "A" });
const b = resolveGoogleHost({ googleSub: "sub-b", email: "b@example.com", displayName: "B" });
const c = resolveGoogleHost({ googleSub: "sub-c", email: "c@example.com", displayName: "C" });
assert.ok(a.ok && b.ok && c.ok);
const cookie = (id: string) => `kuis2_host=${encodeURIComponent(makeHostCookieValue(id, Date.now(), hostSessionVersion(id)))}`;

const info = (id: string, enabled = true): PluginInfo => ({
	id, origin: "core", enabled, status: enabled ? "active" : "disabled",
	revision: "one", manifest: { apiVersion: 1, id, name: id, version: "1.0.0", minAppVersion: "0.3.7" },
});

test("host plugin enablement persists per host and defaults off", () => {
	assert.equal(Object.keys(readHostPlugins(a.host.id)).length, 0);
	assert.equal(isHostPluginEnabled(a.host.id, "flashcards"), false);
	writeHostPlugin(a.host.id, "flashcards", true);
	assert.equal(isHostPluginEnabled(a.host.id, "flashcards"), true);
	assert.equal(isHostPluginEnabled(b.host.id, "flashcards"), false);
	writeHostPlugin(a.host.id, "flashcards", false);
	assert.equal(isHostPluginEnabled(a.host.id, "flashcards"), false);
	// breakglass/null keep the legacy global behavior.
	assert.equal(pluginOfferedToHost(null, "flashcards"), true);
	assert.equal(pluginOfferedToHost("breakglass", "flashcards"), true);
	assert.equal(pluginOfferedToHost(a.host.id, "flashcards"), false);
});

test("catalog mask: a host sees only its own switches on; every plugin stays listed", () => {
	const catalog = { plugins: [info("flashcards"), info("drawing-pad")], directory: "/data/plugins", conflicts: [] };
	writeHostPlugin(a.host.id, "flashcards", true);
	const seenA = hostPluginCatalog(a.host.id, catalog);
	assert.deepEqual(seenA.plugins.map(p => [p.id, p.enabled, p.status]), [["flashcards", true, "active"], ["drawing-pad", false, "disabled"]]);
	const seenB = hostPluginCatalog(b.host.id, catalog);
	assert.deepEqual(seenB.plugins.map(p => [p.id, p.enabled]), [["flashcards", false], ["drawing-pad", false]]);
	assert.equal(hostPluginCatalog("breakglass", catalog), catalog);
	// A plugin globally off stays off even when the host row says on.
	const globallyOff = { plugins: [{ ...info("flashcards"), enabled: false, status: "disabled" as const }] };
	assert.equal(hostPluginCatalog(a.host.id, globallyOff).plugins[0]!.enabled, false);
});

test("plugin host skips contributions from a package the current host has not enabled", async (t: TestContext) => {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "kuis2-plugin-allowed-"));
	const directory = path.join(root, "plugins");
	const dist = path.join(directory, "fixture", "dist");
	fs.mkdirSync(dist, { recursive: true });
	fs.writeFileSync(path.join(root, "plugins-state.json"), JSON.stringify({ version: 1, enabled: {}, communityEnabled: true }));
	fs.writeFileSync(path.join(dist, "manifest.json"), JSON.stringify({
		apiVersion: 1, id: "fixture", name: "Fixture", version: "1.0.0", minAppVersion: "0.3.0", backend: "backend.cjs", main: "main.js",
	}));
	fs.writeFileSync(path.join(dist, "main.js"), "export function activate() {};");
	fs.writeFileSync(path.join(dist, "backend.cjs"), "exports.activate = ctx => { ctx.registerInstructions({ agents: ['teacher'], text: 'Fixture instruction' }); };");
	let allowed = false;
	const host = createPluginHost({
		directory, appVersion: "0.3.7", pluginAllowed: () => allowed,
		createServices: () => ({
			learning: {} as PluginLearningData, inference: {} as PluginInference,
			agents: { dispose: async () => {} } as PluginAgentService,
			workers: { dispose: async () => {} } as PluginWorkerService,
			createBackgroundTool() { throw new Error("unused"); },
		}),
	});
	t.after(async () => { await host.dispose(); fs.rmSync(root, { recursive: true, force: true }); });
	await host.initialize();
	await host.setEnabled("fixture", true);
	const turn = { chatId: "chat-one", agent: "teacher" as const };
	assert.deepEqual(host.agentContributions(turn, []).instructions, []);
	allowed = true;
	assert.deepEqual(host.agentContributions(turn, []).instructions, ["Fixture instruction"]);
	allowed = false;
	assert.deepEqual(host.agentContributions(turn, []).instructions, []);
});

test("PUT /api/host-plugins toggles for the calling host only; GET /api/plugins is per host", async () => {
	const dist = path.join(tmp, "plugins", "host-fixture", "dist");
	fs.mkdirSync(dist, { recursive: true });
	fs.writeFileSync(path.join(tmp, "plugins-state.json"), JSON.stringify({ version: 1, enabled: {}, communityEnabled: true }));
	fs.writeFileSync(path.join(dist, "manifest.json"), JSON.stringify({
		apiVersion: 1, id: "host-fixture", name: "Host Fixture", version: "1.0.0", minAppVersion: "0.3.0",
		description: "Fixture plugin", backend: "backend.cjs", main: "main.js",
	}));
	fs.writeFileSync(path.join(dist, "main.js"), "export function activate() {};");
	fs.writeFileSync(path.join(dist, "backend.cjs"), "exports.activate = ctx => { ctx.registerInstructions({ agents: ['teacher'], text: 'Fixture instruction' }); };");
	const { PUT } = await import("../app/api/host-plugins/route.ts");
	const { GET } = await import("../app/api/plugins/route.ts");
	const put = (hostId: string, body: unknown) => PUT(new Request("http://localhost/api/host-plugins", {
		method: "PUT", headers: { cookie: cookie(hostId), "Content-Type": "application/json" }, body: JSON.stringify(body),
	}));
	const list = async (hostId: string) => {
		const response = await GET(new Request("http://localhost/api/plugins", { headers: { cookie: cookie(hostId) } }));
		const body = await response.json() as { plugins: { id: string; enabled: boolean }[] };
		return Object.fromEntries(body.plugins.map(plugin => [plugin.id, plugin.enabled]));
	};

	assert.equal((await list(c.host.id))["host-fixture"], false, "a fresh host defaults every plugin off");
	const on = await put(a.host.id, { id: "host-fixture", enabled: true });
	assert.equal(on.status, 200);
	const onBody = await on.json() as { plugins: { id: string; enabled: boolean }[] };
	assert.equal(onBody.plugins.find(plugin => plugin.id === "host-fixture")?.enabled, true);
	assert.equal((await list(a.host.id))["host-fixture"], true);
	assert.equal((await list(b.host.id))["host-fixture"], false, "host B stays off after A enables");
	const off = await put(a.host.id, { id: "host-fixture", enabled: false });
	assert.equal(off.status, 200);
	assert.equal((await list(a.host.id))["host-fixture"], false);
	assert.equal((await put(a.host.id, { id: "nope", enabled: true })).status, 404);
	assert.equal((await put(a.host.id, { id: "host-fixture", enabled: "yes" })).status, 400);
});
