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
import { SettingsRow } from "./controls.tsx";

interface AccountInfo {
	email: string;
	displayName: string;
	role: string;
	credits: number;
	checkoutReady: boolean;
}

/** The buy-credit CTA: a real link once QRIS checkout is configured, a quiet
 *  "segera hadir" note until then (checkout is gated by DOKU readiness). */
export function BuyCreditCta({ checkoutReady }: { checkoutReady: boolean }) {
	return checkoutReady ? (
		<Link href="/harga" data-testid="profil-buy" className="text-xs underline underline-offset-2 text-muted-foreground hover:text-foreground">
			Beli kredit
		</Link>
	) : (
		<span data-testid="profil-buy-soon" aria-disabled="true" className="text-xs text-muted-foreground/70">
			Beli kredit · segera hadir
		</span>
	);
}

export function ProfilSection() {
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
				<SettingsRow label="Sisa kredit" testid="profil-credit">
					<span className="flex items-center gap-3">
						<span data-testid="profil-credit-value" className="font-ui text-sm tabular-nums">
							{pending ? "Memuat…" : `${account?.credits ?? 0} kredit`}
						</span>
						{pending ? (
							<span className="text-xs text-muted-foreground/70">Beli kredit</span>
						) : (
							<BuyCreditCta checkoutReady={account?.checkoutReady ?? false} />
						)}
					</span>
				</SettingsRow>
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
		</div>
	);
}
