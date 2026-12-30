/**
 * UI-chrome copy for the EN/ID language switch. Interface strings ONLY —
 * agent prompts, streamed model answers, user content and /api error bodies
 * are deliberately not here. Default is Indonesian (`id`); `en` is natural
 * English, not a literal gloss. Proper nouns (OpenMastery, Dictation,
 * Anki Bridge, QRIS, Google, ChatGPT, Claude Code) stay as-is in both.
 */

export type Lang = "id" | "en";
export const DEFAULT_LANG: Lang = "id";
/** Cookie mirrors the choice so server-rendered pages (/login, /harga) agree. */
export const LANG_COOKIE = "om_lang";
/** Pre-login fallback before any host account (and per-device cache). */
export const LANG_STORAGE_KEY = "om_lang";

export function isLang(value: unknown): value is Lang {
	return value === "id" || value === "en";
}

/** Parse a raw cookie/localStorage value; null when absent or unknown. */
export function parseLang(value: unknown): Lang | null {
	return isLang(value) ? value : null;
}

/** Read the UI language from a raw Cookie header; defaults to Indonesian. */
export function langFromCookieHeader(cookie: string | null | undefined): Lang {
	if (!cookie) return DEFAULT_LANG;
	for (const part of cookie.split(";")) {
		const eq = part.indexOf("=");
		if (eq < 0) continue;
		if (part.slice(0, eq).trim() !== LANG_COOKIE) continue;
		const value = part.slice(eq + 1).trim();
		if (isLang(value)) return value;
	}
	return DEFAULT_LANG;
}

