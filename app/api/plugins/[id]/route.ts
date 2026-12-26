import { isAdminHost, perHostPlugins, pluginTransport, requestHostId, writeHostPlugin } from "@/src/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Admin-only global toggle; a real host's own row mirrors it so its view agrees. */
export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
	const hostId = requestHostId(request);
	if (!isAdminHost(hostId)) return Response.json({ error: "Admin only" }, { status: 403, headers: { "Cache-Control": "no-store" } });
	const { id } = await context.params;
	const body: unknown = await request.clone().json().catch(() => null);
	const response = await pluginTransport.setEnabled(id, request);
	const enabled = body && typeof body === "object" ? (body as { enabled?: unknown }).enabled : undefined;
	if (response.ok && typeof enabled === "boolean" && perHostPlugins(hostId)) writeHostPlugin(hostId, id, enabled);
	return response;
}
