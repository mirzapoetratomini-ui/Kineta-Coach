import { useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Dumbbell,
  Play,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { PublicPortalData } from '../lib/api';
import { MembershipPlanId, PortalArticle, PortalProgram, VideoRecommendation } from '../types/gym';
import { parseSafeVideoUrl } from '../lib/videoUtils';
import { ResilientImage } from './ResilientImage';

const PROGRAM_IMAGES: Record<string, string> = {
  'prog-hypertrophy': '/src/assets/images/program_hypertrophy_1796693136747.jpg',
  'prog-fatloss': '/src/assets/images/program_fatloss_1796693135534.jpg',
  'prog-nutrition': '/src/assets/images/program_nutrition_1796693134948.jpg',
};

const COACH_PORTRAIT = '/src/assets/images/coach_hero_portrait_1796693135260.jpg';

interface PublicPortalProps {
  portal: PublicPortalData;
  onStartRegistration: (planId?: MembershipPlanId) => void;
  onGoToLogin: () => void;
}

export function PublicPortal({ portal, onStartRegistration, onGoToLogin }: PublicPortalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [activeProgram, setActiveProgram] = useState<PortalProgram | null>(null);
  const [activeArticle, setActiveArticle] = useState<PortalArticle | null>(null);
  const [activePreviewVideo, setActivePreviewVideo] = useState<VideoRecommendation | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Joomla-style Interactive BMI & TDEE Calculator state
  const [calcWeight, setCalcWeight] = useState('72');
  const [calcHeight, setCalcHeight] = useState('172');
  const [calcAge, setCalcAge] = useState('28');
  const [calcActivityFactor, setCalcActivityFactor] = useState('1.45');

  const isModEnabled = (id: string) =>
    portal.joomlaModules?.find((m) => m.id === id)?.enabled ?? true;

  const wNum = Math.max(35, Number(calcWeight) || 70);
  const hNum = Math.max(120, Number(calcHeight) || 170);
  const aNum = Math.max(15, Number(calcAge) || 28);
  const actNum = Number(calcActivityFactor) || 1.45;
  const bmiVal = Math.round((wNum / ((hNum / 100) ** 2)) * 10) / 10;
  const bmrVal = Math.round(10 * wNum + 6.25 * hNum - 5 * aNum - 40);
  const tdeeVal = Math.round(bmrVal * actNum);

  const categories = ['Semua', 'Hipertrofi', 'Fat Loss', 'Nutrisi', 'Mobilitas'];
  const filteredPrograms =
    selectedCategory === 'Semua'
      ? portal.programs
      : portal.programs.filter((p) => p.category === selectedCategory);

  return (
    <div className="space-y-12 md:space-y-20 pb-24 md:pb-16">
      {/* HERO SECTION */}
      <section id="beranda" className="pt-4 md:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 bg-slate-950 text-white rounded-3xl p-6 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-orange-400 font-medium tracking-wide">
                Spesialis Latihan Beban, Hipertrofi &amp; Strength Coaching · {portal.coach.location}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12] [text-wrap:balance]">
                Program Latihan Beban Terukur Bersama Pelatih Kekuatan di Genggaman Anda.
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                {portal.coach.bio}
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onStartRegistration('elite')}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Daftar Gratis Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGoToLogin}
                className="min-h-[48px] px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm flex items-center justify-center transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sudah Member? Masuk
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-3xl overflow-hidden bg-slate-900 min-h-[340px] lg:min-h-[440px]">
            <ResilientImage
              src={COACH_PORTRAIT}
              alt={portal.coach.name}
              titleFallback={portal.coach.name}
              className="w-full h-full lg:h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <p className="text-xs text-orange-300 font-medium">{portal.coach.title}</p>
              <p className="font-display text-xl font-bold mt-0.5">{portal.coach.name}</p>
              <p className="text-xs text-slate-300 mt-1">
                Sertifikasi CSCS · Analisis Postur, Teknik & Nutrisi Harian
              </p>
            </div>
          </div>
        </div>

        {/* ADJACENT PROOF & KPI STRIP */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mt-4 sm:mt-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {portal.coach.activeClients}+
            </p>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">Klien aktif terprogram</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {portal.coach.completionRate}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">Konsistensi 12 minggu</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              {portal.coach.experienceYears} Tahun
            </p>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">Pengalaman kepelatihan</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
              &lt; 30 dtk
            </p>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">Aktivasi akses via email</p>
          </div>
        </div>
      </section>

      {/* MODULAR PROGRAM CATALOG */}
      <section id="program" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-orange-600">Kurikulum Latihan Modular</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
              Pilih Jalur Transformasi Sesuai Target Anda
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredPrograms.map((prog) => {
            const imgSrc = PROGRAM_IMAGES[prog.id];
            return (
              <article
                key={prog.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-transform active:scale-[0.99]"
              >
                <div>
                  <div className="aspect-[4/3] bg-slate-900 overflow-hidden">
                    {imgSrc ? (
                      <ResilientImage
                        src={imgSrc}
                        alt={prog.title}
                        titleFallback={prog.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950 p-5 flex flex-col justify-between text-white">
                        <Dumbbell className="w-7 h-7 text-orange-400" />
                        <div>
                          <p className="text-xs text-orange-300 font-medium">Modul Mobilitas</p>
                          <p className="font-display font-bold text-lg leading-snug mt-1">
                            {prog.title}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>{prog.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{prog.durationWeeks} Minggu</span>
                      <span aria-hidden="true">·</span>
                      <span>{prog.level}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                      {prog.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{prog.subtitle}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveProgram(prog)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Lihat Detail Modul</span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* VIRTUAL TRAINER CAPABILITY HIGHLIGHT */}
      <section className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <p className="text-xs font-medium text-orange-600">Teknologi Pendampingan Member</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
              Apa yang Anda Dapatkan Setelah Login Member?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Setelah mendaftar gratis dalam 30 detik, kode akses unik dikirimkan ke email Anda.
              Masuk ke ruang member untuk menggunakan perangkat pendampingan layaknya dilatih
              secara langsung.
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <p className="font-display font-bold text-sm text-slate-900">
                01. Analisis Foto Postur & Teknik
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Unggah foto postur berdiri atau posisi squat/push-up untuk evaluasi sudut sendi dan
                latihan korektif instan.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <p className="font-display font-bold text-sm text-slate-900">
                02. Estimasi Kalori Foto Makanan
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Foto piring makan siang Anda dan dapatkan rincian kalori, protein, karbohidrat,
                serta saran penyesuaian porsi.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <p className="font-display font-bold text-sm text-slate-900">
                03. Jadwal & Rest Timer Aktif
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Checklist latihan mingguan lengkap dengan RPE, cue gerakan, dan timer istirahat antar
                set siap pakai di gym.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <p className="font-display font-bold text-sm text-slate-900">
                04. Konsultasi Virtual Coach 24/7
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Tanya jawab langsung seputar penggantian gerakan, nyeri otot, atau penyesuaian
                beban berbasis data progres Anda.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* JOOMLA MODULES: INTERACTIVE TDEE/BMI CALCULATOR & FEATURED COACH VIDEO HUB */}
      {(isModEnabled('mod_kineta_tdee') || isModEnabled('mod_kineta_video_hub')) && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {isModEnabled('mod_kineta_tdee') && (
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Calculator className="w-5 h-5 text-orange-600" />
                <div>
                  <p className="text-xs font-medium text-orange-600">Modul Kalkulator Joomla</p>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Cek BMI & Kebutuhan Kalori Harian
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Berat (kg)
                  </label>
                  <input
                    type="number"
                    min={35}
                    max={250}
                    value={calcWeight}
                    onChange={(e) => setCalcWeight(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tinggi (cm)
                  </label>
                  <input
                    type="number"
                    min={120}
                    max={230}
                    value={calcHeight}
                    onChange={(e) => setCalcHeight(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Usia (thn)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={85}
                    value={calcAge}
                    onChange={(e) => setCalcAge(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tingkat Aktivitas Mingguan
                </label>
                <select
                  value={calcActivityFactor}
                  onChange={(e) => setCalcActivityFactor(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="1.25">Ringan (Kerja meja · 1-2x olahraga)</option>
                  <option value="1.45">Sedang (3-4x latihan / minggu)</option>
                  <option value="1.65">Aktif (5-6x latihan intens / minggu)</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] text-slate-500">BMI</p>
                  <p className="font-display font-bold text-lg text-slate-900 tabular-nums">
                    {bmiVal}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  <p className="text-[11px] text-slate-500">TDEE</p>
                  <p className="font-display font-bold text-lg text-slate-900 tabular-nums">
                    {tdeeVal} kkal
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-950 text-white">
                  <p className="text-[11px] text-orange-300">Fat Loss</p>
                  <p className="font-display font-bold text-lg tabular-nums">
                    {Math.max(1400, tdeeVal - 400)} kkal
                  </p>
                </div>
              </div>
            </div>
          )}

          {isModEnabled('mod_kineta_video_hub') && (
            <div
              className={`${
                isModEnabled('mod_kineta_tdee') ? 'lg:col-span-7' : 'lg:col-span-12'
              } bg-white border border-slate-200 rounded-3xl p-6 space-y-4`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Video className="w-5 h-5 text-orange-600" />
                  <div>
                    <p className="text-xs font-medium text-orange-600">
                      Kurasi Video Latihan Admin
                    </p>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Rekomendasi Video Teknik & Mobilitas
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Akses Penuh Member
                </button>
              </div>

              <div className="divide-y divide-slate-100">
                {(portal.videoRecommendations || []).slice(0, 3).map((vid) => (
                  <div
                    key={vid.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500 tabular-nums">
                        {vid.category} · Target {vid.targetBodyPart} · {vid.durationMinutes} mnt ·{' '}
                        {vid.estimatedCalories} kkal
                      </p>
                      <p className="font-display font-bold text-sm text-slate-900 truncate">
                        {vid.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePreviewVideo(vid)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-orange-600" />
                      <span>Tonton</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TESTIMONIALS */}
      <section className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-orange-600">Rekam Jejak Klien</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Hasil Nyata dengan Struktur Konsisten
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {portal.testimonials.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="text-xs text-slate-500 flex items-center gap-2 tabular-nums">
                  <span>{item.beforeStat}</span>
                  <span aria-hidden="true">→</span>
                  <span className="font-semibold text-slate-900">{item.afterStat}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.duration}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
              </div>
              <div className="pt-3 border-t border-slate-100">
                <p className="font-display font-bold text-sm text-slate-900">{item.name}</p>
                <p className="text-xs text-slate-500">{item.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MEMBERSHIP PLAN (SINGLE FEATURED SERVICE: ELITE TRANSFORMATION) */}
      <section id="paket" className="space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-orange-600">Layanan Eksklusif Keanggotaan</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
            Program Pendampingan Utama & Akses Member Instan
          </h2>
        </div>

        <div className="space-y-5">
          {portal.plans.map((plan) => (
            <div
              key={plan.id}
              className="rounded-3xl bg-slate-950 text-white border border-slate-900 overflow-hidden grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-orange-400">
                    Layanan Virtual Personal Trainer Penuh
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold">{plan.name}</h3>
                  <p className="text-sm sm:text-base text-slate-300">{plan.tagline}</p>
                </div>

                <ul className="space-y-3 pt-4 border-t border-white/10">
                  {plan.features.map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm sm:text-base">
                      <Check className="w-4 h-4 mt-1 shrink-0 text-orange-400" />
                      <span className="text-slate-100">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 bg-slate-900/90 p-6 sm:p-8 lg:p-10 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-white/10 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-emerald-400">
                    {plan.priceIdr === 0
                      ? '100% Gratis Selamanya · Tanpa Biaya Langganan'
                      : `Mulai Rp ${plan.priceIdr.toLocaleString('id-ID')}/bulan`}
                  </p>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-white">
                      {plan.priceIdr === 0 ? 'GRATIS' : `Rp ${plan.priceIdr.toLocaleString('id-ID')}`}
                    </span>
                    <span className="text-xs text-slate-300">
                      {plan.priceIdr === 0 ? `Rp 0 · ${plan.billingCycle}` : plan.billingCycle}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Termasuk akses penuh dashboard member, program latihan beban, rest timer,
                    kalkulator 1RM, upload foto bagian tubuh tertentu &amp; lainnya, konsultasi Coach
                    1-on-1, dan analisis foto AI.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onStartRegistration(plan.id)}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <span>
                    {plan.priceIdr === 0 ? `Daftar Gratis · ${plan.name}` : `Daftar ${plan.name}`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* JOOMLA-STYLE KNOWLEDGE ARTICLES & FAQ */}
      <section id="artikel" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-orange-600">Artikel & Edukasi Coach</p>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Panduan Latihan & Nutrisi
            </h2>
          </div>

          <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-2xl">
            {portal.articles.map((article) => (
              <button
                key={article.id}
                type="button"
                onClick={() => setActiveArticle(article)}
                className="w-full text-left p-5 hover:bg-slate-50 transition-colors flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{article.moduleTag}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.readTime}</span>
                    <span aria-hidden="true">·</span>
                    <span>{article.publishedAt}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    {article.title}
                  </h3>
                  <p className="text-sm text-slate-600 line-clamp-2">{article.excerpt}</p>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 mt-1" />
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-orange-600">Informasi Akses</p>
            <h2 className="font-display text-2xl font-bold text-slate-900">Pertanyaan Umum</h2>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200">
            {portal.faqs.map((faq, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={idx} className="p-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left font-display font-semibold text-sm text-slate-900 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="bg-slate-100 rounded-2xl p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-slate-700 space-y-1">
              <p className="font-semibold text-slate-900">Aktivasi Gratis Otomatis via Email</p>
              <p>
                Setelah pendaftaran gratis selesai, kode akses member langsung terkirim dan siap
                digunakan pada menu Login Member.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM SHEET / MODAL: PROGRAM DETAIL */}
      {activeProgram && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setActiveProgram(null)}
        >
          <div
            className="w-full md:max-w-lg bg-white rounded-t-3xl md:rounded-3xl p-6 space-y-5 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto md:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {activeProgram.category} · {activeProgram.durationWeeks} Minggu ·{' '}
                  {activeProgram.sessionsPerWeek} Sesi/Minggu
                </p>
                <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                  {activeProgram.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveProgram(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Tutup detail program"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{activeProgram.subtitle}</p>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-slate-900">Fokus Utama Modul:</p>
              <ul className="space-y-2">
                {activeProgram.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                const planId = activeProgram.recommendedPlanId;
                setActiveProgram(null);
                onStartRegistration(planId);
              }}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Daftar & Ambil Program Ini</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM SHEET / MODAL: ARTICLE READER */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="w-full md:max-w-xl bg-white rounded-t-3xl md:rounded-3xl p-6 sm:p-7 space-y-4 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto md:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{activeArticle.moduleTag}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {activeArticle.readTime}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {activeArticle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Tutup artikel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700 leading-relaxed pt-2 border-t border-slate-100">
              {activeArticle.body.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIDEO PREVIEW */}
      {activePreviewVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setActivePreviewVideo(null)}
        >
          <div
            className="w-full md:max-w-2xl bg-white rounded-t-3xl md:rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto md:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-orange-600 font-medium">
                  {activePreviewVideo.category} · Target {activePreviewVideo.targetBodyPart} ·{' '}
                  {activePreviewVideo.durationMinutes} mnt
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  {activePreviewVideo.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePreviewVideo(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const parsed = parseSafeVideoUrl(activePreviewVideo.videoUrl);
              if (!parsed || !parsed.embedUrl) {
                return (
                  <div className="p-6 rounded-2xl bg-slate-100 text-center space-y-2">
                    <p className="text-sm text-slate-700">Video dibuka melalui tautan eksternal terverifikasi.</p>
                  </div>
                );
              }
              if (parsed.kind === 'direct') {
                return (
                  <video
                    src={parsed.embedUrl}
                    controls
                    className="w-full aspect-video rounded-2xl bg-slate-950"
                  />
                );
              }
              return (
                <iframe
                  src={parsed.embedUrl}
                  title={activePreviewVideo.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full aspect-video rounded-2xl border border-slate-200 bg-slate-950"
                />
              );
            })()}

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
              <span className="font-semibold text-slate-900">Cue Coach: </span>
              {activePreviewVideo.coachCue}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
