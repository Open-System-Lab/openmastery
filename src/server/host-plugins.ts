/**
 * Per-host plugin enablement (openmastery, 2026-12-26): each host account
 * picks which installed plugins are offered to it. Default is ALL OFF — a
 * fresh host starts with every switch off, nothing hidden. One row per
 * (host_id, plugin_id) in rooms.db, same store as host accounts/settings.
 *
 * `breakglass` is the pre-accounts system host (and the test seam): it keeps
 * the legacy global plugins-state.json toggle untouched.
 */
import { roomDb } from "./rooms.ts";
import type { PluginInfo } from "../core/plugins.ts";

let ready = false;
function table(): void {
	if (ready) return;
	roomDb().exec(
		"CREATE TABLE IF NOT EXISTS host_plugins (" +
			"host_id TEXT NOT NULL, plugin_id TEXT NOT NULL, enabled INTEGER NOT NULL, updated_at INTEGER NOT NULL, " +
			"PRIMARY KEY (host_id, plugin_id))",
	);
	ready = true;
}

/** Whether plugin enablement is scoped to this host id (breakglass/null stay global). */
export function perHostPlugins(hostId: string | null): hostId is string {
	return !!hostId && hostId !== "breakglass";
}

/** Every explicit row for this host: {pluginId: enabled}. Absent = off. */
export function readHostPlugins(hostId: string): Record<string, boolean> {
	table();
	const rows = roomDb().prepare("SELECT plugin_id, enabled FROM host_plugins WHERE host_id = ?").all(hostId) as
		| { plugin_id?: unknown; enabled?: unknown }[]
		| undefined;
	const out: Record<string, boolean> = Object.create(null);
	for (const row of rows ?? []) {
		if (typeof row.plugin_id === "string") out[row.plugin_id] = row.enabled === 1;
	}
	return out;
}

export function isHostPluginEnabled(hostId: string, pluginId: string): boolean {
	table();
	const row = roomDb().prepare("SELECT enabled FROM host_plugins WHERE host_id = ? AND plugin_id = ?").get(hostId, pluginId) as
		| { enabled?: unknown }
		| undefined;
	return row?.enabled === 1;
}

export function writeHostPlugin(hostId: string, pluginId: string, enabled: boolean, now = Date.now()): void {
	table();
	roomDb()
		.prepare("INSERT INTO host_plugins (host_id, plugin_id, enabled, updated_at) VALUES (?, ?, ?, ?) " +
			"ON CONFLICT(host_id, plugin_id) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at")
		.run(hostId, pluginId, enabled ? 1 : 0, now);
}

/** Off unless this host turned the plugin on; breakglass/null = legacy allowed. */
export function pluginOfferedToHost(hostId: string | null, pluginId: string): boolean {
	if (!perHostPlugins(hostId)) return true;
	return isHostPluginEnabled(hostId, pluginId);
}

/** Per-host view of the plugin catalog: enabled = host picked it AND it is live globally. */
export function hostPluginCatalog<T extends { plugins: PluginInfo[] }>(hostId: string | null, catalog: T): T {
	if (!perHostPlugins(hostId)) return catalog;
	const on = readHostPlugins(hostId);
	return {
		...catalog,
		plugins: catalog.plugins.map(plugin => on[plugin.id] === true && plugin.enabled
			? plugin
			: { ...plugin, enabled: false, status: "disabled" as const }),
	};
}
