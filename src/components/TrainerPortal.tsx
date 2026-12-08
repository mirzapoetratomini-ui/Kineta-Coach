import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Dumbbell,
  ExternalLink,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Shield,
  UserCheck,
  Video,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  BodyInterventionArea,
  ExperienceLevel,
  TrainerOverviewData,
  VideoCategory,
} from '../types/gym';
import { AdminMemberCoaching } from './AdminMemberCoaching';

interface TrainerPortalProps {
  trainerToken: string | null;
  onTrainerAuthenticated: (token: string, initialOverview: TrainerOverviewData) => void;
  onTrainerLogout: () => void;
  onBackHome: () => void;
  onGoToAdmin: () => void;
  onPortalContentUpdated: () => void;
}

type TrainerTab = 'training' | 'videos';

export function TrainerPortal({
  trainerToken,
  onTrainerAuthenticated,
  onTrainerLogout,
  onBackHome,
  onGoToAdmin,
  onPortalContentUpdated,
}: TrainerPortalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<TrainerOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [activeTab, setActiveTab] = useState<TrainerTab>('training');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add Training Video state
  const [vidTitle, setVidTitle] = useState('');
  const [vidCategory, setVidCategory] = useState<VideoCategory>('Hipertrofi');
  const [vidTargetBody, setVidTargetBody] = useState<BodyInterventionArea | 'Seluruh Tubuh'>(
    'Seluruh Tubuh',
  );
  const [vidLevel, setVidLevel] = useState<ExperienceLevel>('Pemula');
  const [vidDuration, setVidDuration] = useState('14');
  const [vidCalories, setVidCalories] = useState('110');
  const [vidUrl, setVidUrl] = useState('');
  const [vidCue, setVidCue] = useState('');
  const [vidFeatured, setVidFeatured] = useState(true);
  const [addingVideo, setAddingVideo] = useState(false);

  useEffect(() => {
    if (!trainerToken) return;
    let active = true;
    setLoadingOverview(true);
    api
      .getTrainerOverview(trainerToken)
      .then((data) => {
        if (!active) return;
        setOverview(data);
        setLoadingOverview(false);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err?.message || 'Gagal memuat workspace pelatih.');
        setLoadingOverview(false);
      });
    return () => {
      active = false;
    };
  }, [trainerToken]);

  function showNotice(msg: string) {
    setErrorMsg(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleTrainerLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await api.loginTrainer(email, password);
      setPassword('');
      setOverview(res.overview);
      onTrainerAuthenticated(res.token, res.overview);
    } catch (err: any) {
      setAuthError(err?.message || 'Email atau password pelatih tidak valid.');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleDemoTrainerLogin() {
    setAuthError(null);
    setDemoLoading(true);
    try {
      const res = await api.demoLoginTrainer();
      setOverview(res.overview);
      onTrainerAuthenticated(res.token, res.overview);
    } catch (err: any) {
      setAuthError(err?.message || 'Gagal membuka akun pelatih demo.');
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleAddVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!trainerToken) return;
    setErrorMsg(null);
    setAddingVideo(true);
    try {
      const res = await api.addTrainerVideo(trainerToken, {
        title: vidTitle,
        category: vidCategory,
        targetBodyPart: vidTargetBody,
        level: vidLevel,
        durationMinutes: Number(vidDuration),
        estimatedCalories: Number(vidCalories),
        videoUrl: vidUrl,
        coachCue: vidCue,
        featured: vidFeatured,
      });
      setOverview(res.overview);
      setVidTitle('');
      setVidUrl('');
      setVidCue('');
      onPortalContentUpdated();
      showNotice(`Video training "${res.video.title}" dipublikasikan ke pustaka latihan.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menambahkan video training.');
    } finally {
      setAddingVideo(false);
    }
  }

  // ==================== TRAINER LOGIN SCREEN ====================
  if (!trainerToken) {
    return (
      <div className="max-w-md mx-auto pt-4 pb-24 md:pb-16">
        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[44px] px-3 py-2 mb-4 rounded-xl hover:bg-slate-200/60 text-slate-700 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Portal</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-orange-600 text-white flex items-center justify-center shrink-0">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-orange-600">Akun Pelatih · Khusus Training</p>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Login Portal Pelatih
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            Masuk dengan akun pelatih yang dibuat Admin untuk memberikan program latihan beban,
            evaluasi foto intervensi member, dan pendampingan 1-on-1.
          </p>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {authError}
            </div>
          )}

          <form onSubmit={handleTrainerLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Email Pelatih</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pelatih@kinetacoach.id"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Password Pelatih
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password dari Admin"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
            >
              {authLoading ? 'Memverifikasi...' : 'Masuk ke Ruang Training Pelatih'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <button
              type="button"
              disabled={demoLoading}
              onClick={handleDemoTrainerLogin}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-slate-700" />
              <span>
                {demoLoading
                  ? 'Membuka Ruang Pelatih Demo...'
                  : 'Coba Akun Pelatih Demo (Khusus Training)'}
              </span>
            </button>

            <button
              type="button"
              onClick={onGoToAdmin}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shield className="w-4 h-4 text-slate-500" />
              <span>Kelola / Buat Akun Pelatih di Laman Admin</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== LOGGED-IN TRAINER WORKSPACE ====================
  const totalPhotosReviewed = overview
    ? overview.members.reduce(
        (acc, m) => acc + (m.bodyInterventions?.length || 0) + (m.photoAnalyses?.length || 0),
        0,
      )
    : 0;

  return (
    <div className="space-y-6 pb-24 md:pb-16 pt-2">
      {/* Hero Banner */}
      <div className="bg-slate-950 text-white rounded-3xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-orange-400">
            Ruang Pelatih Khusus Training · {overview?.trainer.certification || 'Terverifikasi'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            {overview?.trainer.name || 'Portal Pelatih'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300">
            {overview?.trainer.specialty} ·{' '}
            {overview?.trainer.accessScope === 'all'
              ? 'Akses seluruh member aktif'
              : `${overview?.members.length ?? 0} member ditugaskan`}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!trainerToken) return;
              setLoadingOverview(true);
              api
                .getTrainerOverview(trainerToken)
                .then((d) => {
                  setOverview(d);
                  setLoadingOverview(false);
                })
                .catch(() => setLoadingOverview(false));
            }}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Segarkan</span>
          </button>
          <button
            type="button"
            onClick={onTrainerLogout}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-semibold cursor-pointer"
          >
            Keluar Pelatih
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {errorMsg}
        </div>
      )}

      {/* KPI Strip (Training-only metrics, zero billing/CMS noise) */}
      {overview && (
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-500">Member Dampingan</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {overview.members.length}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-500">Foto Intervensi &amp; Form</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {totalPhotosReviewed}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-500">Pustaka Video Latihan</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {overview.videoRecommendations.length}
            </p>
          </div>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/80 rounded-2xl">
        <button
          type="button"
          onClick={() => setActiveTab('training')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'training'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Pendampingan Training 1-on-1
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('videos')}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === 'videos'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Publikasi Video Latihan
        </button>
      </div>

      {loadingOverview || !overview ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-sm text-slate-500">
          Memuat daftar member dampingan...
        </div>
      ) : activeTab === 'training' ? (
        <AdminMemberCoaching
          members={overview.members}
          videoRecommendations={overview.videoRecommendations}
          selectedMemberId={selectedMemberId}
          onSelectMember={setSelectedMemberId}
          roleBadgeLabel={`Pelatih · ${overview.trainer.name}`}
          emptyMessage="Belum ada member yang ditugaskan kepada akun pelatih Anda. Minta Admin menugaskan member di tab Akun Pelatih."
          coachingActions={{
            sendMessage: async (memberId, text) => {
              const res = await api.sendTrainerCoachMessage(trainerToken, memberId, text);
              setOverview(res.overview);
            },
            saveTargets: async (memberId, payload) => {
              const res = await api.updateTrainerMemberTargets(trainerToken, memberId, payload);
              setOverview(res.overview);
            },
            addExercise: async (memberId, payload) => {
              const res = await api.addTrainerMemberExercise(trainerToken, memberId, payload);
              setOverview(res.overview);
            },
            removeExercise: async (memberId, dayIndex, exerciseId) => {
              const res = await api.removeTrainerMemberExercise(
                trainerToken,
                memberId,
                dayIndex,
                exerciseId,
              );
              setOverview(res.overview);
            },
            assignVideo: async (memberId, videoId, coachNote) => {
              const res = await api.assignTrainerVideoToMember(
                trainerToken,
                memberId,
                videoId,
                coachNote,
              );
              setOverview(res.overview);
            },
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddVideo}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2.5">
              <Video className="w-5 h-5 text-orange-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Tambah Video Panduan Latihan
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Video yang ditambahkan dapat langsung Anda tugaskan ke member dampingan di tab
              Pendampingan Training.
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Judul Video</label>
              <input
                type="text"
                required
                value={vidTitle}
                onChange={(e) => setVidTitle(e.target.value)}
                placeholder="Contoh: Panduan Bracing & Squat 90 kg"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Kategori</label>
                <select
                  value={vidCategory}
                  onChange={(e) => setVidCategory(e.target.value as VideoCategory)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Hipertrofi">Hipertrofi</option>
                  <option value="Mobilitas & Intervensi">Mobilitas &amp; Intervensi</option>
                  <option value="Core & Stabilitas">Core &amp; Stabilitas</option>
                  <option value="Rehabilitasi Sendi">Rehabilitasi Sendi</option>
                  <option value="Kardio & Fat Loss">Kardio &amp; Fat Loss</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Bagian Target</label>
                <select
                  value={vidTargetBody}
                  onChange={(e) =>
                    setVidTargetBody(e.target.value as BodyInterventionArea | 'Seluruh Tubuh')
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Seluruh Tubuh">Seluruh Tubuh</option>
                  <option value="Dada / Pektoral">Dada / Pektoral</option>
                  <option value="Punggung / Lats">Punggung / Lats</option>
                  <option value="Bahu">Bahu</option>
                  <option value="Lengan & Siku">Lengan &amp; Siku</option>
                  <option value="Core & Perut">Core &amp; Perut</option>
                  <option value="Punggung Bawah">Punggung Bawah</option>
                  <option value="Pinggul">Pinggul</option>
                  <option value="Paha / Quad & Hamstring">Paha / Quad &amp; Hamstring</option>
                  <option value="Lutut">Lutut</option>
                  <option value="Kaki & Pergelangan">Kaki &amp; Pergelangan</option>
                  <option value="Leher & Postur Atas">Leher &amp; Postur Atas</option>
                  <option value="Bagian Lainnya">Bagian Lainnya</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Level</label>
                <select
                  value={vidLevel}
                  onChange={(e) => setVidLevel(e.target.value as ExperienceLevel)}
                  className="w-full min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                >
                  <option value="Pemula">Pemula</option>
                  <option value="Menengah">Menengah</option>
                  <option value="Lanjutan">Lanjutan</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Durasi (mnt)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={vidDuration}
                  onChange={(e) => setVidDuration(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Est. Kalori</label>
                <input
                  type="number"
                  min={10}
                  max={2000}
                  value={vidCalories}
                  onChange={(e) => setVidCalories(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Link Video (YouTube / Vimeo / HTTPS)
              </label>
              <input
                type="url"
                required
                value={vidUrl}
                onChange={(e) => setVidUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Instruksi Teknik &amp; Cue Pelatih
              </label>
              <textarea
                rows={3}
                required
                value={vidCue}
                onChange={(e) => setVidCue(e.target.value)}
                placeholder="Contoh: Dorong lutut sejajar jari kaki dan tahan tempo turun 2 detik..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={vidFeatured}
                onChange={(e) => setVidFeatured(e.target.checked)}
                className="w-4 h-4 rounded accent-orange-600"
              />
              <span>Tandai sebagai Video Prioritas Latihan</span>
            </label>

            <button
              type="submit"
              disabled={addingVideo}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{addingVideo ? 'Menyimpan...' : 'Publikasikan Video Training'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Pustaka Video Training ({overview.videoRecommendations.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {overview.videoRecommendations.map((vid) => (
                <div key={vid.id} className="py-4 space-y-1">
                  <p className="text-xs text-slate-500 tabular-nums">
                    {vid.category} · Target {vid.targetBodyPart} · {vid.durationMinutes} mnt ·{' '}
                    {vid.estimatedCalories} kkal
                  </p>
                  <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                    {vid.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{vid.coachCue}</p>
                  <a
                    href={vid.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline pt-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Buka Video</span>
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
