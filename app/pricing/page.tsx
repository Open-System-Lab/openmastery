import type { Metadata } from "next";
import { headers } from "next/headers";
import { LegalFooter } from "@/components/legal-footer";
import { BillingHeader, PricingList } from "@/components/pricing-list";
import { dokuConfig, dokuReady, hostIdFromCookieHeader, requestLangFromCookieHeader } from "@/src/server";
import { t } from "@/src/core";

export const metadata: Metadata = { title: "Paket — OpenMastery" };
export const dynamic = "force-dynamic";

/** /pricing alias of /harga (same server-rendered pricing list). */
export default async function PricingPage() {
	const cookie = (await headers()).get("cookie");
	const authed = !!cookie && !!hostIdFromCookieHeader(cookie);
	const lang = requestLangFromCookieHeader(cookie);
	return (
		<main className="mx-auto min-h-dvh w-full max-w-3xl bg-background px-5 py-10 text-foreground sm:px-6">
			<BillingHeader authed={authed} lang={lang} />
			<h1 className="mt-10 font-title text-3xl tracking-tight">{t(lang, "billing.title")}</h1>
			<p className="mt-2 max-w-2xl text-sm text-muted-foreground">
				{t(lang, "billing.lead")}
			</p>
			<div className="mt-6 max-w-2xl">
				<PricingList authed={authed} checkoutReady={dokuReady(dokuConfig())} lang={lang} />
			</div>
			<p className="mt-6 text-xs text-muted-foreground">
				<a href="/#cara-kerja" className="underline underline-offset-2">{t(lang, "billing.howItWorks")}</a> · <a href="/privasi" className="underline underline-offset-2">{t(lang, "billing.privacy")}</a> · <a href="/ketentuan" className="underline underline-offset-2">{t(lang, "billing.terms")}</a>
			</p>
			<LegalFooter />
		</main>
	);
}
