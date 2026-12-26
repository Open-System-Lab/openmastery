import { pluginTransport, pluginOfferedToHost, requestHostId } from "@/src/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
	const id = (await context.params).id;
	// A plugin this host has not switched on is not offered to its sessions.
	if (!pluginOfferedToHost(requestHostId(request), id)) {
		return Response.json({ error: "Plugin unavailable" }, { status: 404, headers: { "Cache-Control": "no-store" } });
	}
	return pluginTransport.call(id, request);
}
