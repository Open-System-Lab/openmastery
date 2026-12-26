/**
 * Host account deletion (Settings → Profil → "Hapus akun").
 *
 * Destructive contract:
 * - hard-deleted: chats (JSON records, rooms.db mappings, extraction coverage
 *   and delete-nodes graph traces), host-owned notes sources (organization
 *   folders owned by the host — the global notes ledgers carry no host column),
 *   rooms/guests/questions/answers/reactions, host_settings, host_plugins,
 *   turn_meter, credit_ledger, uploads metadata + R2 objects, and the host's
 *   /data/users/<host_id> file folder;
 * - anonymised and retained: paid invoices (number, pack, amount, dates) for
 *   tax/accounting — host_id becomes a non-reversible tombstone and DOKU
 *   session fields are cleared; unpaid invoices are deleted;
 * - hosts row stays as a tombstone (status='deleted', email replaced,
 *   google_sub/display_name/password cleared) so the email is not reusable and
 *   a repeated call is idempotent; session_version is bumped to revoke cookies.
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { createHash } from "node:crypto";
import { PATHS } from "../../config.ts";
import { deleteSourcesTraces } from "../core/graph-deletion.ts";
import { extractionStatuses } from "../agent/subagents/extraction.ts";
import { deleteIdleChatRecord, settleChatsForDeletion } from "./chats.ts";
import { deleteHostSettings } from "./host-settings.ts";
import { hostChatIds, roomDb } from "./rooms.ts";
import { stores } from "./stores.ts";
import { deleteHostUploads } from "./uploads.ts";

export class AccountDeleteError extends Error {
	constructor(public readonly status: number, public readonly code: string, message: string) {
		super(message);
		this.name = "AccountDeleteError";
	}
}

export interface AccountDeleteResult {
	ok: true;
	alreadyDeleted: boolean;
	deleted: {
		chats: number;
		rooms: number;
		guests: number;
		questions: number;
		answers: number;
		reactions: number;
		notesSources: number;
		uploads: number;
		hostFiles: boolean;
	};
	retained: { invoicesAnonymised: number; invoicesDeleted: number };
}

const EMPTY_DELETED: AccountDeleteResult["deleted"] = {
	chats: 0, rooms: 0, guests: 0, questions: 0, answers: 0, reactions: 0, notesSources: 0, uploads: 0, hostFiles: false,
};

function hostFilesRoot(hostId: string): string | null {
	if (!/^[A-Za-z0-9_-]{1,80}$/.test(hostId)) return null;
	return path.join(PATHS.data, "users", hostId);
}

function invoiceTombstone(hostId: string): string {
	return `deleted:${createHash("sha256").update(hostId).digest("hex").slice(0, 12)}`;
}

/** Delete everything the host owns; safe to call again after a partial run.
 *  Caller owns auth gating and the already-deleted fast path. */
