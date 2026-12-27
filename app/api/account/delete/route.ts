import { NextResponse } from "next/server";
import {
	AccountDeleteError,
	deleteHostAccount,
	hostById,
	hostSessionFromCookieHeader,
	hostSessionVersion,
} from "@/src/server";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;
const CONFIRM_PHRASE = "HAPUS";
/** The EN interface asks for DELETE; both spellings confirm the deletion. */
const CONFIRM_PHRASES = new Set(["HAPUS", "DELETE"]);

function expireHostCookie(req: Request): string {
	const host = (req.headers.get("host") ?? "").split(":")[0]?.toLowerCase() ?? "";
	const loopback = host === "localhost" || host === "127.0.0.1";
	const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
	const secure = !loopback && proto === "https";
	return `kuis2_host=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}

/** POST /api/account/delete — permanently delete the signed-in host account.
 *  Requires { confirm: "HAPUS" }. Idempotent: a replayed deletion (valid signed
 *  cookie for an already-deleted account) answers ok + alreadyDeleted. */
export async function POST(req: Request) {
	const session = hostSessionFromCookieHeader(req.headers.get("cookie"));
	if (!session) {
		return Response.json({ error: "Host login required" }, { status: 401, headers: NO_STORE });
	}
	if (session.hostId === "breakglass") {
		return Response.json({ error: "Akun sistem tidak dapat dihapus" }, { status: 403, headers: NO_STORE });
	}
	const host = hostById(session.hostId);
	if (!host) {
		return Response.json({ error: "Host login required" }, { status: 401, headers: NO_STORE });
	}
	// Revoked/stale cookies are rejected while active; a tombstoned account
	// answers the idempotent already-deleted result to its signed cookie.
	if (host.status === "active" && hostSessionVersion(host.id) !== session.version) {
		return Response.json({ error: "Host login required" }, { status: 401, headers: NO_STORE });
	}
	if (host.status !== "active" && host.status !== "deleted") {
		return Response.json({ error: "Akun tidak aktif" }, { status: 403, headers: NO_STORE });
	}
	const body = (await req.json().catch(() => null)) as { confirm?: unknown } | null;
	if (typeof body?.confirm !== "string" || !CONFIRM_PHRASES.has(body.confirm)) {
		return Response.json(
			{ error: `Ketik ${CONFIRM_PHRASE} untuk mengonfirmasi penghapusan akun.` },
			{ status: 400, headers: NO_STORE },
		);
	}
	if (host.status === "deleted") {
		return Response.json(
			{
				ok: true,
				alreadyDeleted: true,
				deleted: { chats: 0, rooms: 0, guests: 0, questions: 0, answers: 0, reactions: 0, notesSources: 0, uploads: 0, hostFiles: false },
				retained: { invoicesAnonymised: 0, invoicesDeleted: 0 },
			},
			{ headers: NO_STORE },
		);
	}
	try {
		const result = await deleteHostAccount(host.id);
		const res = NextResponse.json(result, { headers: NO_STORE });
		res.headers.append("Set-Cookie", expireHostCookie(req));
		return res;
	} catch (error) {
		if (error instanceof AccountDeleteError) {
			return Response.json({ error: error.message, code: error.code }, { status: error.status, headers: NO_STORE });
		}
		return Response.json({ error: "Gagal menghapus akun. Coba lagi." }, { status: 500, headers: NO_STORE });
	}
}
