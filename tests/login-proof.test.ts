import assert from "node:assert/strict";
import { statSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { isPublicPath } from "../src/server/room-auth.ts";

describe("login proof panel assets", () => {
	it("serves /proof/* publicly (stills + clips)", () => {
		for (const f of ["mandiri-question-1440.png", "openmastery-live-host.mp4", "openmastery-live-phone.mp4", "openmastery-live-host-poster.webp", "openmastery-live-phone-poster.webp", "scratch-proof-both.png", "id-e2e-host-plan-phone.png", "id-e2e-sari-q1-question-phone.png", "id-e2e-sari-q1-reveal-phone.png"]) {
			assert.equal(isPublicPath(`/proof/${f}`), true, f);
			assert.ok(statSync(new URL(`../public/proof/${f}`, import.meta.url)).size > 10_000, f);
		}
		assert.equal(isPublicPath("/proof"), false);
	});

	it("proof panel is one aria-hidden Mandiri still, caption outside it", () => {
		const page = readFileSync(new URL("../app/login/page.tsx", import.meta.url), "utf8");
		const hidden = page.match(/aria-hidden="true"/g) ?? [];
		assert.equal(hidden.length, 1);
		assert.ok(page.indexOf('t("login.proofCaption")') > page.indexOf('aria-hidden="true"'));
		assert.doesNotMatch(page, /<video/);
		assert.doesNotMatch(page, /motion-reduce:/);
		assert.match(page, /src="\/proof\/mandiri-question-1440\.png"/);
	});
});