export async function deleteHostAccount(hostId: string): Promise<AccountDeleteResult> {
	const db = roomDb();
	const chatIds = hostChatIds(hostId);

	// 1. Gates: running turns/jobs refuse (409) before anything is touched.
	const settled = await settleChatsForDeletion([...chatIds]);
	if (settled) {
		const failure = settled.failure;
		throw new AccountDeleteError(failure.status === 503 ? 503 : 409, failure.code, failure.error);
	}

	// 2. Notes sources attributable to this host: placements inside the host's
	//    own organization folders, or files under the host's jail folder.
	const org = stores.sourceOrganizationStore.read();
	const hostFolderIds = new Set(org.folders.filter((f) => f.hostId === hostId).map((f) => f.id));
	const root = hostFilesRoot(hostId);
	const noteIds = new Set(
		stores.graphStore
			.readSources()
			.filter((s) => {
				const placement = org.placements[s.id];
				if (placement && placement.folderId !== null && hostFolderIds.has(placement.folderId)) return true;
				if (!root) return false;
				const resolved = path.resolve(s.filePath);
				return resolved === root || resolved.startsWith(root + path.sep);
			})
			.map((s) => s.id),
	);
	if (extractionStatuses().some((run) => noteIds.has(run.chatId))) {
		throw new AccountDeleteError(409, "extraction_running", "Ekstraksi catatan masih berjalan — coba lagi sebentar lagi");
	}

	// 3. One graph ledger rewrite for every source the host owns, then the
	//    per-chat records (files + jobs); stale mappings without a file are dropped below.
	const sourceIds = new Set<string>([...chatIds, ...noteIds]);
	deleteSourcesTraces(stores.graphStore, sourceIds, "delete-nodes");
	if (noteIds.size > 0) stores.graphStore.deleteSources(noteIds);
	for (const chatId of chatIds) {
		if (!stores.chatStore.getChat(chatId)) continue;
		const outcome = deleteIdleChatRecord(chatId);
		if (!outcome.ok) throw new AccountDeleteError(outcome.status === 503 ? 503 : 409, outcome.code, outcome.error);
	}

	// 4. Source organization: drop the host's folders and placements, unplace
	//    anything that happened to sit inside one of those folders.
	if (org.folders.some((f) => f.hostId === hostId) || [...sourceIds].some((id) => id in org.placements)) {
		const state = structuredClone(org);
		const deletedFolders = new Set(state.folders.filter((f) => f.hostId === hostId).map((f) => f.id));
		state.folders = state.folders.filter((f) => !deletedFolders.has(f.id));
		state.placements = Object.fromEntries(
			Object.entries(state.placements).flatMap(([id, placement]) => {
				if (sourceIds.has(id)) return [];
				if (placement.folderId !== null && deletedFolders.has(placement.folderId)) return [[id, { ...placement, folderId: null }]];
				return [[id, placement]];
			}),
		);
		stores.sourceOrganizationStore.write(state);
	}

	// 5. Async external cleanup: R2 upload objects + host jail folder.
	const uploads = await deleteHostUploads(hostId);
	let hostFiles = false;
	if (root) {
		try {
			fs.rmSync(root, { recursive: true, force: true });
			hostFiles = true;
		} catch {
			hostFiles = false;
		}
	}

	// 6. Synchronous DB block: all host rows except retained invoices + tombstoned host.
	const deleted = { ...EMPTY_DELETED, chats: chatIds.size, notesSources: noteIds.size, uploads, hostFiles };
	let invoicesAnonymised = 0;
	let invoicesDeleted = 0;
	db.exec("BEGIN IMMEDIATE");
	try {
		const codes = new Set<string>();
		for (const row of db.prepare("SELECT code FROM rooms WHERE host_id = ?").all(hostId) as { code?: unknown }[]) {
			if (typeof row.code === "string") codes.add(row.code);
		}
		for (const chatId of chatIds) {
			const room = db.prepare("SELECT code FROM rooms WHERE chat_id = ?").get(chatId) as { code?: unknown } | undefined;
			if (typeof room?.code === "string") codes.add(room.code);
		}
		for (const code of codes) {
			deleted.answers += Number(db.prepare("DELETE FROM answers WHERE question_id IN (SELECT id FROM questions WHERE code = ?)").run(code).changes);
			deleted.reactions += Number(db.prepare("DELETE FROM reactions WHERE question_id IN (SELECT id FROM questions WHERE code = ?)").run(code).changes);
			deleted.questions += Number(db.prepare("DELETE FROM questions WHERE code = ?").run(code).changes);
			deleted.guests += Number(db.prepare("DELETE FROM guests WHERE code = ?").run(code).changes);
			deleted.rooms += Number(db.prepare("DELETE FROM rooms WHERE code = ?").run(code).changes);
		}
		deleted.rooms += Number(db.prepare("DELETE FROM rooms WHERE host_id = ?").run(hostId).changes);
		db.prepare("DELETE FROM chats WHERE host_id = ?").run(hostId);
		db.prepare("DELETE FROM turn_meter WHERE host_id = ?").run(hostId);
		db.prepare("DELETE FROM credit_ledger WHERE host_id = ?").run(hostId);
		deleteHostSettings(hostId);
		const hasHostPlugins = db.prepare("SELECT 1 AS present FROM sqlite_master WHERE type = 'table' AND name = 'host_plugins'").get();
		if (hasHostPlugins) db.prepare("DELETE FROM host_plugins WHERE host_id = ?").run(hostId);

		invoicesDeleted = Number(db.prepare("DELETE FROM invoices WHERE host_id = ? AND status != 'paid'").run(hostId).changes);
		invoicesAnonymised = Number(
			db.prepare("UPDATE invoices SET host_id = ?, doku_url = '', doku_session = '' WHERE host_id = ? AND status = 'paid'")
				.run(invoiceTombstone(hostId), hostId).changes,
		);

		db.prepare(
			"UPDATE hosts SET email = ?, google_sub = NULL, display_name = 'Akun dihapus', password_hash = '', " +
				"status = 'deleted', plan = 'free', plan_until = NULL, rooms_limit = NULL, role = 'host', " +
				"session_version = session_version + 1 WHERE id = ?",
		).run(`deleted+${hostId}@deleted.invalid`, hostId);
		db.exec("COMMIT");
	} catch (error) {
		try { db.exec("ROLLBACK"); } catch { /* ignore */ }
		throw error;
	}

	return { ok: true, alreadyDeleted: false, deleted, retained: { invoicesAnonymised, invoicesDeleted } };
}