export const CHROME = {
	// ── sidebar / navigation ────────────────────────────────────────────────
	"nav.home": { id: "Beranda", en: "Home" },
	"nav.teaching": { id: "Mengajar", en: "Teaching" },
	"nav.practice": { id: "Latihan", en: "Practice" },
	"nav.sessions": { id: "Sesi", en: "Sessions" },
	"nav.searchSessions": { id: "Cari sesi", en: "Search sessions" },
	"nav.searchPlaceholder": { id: "Cari…", en: "Search…" },
	"nav.addFolder": { id: "Tambah folder", en: "Add folder" },
	"nav.all": { id: "Semua", en: "All" },
	"nav.dismiss": { id: "Tutup", en: "Dismiss" },
	"nav.loading": { id: "Memuat…", en: "Loading…" },
	"nav.admin": { id: "Admin", en: "Admin" },
	"nav.adminMetrics": { id: "Metrik admin", en: "Admin metrics" },
	"nav.settings": { id: "Pengaturan", en: "Settings" },
	"nav.openSidebar": { id: "Buka sidebar", en: "Open sidebar" },
	"nav.closeSidebar": { id: "Tutup sidebar", en: "Close sidebar" },
	"nav.practiceSession": { id: "Sesi latihan", en: "Practice session" },
	"nav.renameSession": { id: "Ganti nama sesi", en: "Rename session" },
	"nav.moveOutsideFolders": { id: "Pindah ke luar folder", en: "Move outside folders" },
	"nav.renameFolder": { id: "Ganti nama", en: "Rename" },
	"nav.newSubfolder": { id: "Subfolder baru", en: "New subfolder" },
	"nav.delete": { id: "Hapus", en: "Delete" },
	"nav.folderDeleteFailed": { id: "Gagal menghapus folder ({status}).", en: "Could not delete the folder ({status})." },
	"nav.folderDeleteNetwork": { id: "Gagal menghapus folder — kesalahan jaringan.", en: "Could not delete the folder — network error." },
	"nav.newTeachingSr": { id: "buat sesi mengajar baru", en: "create a new teaching session" },
	"nav.newPracticeSr": { id: "buat sesi latihan baru", en: "create a new practice session" },
	"nav.noSessionsMatch": { id: "Tidak ada sesi yang cocok.", en: "No sessions match." },
	"nav.noSessionsYet": { id: "Belum ada sesi.", en: "No sessions yet." },

	// ── login ───────────────────────────────────────────────────────────────
	"login.title": { id: "Masuk ke OpenMastery", en: "Sign in to OpenMastery" },
	"login.subtitle": { id: "Masuk dengan Google — mulai belajar mandiri, atau buka kelas live.", en: "Sign in with Google — start a solo session, or open a live class." },
	"login.googleLabel": { id: "Masuk dengan Google", en: "Sign in with Google" },
	"login.googleMicro": { id: "Akun yang dibuat dengan Google masuk lewat tombol ini — tanpa kata sandi.", en: "Google accounts sign in with this button — no password." },
	"login.errCancelled": { id: "Masuk dengan Google dibatalkan.", en: "Google sign-in was cancelled." },
	"login.errFailed": { id: "Masuk dengan Google gagal. Coba lagi.", en: "Google sign-in failed. Try again." },
	"login.pricing": { id: "Harga", en: "Pricing" },
	"login.proofCaption": { id: "Belajar mandiri di openmastery.app — pilih jawaban, geser seberapa yakin, tulis alasanmu.", en: "Studying on your own at openmastery.app — pick an answer, slide how sure you are, write your reason." },

	// ── billing / Paket ─────────────────────────────────────────────────────
	"billing.signIn": { id: "Masuk", en: "Sign in" },
	"billing.title": { id: "Paket", en: "Plans" },
	"billing.lead": {
		id: "Kredit prabayar untuk balasan AI dan Dictation. Kuota gratis mingguan tetap berlaku tanpa membeli paket.",
		en: "Prepaid credits for AI replies and Dictation. The free weekly quota still applies without buying a pack.",
	},
	"billing.howItWorks": { id: "Cara kerja", en: "How it works" },
	"billing.privacy": { id: "Privasi", en: "Privacy" },
	"billing.terms": { id: "Ketentuan", en: "Terms" },
	"billing.tablePrice": { id: "Harga", en: "Price" },
	"billing.tableCredits": { id: "Kredit AI", en: "AI credits" },
	"billing.checkoutPending": { id: "Checkout belum aktif", en: "Checkout not active yet" },
	"billing.checkoutFailed": { id: "Checkout gagal", en: "Checkout failed" },
	"billing.openingCheckout": { id: "Membuka halaman pembayaran…", en: "Opening payment page…" },
	"billing.cta": { id: "Isi kredit", en: "Buy credits" },
	"billing.signInToBuy": { id: "Masuk dengan Google untuk membeli paket kredit", en: "Sign in with Google to buy a credit pack" },
	"billing.selesaiTitle": { id: "Pembayaran QRIS", en: "QRIS payment" },
	"billing.selesaiAuth": { id: "Masuk dengan akun yang dipakai saat membayar untuk melihat status kredit.", en: "Sign in with the account you used to pay to see your credit status." },
	"billing.selesaiIdle": { id: "Memeriksa status pembayaran…", en: "Checking payment status…" },
	"billing.selesaiPaid": { id: "Pembayaran berhasil. Kredit AI {n} sudah masuk ke akun Anda.", en: "Payment received. {n} AI credits have been added to your account." },
	"billing.selesaiStart": { id: "Mulai sesi", en: "Start a session" },
	"billing.selesaiPending": { id: "Pembayaran sedang diproses. Halaman ini memeriksa otomatis; kredit masuk begitu pembayaran dikonfirmasi.", en: "Payment is being processed. This page checks automatically; credits arrive once payment is confirmed." },
	"billing.selesaiTimeout": { id: "Pembayaran belum terkonfirmasi. Cek riwayat pembayaran beberapa menit lagi.", en: "Payment not confirmed yet. Check your payment history again in a few minutes." },
	"billing.selesaiFailed": { id: "Pembayaran belum berhasil. Tidak ada kredit yang masuk.", en: "Payment did not go through. No credits were added." },
	"billing.selesaiRetry": { id: "Coba lagi", en: "Try again" },
	"billing.selesaiUnknown": { id: "Nomor pembayaran tidak ditemukan. Cek riwayat pembayaran di aplikasi, atau email me@fitrafep.com.", en: "Payment number not found. Check your payment history in the app, or email me@fitrafep.com." },

	// ── Settings → Profil ───────────────────────────────────────────────────
	"profil.loadFailed": { id: "Gagal memuat profil. Muat ulang untuk mencoba lagi.", en: "Couldn't load your profile. Reload to try again." },
	"profil.loading": { id: "Memuat…", en: "Loading…" },
	"profil.plan": { id: "Paket", en: "Plan" },
	"profil.planFree": { id: "Gratis", en: "Free" },
	"profil.planAdmin": { id: "Admin", en: "Admin" },
	"profil.freeQuota": { id: "Kuota gratis", en: "Free quota" },
	"profil.prepaidCredit": { id: "Kredit prabayar", en: "Prepaid credit" },
	"profil.prepaidNeverExpires": { id: "(tidak kedaluwarsa)", en: "(never expires)" },
	"profil.freeResetHint": { id: "(reset {reset})", en: "(resets {reset})" },
	"profil.buyCredit": { id: "Beli kredit", en: "Buy credits" },
	"profil.buyCreditSoon": { id: "Beli kredit · segera hadir", en: "Buy credits · coming soon" },
	"profil.legal": { id: "Privasi & ketentuan", en: "Privacy & terms" },
	"profil.privacy": { id: "Privasi", en: "Privacy" },
	"profil.terms": { id: "Ketentuan", en: "Terms" },
	"profil.session": { id: "Sesi", en: "Session" },
	"profil.signOutHint": { id: "Keluar dari akun di perangkat ini", en: "Sign out of your account on this device" },
	"profil.signOut": { id: "Keluar", en: "Sign out" },
	"profil.deleteAccount": { id: "Hapus akun", en: "Delete account" },
	"profil.deleteHint": { id: "Hapus permanen akun dan seluruh data Anda", en: "Permanently delete your account and all your data" },
	"profil.deleteConfirm": {
		id: "Akun, sesi, dan seluruh data Anda akan dihapus permanen. Invoice pembayaran disimpan tanpa identitas untuk kewajiban pajak.",
		en: "Your account, sessions, and all your data will be permanently deleted. Payment invoices are kept without identifying information for tax obligations.",
	},
	"profil.deleteType": { id: "Ketik {phrase} untuk melanjutkan", en: "Type {phrase} to continue" },
	"profil.deleteConfirmAria": { id: "Ketik {phrase} untuk konfirmasi", en: "Type {phrase} to confirm" },
	"profil.deleteCancel": { id: "Batal", en: "Cancel" },
	"profil.deleteSubmit": { id: "Hapus akun permanen", en: "Delete account permanently" },
	"profil.deleting": { id: "Menghapus…", en: "Deleting…" },
	"profil.deleteFailed": { id: "Gagal menghapus akun. Coba lagi.", en: "Couldn't delete the account. Try again." },
	"profil.deleteNetwork": { id: "Gagal menghapus akun. Periksa koneksi lalu coba lagi.", en: "Couldn't delete the account. Check your connection and try again." },
	"settings.language": { id: "Bahasa", en: "Language" },
	"settings.languageHint": { id: "Tampilan aplikasi saja; prompt agen tidak berubah.", en: "App interface only; the agent's prompt is unchanged." },
	"settings.title": { id: "Pengaturan", en: "Settings" },
	"settings.close": { id: "Tutup pengaturan", en: "Close settings" },
	"settings.loadFailed": { id: "Pengaturan gagal dimuat — muat ulang untuk mencoba.", en: "Settings could not be loaded — refresh to retry." },
	"settings.navAria": { id: "Bagian pengaturan", en: "Settings sections" },
	"settings.navProfil": { id: "Profil", en: "Profile" },
	"settings.navProviders": { id: "Provider", en: "Providers" },
	"settings.navAgent": { id: "Agent", en: "Agent" },
	"settings.navAppearance": { id: "Tampilan", en: "Appearance" },
	"settings.navGraph": { id: "Graf", en: "Graph" },
	"settings.navKeyboard": { id: "Papan ketik", en: "Keyboard" },
	"settings.navGeneral": { id: "Umum", en: "General" },
	"settings.navPlugin": { id: "Plugin", en: "Plugins" },
	"settings.navCorePlugins": { id: "Plugin inti", en: "Core plugins" },
	"settings.navCommunityPlugins": { id: "Plugin komunitas", en: "Community plugins" },
	"settings.storedOnDevice": { id: "Disimpan di perangkat ini", en: "Stored on this device" },

	// ── Settings → Plugin row ───────────────────────────────────────────────
	"plugins.sectionTitle": { id: "Plugin", en: "Plugins" },
	"plugins.loading": { id: "Memuat plugin…", en: "Loading plugins…" },
	"plugins.empty": { id: "Belum ada plugin.", en: "No plugins available." },
	"plugins.enable": { id: "Aktifkan {name}", en: "Enable {name}" },

	// ── stats bar / credit & quota ──────────────────────────────────────────
	"stats.sessionStats": { id: "Statistik sesi", en: "Session stats" },
	"stats.contextLastCall": { id: "Konteks (panggilan terakhir)", en: "Context (last call)" },
	"stats.claudeNote": { id: "Jendela dilaporkan oleh Claude Code; bisa lebih kecil karena kompaksi otomatis.", en: "Window reported by Claude Code; may be lower for auto-compaction." },
	"stats.creditThisSession": { id: "Kredit terpakai sesi ini", en: "Credits used this session" },
	"stats.prepaidCredit": { id: "Kredit prabayar", en: "Prepaid credit" },
	"stats.weeklyFree": { id: "Kuota gratis pekan ini", en: "Free quota this week" },
	"stats.sessionFree": { id: "Kuota gratis sesi ini", en: "Free quota this session" },
	"stats.leftReset": { id: "{left}/{limit} sisa · reset {reset}", en: "{left}/{limit} left · resets {reset}" },
	"stats.left": { id: "{left}/{limit} sisa", en: "{left}/{limit} left" },
	"stats.cacheHitRate": { id: "Tingkat cache hit", en: "Cache hit rate" },
	"stats.dictation": { id: "Dictation", en: "Dictation" },
	"stats.dictationRate": { id: "2 kredit/menit", en: "2 credits/min" },
	"stats.turns": { id: "Giliran", en: "Turns" },
	"stats.steps": { id: "{n} langkah", en: "{n} steps" },
	"stats.manageChatgpt": { id: "Kelola penggunaan ChatGPT", en: "Manage ChatGPT usage" },

	// ── question docks ──────────────────────────────────────────────────────
	"dock.collapse": { id: "Lipat ▴", en: "Collapse ▴" },
	"dock.expand": { id: "Buka ▾", en: "Expand ▾" },
	"dock.answer": { id: "Jawab", en: "Answer" },
	"dock.revealContinue": { id: "Tampilkan & lanjut", en: "Reveal & continue" },
	"dock.forceReveal": { id: "Tampilkan paksa", en: "Force reveal" },
	"dock.revealed": { id: "Ditampilkan", en: "Revealed" },
	"dock.working": { id: "Memproses…", en: "Working…" },
	"dock.skip": { id: "Lewati", en: "Skip" },
	"dock.resolved": { id: "Selesai ✓ — melanjutkan…", en: "Resolved ✓ — continuing…" },
	"dock.loadingQuestion": { id: "Memuat pertanyaan…", en: "Loading question…" },
	"dock.noQuestion": { id: "Belum ada pertanyaan. Pertanyaan baru akan muncul di sini.", en: "No pending question. New questions will appear here." },
	"dock.submitAnswer": { id: "Kirim jawaban", en: "Submit answer" },
	"dock.submitHint": { id: "↵ kirim · ⇧↵ baris baru", en: "↵ submits · ⇧↵ newline" },
	"dock.refreshFailed": { id: "penyegaran gagal", en: "refresh failed" },
	"dock.authEnded": { id: "Sesi login berakhir — masuk kembali untuk melanjutkan.", en: "Your session ended — sign in again to continue." },
	"dock.signInAgain": { id: "Masuk kembali", en: "Sign in again" },
	"dock.roomEnded": { id: "Sesi kelas berakhir.", en: "This class session has ended." },
	"dock.stale": { id: "Perlu pembaruan halaman — muat ulang.", en: "Page needs a refresh — reload." },
	"dock.reload": { id: "Muat ulang", en: "Reload" },
	"dock.loadFailed": { id: "Pertanyaan gagal dimuat (kode {status}).", en: "Couldn't load the question (code {status})." },
	"dock.loadFailedNetwork": { id: "Pertanyaan gagal dimuat (gangguan jaringan).", en: "Couldn't load the question (network error)." },
	"dock.revealFailed": { id: "Gagal menampilkan", en: "Could not reveal" },
	"dock.skipFailed": { id: "Gagal melewati", en: "Could not skip" },
	"dock.guestsAnsweredHint": {
		id: "Peserta sudah menjawab — Tampilkan & lanjut mengirim jawaban ruang ke sesi dan menampilkan penjelasan ke peserta.",
		en: "Guests answered — Reveal & continue sends the room answer to the session and shows the explanation to guests.",
	},
	"dock.noAnswersHint": {
		id: "Belum ada peserta menjawab — pertanyaan menunggu. Tampilkan paksa menampilkan penjelasan lalu lanjut sebagai dilewati; Lewati lanjut tanpa menampilkan.",
		en: "No guest answers yet — the question waits. Force reveal shows the explanation and advances as skipped; Skip advances without revealing.",
	},
	"dock.hostViewReadonly": { id: "tampilan host · hanya baca", en: "host view · read-only" },
	"dock.meanConfidence": { id: "rata-rata keyakinan {v}", en: "mean confidence {v}" },
	"dock.correct": { id: "✓ benar", en: "✓ correct" },
	"dock.explanationShown": { id: "Penjelasan · ditampilkan ke peserta", en: "Explanation · shown to guests" },
	"dock.aiReaction": { id: "Reaksi AI", en: "AI reaction" },
	"dock.checkUnderstanding": { id: "Cek pemahamanmu", en: "Check your understanding" },
	"dock.open": { id: "Buka", en: "Open" },
	"dock.kindCheck": { id: "Cek", en: "Check" },
	"dock.kindExplain": { id: "Jelaskan", en: "Explain" },
	"dock.kindQuestion": { id: "Pertanyaan", en: "Question" },
	"dock.kindPrediction": { id: "Prediksi", en: "Prediction" },
	"dock.kindProbe": { id: "Probe", en: "Probe" },
	"dock.kindRecall": { id: "Recall", en: "Recall" },
	"dock.selectAll": { id: "pilih semua yang cocok", en: "select all that apply" },
	"dock.otherPlaceholder": { id: "Tulis jawabanmu…", en: "Type your own answer…" },
	"dock.yourAnswer": { id: "Jawabanmu", en: "Your answer" },
	"dock.yourThinking": { id: "PEMIKIRANMU", en: "YOUR THINKING" },
	"dock.typeAnswer": { id: "Tulis jawaban…", en: "Type your answer…" },
	"dock.whyAnswer": { id: "Kenapa jawaban ini? Apa pun yang terlintas.", en: "Why this answer? Whatever comes to mind." },
	"dock.confidence": { id: "Keyakinan", en: "Confidence" },
	"dock.confidenceAria": { id: "Keyakinan — peluang jawaban yang dipilih benar", en: "Confidence — the probability your selected answer is correct" },
	"dock.dontKnow": { id: "Aku tidak tahu", en: "I don't know" },
	"dock.confidenceTitle": { id: "Peluang jawaban yang dipilih benar — 50% artinya fifty-fifty. Atur dengan ←/→.", en: "The probability your selected answer is correct — 50% is a coin flip. Adjust with ←/→." },
	"dock.percent": { id: "{v} persen", en: "{v} percent" },

	// ── chat chrome ─────────────────────────────────────────────────────────
	"chat.somethingWrong": { id: "Terjadi kesalahan: {message}", en: "Something went wrong: {message}" },
	"chat.retry": { id: "Coba lagi", en: "Retry" },
	"chat.evaluating": { id: "MENILAI…", en: "EVALUATING…" },
	"chat.thinking": { id: "BERPIKIR…", en: "THINKING…" },
	"chat.evaluatingAria": { id: "Menilai", en: "Evaluating" },
	"chat.thinkingAria": { id: "Berpikir", en: "Thinking" },
} as const satisfies Record<string, { id: string; en: string }>;

export type ChromeKey = keyof typeof CHROME;

/** Look up a chrome string; Indonesian stays the default everywhere. */
export function t(lang: Lang, key: ChromeKey): string {
	return CHROME[key][lang];
}

/** Look up a chrome string and fill `{name}` placeholders. */
export function tf(lang: Lang, key: ChromeKey, vars: Record<string, string | number>): string {
	let out: string = CHROME[key][lang];
	for (const [name, value] of Object.entries(vars)) out = out.replaceAll(`{${name}}`, String(value));
	return out;
}
