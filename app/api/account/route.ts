import { billingStatus, hostById, hostWeeklyUsage, requestHostId } from "@/src/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

/** GET /api/account — the signed-in host's identity (Google name + email)
 *  and credit balance for Settings → Profil. Host-gated by the proxy. */
export async function GET(req: Request) {
	const hostId = requestHostId(req);
	if (!hostId) return Response.json({ error: "Host login required" }, { status: 401, headers: NO_STORE });
	const host = hostById(hostId);
	if (!host || host.status !== "active") {
		return Response.json({ error: "Host login required" }, { status: 401, headers: NO_STORE });
	}
	const billing = billingStatus(hostId);
	return Response.json(
		{
			email: host.email,
			displayName: host.displayName ?? "",
			role: billing.role,
			credits: billing.credits,
			checkoutReady: billing.configured,
			usage: hostWeeklyUsage(hostId),
		},
		{ headers: NO_STORE },
	);
}
