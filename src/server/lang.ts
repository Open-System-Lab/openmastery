/**
 * Server-side UI language resolution for SSR pages (/login, /harga, /pricing)
 * and the root <html lang>. A signed-in host's per-account choice (settings
 * general blob, host overlay) wins; otherwise the `om_lang` cookie mirrors the
 * pre-login localStorage fallback; default Indonesian.
 */
import { isLang, langFromCookieHeader, type Lang } from "../core/i18n.ts";
import { hostIdFromCookieHeader } from "./host-access.ts";
import { readHostSettings } from "./host-settings.ts";

export function requestLangFromCookieHeader(cookie: string | null | undefined): Lang {
	const hostId = hostIdFromCookieHeader(cookie ?? null);
	if (hostId) {
		const general = readHostSettings(hostId).general as { language?: unknown } | undefined;
		if (isLang(general?.language)) return general.language;
	}
	return langFromCookieHeader(cookie);
}
