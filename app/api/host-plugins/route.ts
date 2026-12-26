/**
 * PUT /api/host-plugins — a host switches one installed plugin on/off for
 * itself. { id, enabled }. Enabling activates the package globally if needed
 * (activation is process-wide); disabling only clears this host's row, so
 * other hosts keep their choice. Default for any host is off.
 */
import { PLUGIN_ID_PATTERN } from "@/src/core";
import { getPluginHost, hostRequired, hostPluginCatalog, isPluginHostError, pluginTransport, requestHostId, writeHostPlugin } from "@/src/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" } as const;

export async function PUT(request: Request) {
	const hostId = requestHostId(request);
	if (!hostId) return hostRequired();
	const body: unknown = await request.json().catch(() => null);
	const { id, enabled } = body && typeof body === "object" ? body as { id?: unknown; enabled?: unknown } : {};
	if (typeof id !== "string" || !PLUGIN_ID_PATTERN.test(id) || typeof enabled !== "boolean") {
		return Response.json({ error: "id (plugin id) and enabled (boolean) are required" }, { status: 400, headers: noStore });
	}
	try {
		const host = await getPluginHost();
		const pkg = host.list().find(plugin => plugin.id === id);
		if (!pkg) return Response.json({ error: "Unknown plugin" }, { status: 404, headers: noStore });
		if (enabled && (!pkg.enabled || pkg.status !== "active")) await host.setEnabled(id, true, { background: true });
		writeHostPlugin(hostId, id, enabled);
	} catch (error) {
		if (isPluginHostError(error)) return Response.json({ error: error.message }, { status: error.status, headers: noStore });
		return Response.json({ error: error instanceof Error ? error.message : "Plugin toggle failed" }, { status: 500, headers: noStore });
	}
	const listed = await pluginTransport.list();
	const catalog: unknown = await listed.json();
	return Response.json(hostPluginCatalog(hostId, catalog as Parameters<typeof hostPluginCatalog>[1]), { headers: noStore });
}
