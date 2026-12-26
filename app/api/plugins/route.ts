import type { PluginInfo } from "@/src/core";
import { hostPluginCatalog, isAdminHost, pluginTransport, requestHostId } from "@/src/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const adminOnly = (request: Request) => isAdminHost(requestHostId(request))
	? null
	: Response.json({ error: "Admin only" }, { status: 403, headers: { "Cache-Control": "no-store" } });
/** The catalog is shared; `enabled` is per host (default off). */
async function forHost(request: Request, pending: Promise<Response>): Promise<Response> {
	const response = await pending;
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok || !body || typeof body !== "object") {
		return Response.json(body, { status: response.status, headers: { "Cache-Control": "no-store" } });
	}
	return Response.json(hostPluginCatalog(requestHostId(request), body as { plugins: PluginInfo[] }), {
		headers: { "Cache-Control": "no-store" },
	});
}
export function GET(request: Request) { return forHost(request, pluginTransport.list()); }
export function POST(request: Request) { return adminOnly(request) ?? forHost(request, pluginTransport.refresh(request)); }
export function PUT(request: Request) { return adminOnly(request) ?? forHost(request, pluginTransport.setCommunityEnabled(request)); }
