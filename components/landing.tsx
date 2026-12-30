import Link from "next/link";
import { LegalFooter } from "@/components/legal-footer";
import { PricingList } from "@/components/pricing-list";
import { FREE_PLAN_COPY } from "@/src/core";

const h2Class = "font-title text-2xl tracking-tight sm:text-3xl";
const ctaClass = "inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground";
const ghostClass = "inline-flex min-h-11 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground";

function SectionHead({ num, children }: { num: string; children: React.ReactNode }) {
	return (
		<h2 className={h2Class}>
			<span className="mr-2 text-muted-foreground" aria-hidden="true">{num}</span>
			{children}
		</h2>
	);
}

function Shot({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
	return <img src={src} alt={alt} loading="lazy" className={`rounded-lg border border-border ${className}`} />;
}

const FLOW = [
	["i", "Penyelidik", "Pertanyaan tentang pemahaman awal"],
	["ii", "Rencana", "Peta pelajaran yang bisa diedit"],
	["iii", "Diajarkan", "Satu langkah penalaran demi satu"],
	["iv", "Latihan", "Soal, alasan, penjelasan sesudah menjawab"],
] as const;

/** Public logged-out landing (/ is public in isPublicPath; app/page.tsx renders
 * it when no host cookie is present). Section order borrowed from
 * learnharness.ai (promise → idea → teaching → practice → graph → terms), in
 * OpenMastery's own Indonesian words and product stills. */
export function Landing({ checkoutReady = false }: { checkoutReady?: boolean }) {
	return (
		<div className="min-h-dvh w-full bg-background font-prose text-foreground">
			<header className="sticky top-0 z-20 border-b border-border bg-background/85 backdrop-blur">
				<div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-3 sm:px-6">
					<Link href="/" className="font-title text-lg lowercase tracking-tight">openmastery</Link>
					<nav className="flex items-center gap-4 text-base text-muted-foreground sm:gap-6">
						<a href="#cara-kerja" className="hover:text-foreground">Cara kerja</a>
						<a href="#harga" className="hover:text-foreground">Harga</a>
						<Link href="/login" className="rounded-md border border-border px-3 py-1.5 text-foreground">Masuk</Link>
					</nav>
				</div>
			</header>

			<main className="mx-auto w-full max-w-5xl px-5 pb-16 sm:px-6">
				<section className="grid grid-cols-1 items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-12">
					<div className="min-w-0">
						<p className="text-sm uppercase tracking-widest text-muted-foreground">Belajar mandiri · SMA/SMK dan mahasiswa</p>
						<h1 className="mt-3 font-title text-4xl leading-tight tracking-tight sm:text-5xl">
							Belajar sampai paham, bukan sekadar selesai.
						</h1>
						<p className="mt-4 max-w-xl text-lg leading-relaxed text-muted-foreground">
							Untuk anak SMA/SMK dan mahasiswa. Tulis topik atau unggah materi — slide, PDF, catatan — lalu agen bertanya apa yang sudah kamu pahami, mengajar selangkah demi langkah, dan memberi soal latihan yang mengikuti alasanmu.
						</p>
						<div className="mt-6 flex flex-wrap gap-3">
							<Link href="/login" className={ctaClass}>Masuk dengan Google</Link>
							<a href="#harga" className={ghostClass}>Lihat paket</a>
						</div>
						<p className="mt-3 text-xs text-muted-foreground">{FREE_PLAN_COPY}</p>
					</div>
					<div className="min-w-0 w-full">
						<div className="w-full overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
							<div className="flex h-7 items-center gap-1.5 border-b border-border px-3">
								<span className="size-2 rounded-full bg-muted-foreground/40" />
								<span className="size-2 rounded-full bg-muted-foreground/40" />
								<span className="size-2 rounded-full bg-muted-foreground/40" />
							</div>
							<img
								src="/proof/mandiri-question-1440.png"
								alt="Dock soal latihan mandiri: pilihan A–D, penggeser keyakinan 50%, kotak alasan, tombol Kirim jawaban."
								className="aspect-video w-full object-cover"
							/>
						</div>
						<p className="mt-3 text-sm text-muted-foreground">Belajar mandiri di openmastery.app — pilih jawaban, geser seberapa yakin, tulis alasanmu.</p>
					</div>
				</section>

				<section aria-label="Alur belajar" className="border-y border-border py-8">
					<ol className="grid grid-cols-1 gap-3 text-base sm:grid-cols-2 lg:grid-cols-4">
						{FLOW.map(([n, title, line]) => (
							<li key={n} className="min-w-0">
								<div className="h-full min-w-0 rounded-lg border border-border bg-card px-3 py-2">
									<p className="font-medium text-foreground"><span className="mr-1 font-title text-muted-foreground" aria-hidden="true">{n}.</span>{title}</p>
									<p className="mt-0.5 text-sm text-muted-foreground">{line}</p>
								</div>
							</li>
						))}
					</ol>
				</section>

				<div className="space-y-20 py-16 text-lg leading-relaxed">
					<section id="masalahnya" className="scroll-mt-16">
						<SectionHead num="I.">Masalahnya</SectionHead>
						<p className="mt-4 max-w-2xl text-muted-foreground">
							Belajar dari video, slide, dan catatan sering terasa jelas di layar, lalu hilang saat mengerjakan soal. Yang sulit bukan mencari materi — materinya sudah banyak — melainkan tahu bagian mana yang belum kamu pahami dan di langkah mana kamu macet.
						</p>
						<p className="mt-3 max-w-2xl text-muted-foreground">
							Agen memakai jawabanmu untuk memilih titik mulai, urutan bahan, dan tingkat soal — bukan menebak dari judul topik. Usaha belajarnya tetap milikmu; yang dihemat hanya waktu di bagian yang sudah kamu kuasai.
						</p>
					</section>

					<section id="cara-kerja" className="scroll-mt-16">
						<SectionHead num="II.">Cara belajar</SectionHead>
						<p className="mt-3 max-w-2xl text-muted-foreground">
							<strong className="font-medium text-foreground">Diajarkan</strong> — AI mengajar langkah demi langkah, mulai dari pertanyaan penyelidik. <strong className="font-medium text-foreground">Latihan</strong> — kerjakan soal, AI memberi umpan balik.
						</p>
						<div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
							<div className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5">
								<div className="min-w-0">
									<p className="font-medium text-foreground"><span className="mr-2 font-title text-muted-foreground" aria-hidden="true">i)</span>Penyelidik</p>
									<p className="mt-1 text-muted-foreground">
										Sebelum mengajar, agen bertanya soal topikmu: bagian mana yang sudah kamu kuasai, bagaimana kamu menjelaskannya, dan di langkah mana kamu berhenti.
									</p>
								</div>
								<div className="flex flex-1 items-center justify-center">
									<Shot src="/proof/id-e2e-sari-q1-question-phone.png" alt="Soal pilihan ganda dan penggeser keyakinan di HP peserta" className="w-full max-w-[220px]" />
								</div>
							</div>
							<div className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5">
								<div className="min-w-0">
									<p className="font-medium text-foreground"><span className="mr-2 font-title text-muted-foreground" aria-hidden="true">ii)</span>Rencana</p>
									<p className="mt-1 text-muted-foreground">
										Dari jawaban itu agen menyusun rencana pelajaran yang bisa dilihat dan diedit presenter sebelum ruang dimulai.
									</p>
								</div>
								<div className="flex flex-1 items-center justify-center">
									<Shot src="/proof/id-e2e-host-plan-phone.png" alt="Rencana pelajaran di layar presenter" className="w-full max-w-[220px]" />
								</div>
							</div>
							<div className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5 md:col-span-2">
								<div className="min-w-0">
									<p className="font-medium text-foreground"><span className="mr-2 font-title text-muted-foreground" aria-hidden="true">iii)</span>Diajarkan</p>
									<p className="mt-1 text-muted-foreground">
										AI mengajar satu langkah penalaran demi satu, diikuti pertanyaan singkat; blok Scratch dan rumus tampil langsung di chat.
									</p>
								</div>
								<div className="flex flex-1 items-center justify-center">
									<Shot src="/proof/scratch-proof-both.png" alt="Blok Scratch berbahasa Indonesia di chat" className="w-full max-w-xl" />
								</div>
							</div>
						</div>
					</section>

					<section id="latihan" className="scroll-mt-16">
						<SectionHead num="III.">Latihan</SectionHead>
						<div className="mt-4 min-w-0">
							<p className="max-w-2xl text-muted-foreground">
								AI memberi soal, kamu kerjakan dan tulis langkah pikiranmu; solusinya ditunjukkan saat soal selesai. Soal dan petunjuk menyesuaikan alasanmu. Pilih A–D, geser seberapa yakin (0–100), tulis alasanmu bila mau.
							</p>
							<p className="mt-3 max-w-2xl text-muted-foreground">
								Mulai dari topik yang kamu tulis, pilih bahan dari peta yang sudah kamu pelajari. 1 kredit = 1 balasan AI.
							</p>
							<Link href="/login" className={`mt-5 ${ctaClass}`}>Mulai gratis</Link>
						</div>
					</section>

					<section id="peta" className="scroll-mt-16">
						<SectionHead num="IV.">Peta pemahaman</SectionHead>
						<p className="mt-4 max-w-2xl text-muted-foreground">
							Setiap sesi meninggalkan catatan tentang apa yang sudah kamu pahami dan bagaimana kaitannya — satu peta yang menjadi halaman utama aplikasi. Sesi berikutnya melanjutkan dari peta itu: bahan yang sudah kamu pelajari bisa dipilih lagi, dan bagian yang masih lemah terlihat.
						</p>
						<div className="mt-6 hidden md:block">
							<Shot
								src="/proof/mandiri-graph-home-1440.png"
								alt={'Peta pemahaman: graf node bertaut dengan kelompok materi, composer "Mau belajar apa?" di bawah.'}
								className="w-full max-w-3xl"
							/>
						</div>
					</section>

					<section id="materi" className="scroll-mt-16">
						<SectionHead num="V.">Materi</SectionHead>
						<p className="mt-4 max-w-2xl text-muted-foreground">
							<strong className="font-medium text-foreground">Unggah materi</strong> — kirim PDF, dokumen Office/OpenDocument, teks/Markdown/CSV/JSON, gambar, atau berkas kode ke sesi (hingga 25 MB per berkas). Berkas disimpan di Cloudflare R2, dihapus otomatis 24 jam setelah diunggah, dan dirujuk agen sebagai bahan pelajaran.
						</p>
					</section>

					<section id="harga" className="scroll-mt-16">
						<SectionHead num="VI.">Harga</SectionHead>
						<p className="mt-3 max-w-2xl text-muted-foreground">
							Paket kredit prabayar, sekali bayar lewat QRIS. <Link href="/harga" className="underline underline-offset-2">Lihat halaman paket</Link>.
						</p>
						<div className="mt-5 max-w-2xl">
							<PricingList checkoutReady={checkoutReady} />
						</div>
					</section>

					<section id="privasi" className="scroll-mt-16">
						<SectionHead num="VII.">Privasi</SectionHead>
						<p className="mt-3 max-w-2xl text-muted-foreground">Peserta tanpa akun dan tanpa email; nama cukup panggilan.</p>
						<p className="mt-2 max-w-2xl text-muted-foreground">
							Data jawaban peserta dihapus otomatis 24 jam setelah aktivitas terakhir ruang. Pertanyaan dan penjelasan pelajaran tetap di riwayat presenter selama akun aktif. Berkas yang diunggah disimpan di Cloudflare R2 dan dihapus otomatis 24 jam setelah diunggah. Data peserta tidak dikirim ke Google.
						</p>
						<p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs">
							<Link href="/privasi" className="underline underline-offset-2">Privasi</Link>
							<Link href="/ketentuan" className="underline underline-offset-2">Ketentuan</Link>
							<a href="/source" className="underline underline-offset-2">Kode sumber</a>
						</p>
					</section>

					<section id="belajar-dengan" className="scroll-mt-16">
						<h2 className={h2Class}>Kalau kamu mengajar kelas</h2>
						<div className="mt-4 grid gap-4 sm:grid-cols-2">
							<div className="rounded-xl border border-border bg-card p-5">
								<p className="font-medium text-foreground">Mandiri</p>
								<p className="mt-1 text-muted-foreground">Kamu belajar sendiri.</p>
							</div>
							<div className="rounded-xl border border-border bg-card p-5">
								<p className="font-medium text-foreground">Presenter</p>
								<p className="mt-1 text-muted-foreground">Kamu memandu; peserta masuk lewat kode.</p>
							</div>
						</div>
						<p className="mt-6 max-w-2xl text-muted-foreground">Mengajar sekelas — pertanyaan ke HP peserta, jawaban di layar Anda. Tiga langkah. Satu kelas. Tanpa aplikasi untuk peserta.</p>
						<div className="mt-6 max-w-2xl">
							<div className="relative w-full pb-12">
								<div aria-hidden="true" className="w-full overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
									<video
										className="aspect-video w-full object-cover motion-reduce:hidden"
										src="/proof/openmastery-live-host.mp4"
										poster="/proof/openmastery-live-host-poster.webp"
										autoPlay
										muted
										loop
										playsInline
										preload="metadata"
									/>
									<img src="/proof/openmastery-live-host-poster.webp" alt="" className="hidden aspect-video w-full object-cover motion-reduce:block" />
								</div>
								<div aria-hidden="true" className="absolute bottom-0 left-0 w-32 overflow-hidden rounded-3xl border-4 border-card bg-card shadow-2xl ring-1 ring-border sm:w-36">
									<video
										className="aspect-[390/844] w-full object-cover motion-reduce:hidden"
										src="/proof/openmastery-live-phone.mp4"
										poster="/proof/openmastery-live-phone-poster.webp"
										autoPlay
										muted
										loop
										playsInline
										preload="metadata"
									/>
									<img src="/proof/openmastery-live-phone-poster.webp" alt="" className="hidden aspect-[390/844] w-full object-cover motion-reduce:block" />
								</div>
							</div>
							<p className="mt-3 text-sm text-muted-foreground">Ruang kelas live, direkam dari satu sesi — layar guru di depan, HP siswa di tangan.</p>
						</div>
						<ol className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
							<li className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5 md:col-span-2">
								<div className="min-w-0">
									<h3 className="font-medium text-foreground">1. Presenter tempel brief.</h3>
									<p className="mt-1 text-muted-foreground">
										Proyek Scratch maupun topik lain. AI membacanya, mengajukan pertanyaan penyelidik ke kelas, lalu menyusun rencana pelajaran yang bisa Anda lihat.
									</p>
								</div>
								<div className="flex min-w-0 flex-col items-center justify-center gap-4 sm:flex-row sm:items-center">
									<div className="min-w-0 flex-1">
										<Shot src="/proof/scratch-proof-both.png" alt="Blok Scratch berbahasa Indonesia di chat" className="w-full max-w-xl" />
									</div>
									<div className="flex shrink-0 justify-center">
										<Shot src="/proof/id-e2e-host-plan-phone.png" alt="Rencana pelajaran di layar presenter" className="w-full max-w-[200px]" />
									</div>
								</div>
							</li>
							<li className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5">
								<div className="min-w-0">
									<h3 className="font-medium text-foreground">2. Peserta menjawab di HP.</h3>
									<p className="mt-1 text-muted-foreground">
										Kode 6 karakter. Tanpa akun dan tanpa email — nama panggilan cukup. Pilih A–D, geser seberapa yakin (0–100), tulis alasannya bila mau.
									</p>
								</div>
								<div className="flex flex-1 items-center justify-center">
									<Shot src="/proof/id-e2e-sari-q1-question-phone.png" alt="Soal pilihan ganda dan penggeser keyakinan di HP peserta" className="w-full max-w-[220px]" />
								</div>
							</li>
							<li className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-5">
								<div className="min-w-0">
									<h3 className="font-medium text-foreground">3. Presenter melihat kelasnya.</h3>
									<p className="mt-1 text-muted-foreground">
										Sebaran jawaban, nama yang memilih tiap opsi, dan rata-rata keyakinan muncul di layar saat jawaban masuk. Setelah reveal, AI menjelaskan jawaban yang dipilih kelas — blok Scratch ikut tampil di chat.
									</p>
								</div>
								<div className="flex flex-1 items-center justify-center">
									<Shot src="/proof/id-e2e-sari-q1-reveal-phone.png" alt="Jawaban dan penjelasan yang dipilih kelas di HP peserta" className="w-full max-w-[220px]" />
								</div>
							</li>
						</ol>
					</section>

					<section className="flex flex-col items-start gap-4 border-t border-border pt-10 sm:flex-row sm:items-center sm:justify-between">
						<h2 className={h2Class}>Belajar sampai paham.</h2>
						<Link href="/login" className={ctaClass}>Masuk dengan Google</Link>
					</section>
				</div>
			</main>

			<div className="pb-10">
				<LegalFooter />
			</div>
		</div>
	);
}
