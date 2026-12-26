"use client";

import { LogOutIcon } from "lucide-react";

/**
 * Sign-out control (owner, 25 Dec): lives in Settings → Profil — the
 * toolbar placement collided with the graph gear button. POST
 * /api/auth/logout revokes the session server-side (hosts.session_version
 * bump) and expires the cookie; then hard-navigate to /login so no client
 * cache survives.
 */
export function SignOutButton() {
	return (
		<button
			type="button"
			data-testid="logout"
			aria-label="Keluar"
			title="Keluar"
			onClick={async () => {
				await fetch("/api/auth/logout", { method: "POST", cache: "no-store" }).catch(() => {});
				window.location.assign("/login");
			}}
			className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card/90 px-2.5 text-xs font-medium text-foreground shadow-sm transition-colors hover:bg-accent"
		>
			<LogOutIcon className="size-3.5" aria-hidden="true" />
			Keluar
		</button>
	);
}
