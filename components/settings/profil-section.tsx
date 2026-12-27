"use client";
/**
 * Settings → Profil: Google account name + email (read-only), plan and
 * credit balance with the buy link, legal links, and Keluar — the logout
 * control moved here from the toolbars (it overlapped the graph gear).
 * Copy is Indonesian only; no mixed EN labels.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { Button } from "@/components/ui/button";
import { CREDIT_ZERO_COPY, FREE_RULE_COPY, creditBalanceView, creditAmountLabel, freeQuotaShortLabel, type TurnQuota } from "@/src/core";
import { SettingsRow } from "./controls.tsx";

interface AccountInfo {
	email: string;
	displayName: string;
	role: string;
	credits: number;
	checkoutReady: boolean;
	usage?: TurnQuota;
}

/** The buy-credit CTA: a real link once QRIS checkout is configured, a quiet
 *  "segera hadir" note until then (checkout is gated by DOKU readiness). */
export function BuyCreditCta({ checkoutReady, onNavigate }: { checkoutReady: boolean; onNavigate?: () => void }) {
	return checkoutReady ? (
		<a href="/harga" data-testid="profil-buy" onClick={() => onNavigate?.()} className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground">
			Beli kredit
		</a>
	) : (
		<span data-testid="profil-buy-soon" aria-disabled="true" className="text-xs text-muted-foreground/70">
			Beli kredit · segera hadir
		</span>
	);
}

export function ProfilSection({ onCloseSettings }: { onCloseSettings?: () => void } = {}) {
	const [account, setAccount] = useState<AccountInfo | null>(null);
	const [error, setError] = useState(false);
	useEffect(() => {
		let alive = true;
		fetch("/api/account", { cache: "no-store" })
			.then((res) => (res.ok ? (res.json() as Promise<AccountInfo>) : Promise.reject(new Error(String(res.status)))))
			.then((body) => { if (alive) setAccount(body); })
			.catch(() => { if (alive) setError(true); });
		return () => { alive = false; };
	}, []);
	const pending = account === null && !error;
	const initial = (account?.displayName || account?.email || "?").trim().charAt(0).toUpperCase();
	const plan = account?.role === "admin" ? "Admin" : "Gratis";
	const balance = account?.usage ? creditBalanceView(account.usage, account.credits) : null;
	const unlimitedFree = balance?.weeklyLimit === null;
	return (
		<div className="flex flex-col gap-4">
			{error && (
				<p role="alert" data-testid="profil-error" className="text-xs text-error">
					Gagal memuat profil. Muat ulang untuk mencoba lagi.
				</p>
			)}
			<div className="flex items-center gap-3">
				<span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-background font-ui text-sm text-muted-foreground">
					{pending ? "…" : initial}
				</span>
				<div className="min-w-0">
					<p data-testid="profil-name" className="truncate font-ui text-sm text-foreground">
						{pending ? "Memuat…" : account?.displayName || "—"}
					</p>
					<p data-testid="profil-email" className="truncate text-xs text-muted-foreground">
						{pending ? "" : account?.email || "—"}
					</p>
				</div>
			</div>
			<div className="border-t border-border/60 pt-1">
				<SettingsRow label="Paket" testid="profil-plan">
					<span data-testid="profil-plan-value" className="font-ui text-sm">{pending ? "Memuat…" : plan}</span>
				</SettingsRow>
				<SettingsRow label="Kuota gratis" hint={unlimitedFree ? undefined : FREE_RULE_COPY} testid="profil-free-credit">
					<span data-testid="profil-free-credit-value" className="font-ui text-sm tabular-nums">
						{pending ? "Memuat…" : account?.usage ? freeQuotaShortLabel(account.usage, account.credits) : "—"}
					</span>
				</SettingsRow>
				<SettingsRow label="Kredit prabayar" testid="profil-credit">
					<span className="flex items-center gap-3">
						<span data-testid="profil-credit-value" className="font-ui text-sm tabular-nums">
							{pending ? "Memuat…" : creditAmountLabel(account?.credits ?? 0)}
						</span>
						{pending ? (
							<span className="text-xs text-muted-foreground/70">Beli kredit</span>
						) : (
							<BuyCreditCta checkoutReady={account?.checkoutReady ?? false} onNavigate={onCloseSettings} />
						)}
					</span>
				</SettingsRow>
				{balance?.zero && (
					<p data-testid="profil-credit-zero" className="text-xs text-muted-foreground">
						{CREDIT_ZERO_COPY}
					</p>
				)}
				<SettingsRow label="Privasi & ketentuan" testid="profil-legal">
					<span className="flex items-center gap-3 text-xs">
						<Link href="/privasi" className="underline underline-offset-2 hover:text-foreground">Privasi</Link>
						<Link href="/ketentuan" className="underline underline-offset-2 hover:text-foreground">Ketentuan</Link>
					</span>
				</SettingsRow>
				<SettingsRow label="Sesi" hint="Keluar dari akun di perangkat ini" testid="profil-logout">
					<SignOutButton />
				</SettingsRow>
			</div>
			<DeleteAccountZone />
		</div>
	);
}

