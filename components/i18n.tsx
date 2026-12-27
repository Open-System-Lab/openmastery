"use client";

/**
 * UI chrome language for the EN/ID switch (Settings → Profil → Bahasa).
 * Default is Indonesian. The choice lives in the signed-in host's settings
 * general blob (server, per account); localStorage + cookie mirror it so
 * pre-login pages and SSR agree. Only components reading `useChrome()` follow
 * the switch — agent prompts, model answers and /api error bodies do not.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_LANG, LANG_COOKIE, LANG_STORAGE_KEY, parseLang, t, tf, type ChromeKey, type Lang } from "@/src/core";

interface LangContextValue {
	lang: Lang;
	setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangContextValue>({ lang: DEFAULT_LANG, setLang: () => {} });

export function useLang(): Lang {
	return useContext(LangContext).lang;
}

/** Chrome copy helper: `const { t, tf } = useChrome(); t("nav.settings")`. */
export function useChrome(): { lang: Lang; setLang: (lang: Lang) => void; t: (key: ChromeKey) => string; tf: (key: ChromeKey, vars: Record<string, string | number>) => string } {
	const { lang, setLang } = useContext(LangContext);
	const tr = useCallback((key: ChromeKey) => t(lang, key), [lang]);
	const trf = useCallback((key: ChromeKey, vars: Record<string, string | number>) => tf(lang, key, vars), [lang]);
	return useMemo(() => ({ lang, setLang, t: tr, tf: trf }), [lang, setLang, tr, trf]);
}

function applyBrowserLang(lang: Lang): void {
	document.documentElement.lang = lang;
	try {
		window.localStorage.setItem(LANG_STORAGE_KEY, lang);
	} catch {
		/* storage may be blocked; the server setting still persists */
	}
	const secure = window.location.protocol === "https:" ? "; Secure" : "";
	document.cookie = `${LANG_COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

/** Merge the language into the host's existing general settings section. */
async function persistServerLang(lang: Lang): Promise<void> {
	try {
		const res = await fetch("/api/settings", { cache: "no-store" });
		if (!res.ok) return;
		const body = (await res.json()) as { settings?: { general?: { autoUpdate?: unknown } } | null };
		const general = body.settings?.general ?? {};
		const next: Record<string, unknown> = { language: lang };
		if (typeof general.autoUpdate === "boolean") next.autoUpdate = general.autoUpdate;
		await fetch("/api/settings/general", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(next),
		});
	} catch {
		/* pre-login or offline: localStorage/cookie remain the fallback */
	}
}

export function LangProvider({ initialLang = DEFAULT_LANG, children }: { initialLang?: Lang; children: ReactNode }) {
	const [lang, setLangState] = useState<Lang>(initialLang);
	useEffect(() => {
		const local = parseLang(window.localStorage.getItem(LANG_STORAGE_KEY));
		if (local && local !== initialLang) setLangState(local);
		document.documentElement.lang = local ?? initialLang;
	}, [initialLang]);
	useEffect(() => {
		let alive = true;
		fetch("/api/settings", { cache: "no-store" })
			.then((res) => (res.ok ? res.json() : null))
			.then((body: { settings?: { general?: { language?: unknown } } | null } | null) => {
				const server = parseLang(body?.settings?.general?.language);
				if (!alive || !server) return;
				setLangState(server);
				applyBrowserLang(server);
			})
			.catch(() => {});
		return () => { alive = false; };
	}, []);
	const setLang = useCallback((next: Lang) => {
		setLangState(next);
		applyBrowserLang(next);
		void persistServerLang(next);
	}, []);
	const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
	return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