/** The destructive zone: its own bordered block after the ordinary rows.
 *  Two-step confirm — click "Hapus akun", then type HAPUS — before POST
 *  /api/account/delete; success leaves for /login (cookie is already dead). */
export function DeleteAccountZone() {
	const [confirming, setConfirming] = useState(false);
	const [phrase, setPhrase] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const ready = phrase.trim() === "HAPUS";
	async function submit() {
		if (!ready || busy) return;
		setBusy(true);
		setError(null);
		try {
			const res = await fetch("/api/account/delete", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ confirm: phrase.trim() }),
				cache: "no-store",
			});
			const body = (await res.json().catch(() => null)) as { error?: string } | null;
			if (!res.ok) {
				setError(body?.error ?? "Gagal menghapus akun. Coba lagi.");
				setBusy(false);
				return;
			}
			window.location.assign("/login");
		} catch {
			setError("Gagal menghapus akun. Periksa koneksi lalu coba lagi.");
			setBusy(false);
		}
	}
	return (
		<div data-testid="profil-danger-zone" className="mt-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
			<SettingsRow label="Hapus akun" hint="Hapus permanen akun dan seluruh data Anda" testid="profil-delete">
				{!confirming && (
					<Button
						type="button"
						variant="destructive"
						size="sm"
						data-testid="profil-delete-account"
						onClick={() => setConfirming(true)}
					>
						Hapus akun
					</Button>
				)}
			</SettingsRow>
			{confirming && (
				<div data-testid="profil-delete-confirm" className="mt-3 flex flex-col gap-2 border-t border-border/60 pt-3">
					<p className="font-prose text-xs text-foreground">
						Akun, sesi, dan seluruh data Anda akan dihapus permanen. Invoice pembayaran disimpan tanpa identitas untuk kewajiban pajak.
					</p>
					<label className="flex flex-col gap-1 text-xs text-muted-foreground">
						Ketik HAPUS untuk melanjutkan
						<input
							type="text"
							autoCapitalize="characters"
							autoComplete="off"
							spellCheck={false}
							aria-label="Ketik HAPUS untuk konfirmasi"
							data-testid="profil-delete-phrase"
							value={phrase}
							disabled={busy}
							onChange={(event) => setPhrase(event.target.value)}
							placeholder="HAPUS"
							className="h-7 w-40 rounded-sm border border-border bg-background px-2 font-ui text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
						/>
					</label>
					{error && (
						<p role="alert" data-testid="profil-delete-error" className="text-xs text-destructive">
							{error}
						</p>
					)}
					<div className="flex justify-end gap-2">
						<Button
							type="button"
							variant="outline"
							size="sm"
							data-testid="profil-delete-cancel"
							disabled={busy}
							onClick={() => {
								setConfirming(false);
								setPhrase("");
								setError(null);
							}}
						>
							Batal
						</Button>
						<Button
							type="button"
							variant="destructive"
							size="sm"
							data-testid="profil-delete-submit"
							disabled={busy || !ready}
							onClick={() => void submit()}
						>
							{busy ? "Menghapus…" : "Hapus akun permanen"}
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}
