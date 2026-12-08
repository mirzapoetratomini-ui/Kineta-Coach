import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Dumbbell,
  ExternalLink,
  KeyRound,
  Layers,
  Lock,
  Mail,
  Package,
  Plus,
  Power,
  RefreshCw,
  Search,
  Shield,
  Star,
  Trash2,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  AdminOverviewData,
  BodyInterventionArea,
  ExperienceLevel,
  PortalProgram,
  TrainerAccessScope,
  VideoCategory,
} from '../types/gym';
import { AdminMemberCoaching } from './AdminMemberCoaching';

interface AdminPortalProps {
  adminToken: string | null;
  onAdminAuthenticated: (token: string) => void;
  onAdminLogout: () => void;
  onBackHome: () => void;
  onGoToTrainer: () => void;
  onPortalContentUpdated: () => void;
}

type AdminTab = 'coaching' | 'members' | 'trainers' | 'videos' | 'cms' | 'emails';

export function AdminPortal({
  adminToken,
  onAdminAuthenticated,
  onAdminLogout,
  onBackHome,
  onGoToTrainer,
  onPortalContentUpdated,
}: AdminPortalProps) {
  const [statusLoading, setStatusLoading] = useState(!adminToken);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('members');
  const [selectedCoachingMemberId, setSelectedCoachingMemberId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // CMS Form State
  const [coachBio, setCoachBio] = useState('');
  const [coachLocation, setCoachLocation] = useState('');
  const [planPriceIdr, setPlanPriceIdr] = useState('0');
  const [planTagline, setPlanTagline] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const [progCategory, setProgCategory] = useState<PortalProgram['category']>('Hipertrofi');
  const [progTitle, setProgTitle] = useState('');
  const [progSubtitle, setProgSubtitle] = useState('');
  const [progWeeks, setProgWeeks] = useState('8');
  const [progSessions, setProgSessions] = useState('4');
  const [progLevel, setProgLevel] = useState<ExperienceLevel>('Menengah');
  const [progHighlights, setProgHighlights] = useState('');
  const [addingProgram, setAddingProgram] = useState(false);

  // Video Recommendation Form State
  const [vidTitle, setVidTitle] = useState('');
  const [vidCategory, setVidCategory] = useState<VideoCategory>('Mobilitas & Intervensi');
  const [vidTargetBody, setVidTargetBody] = useState<BodyInterventionArea | 'Seluruh Tubuh'>('Bahu');
  const [vidLevel, setVidLevel] = useState<ExperienceLevel>('Pemula');
  const [vidDuration, setVidDuration] = useState('12');
  const [vidCalories, setVidCalories] = useState('95');
  const [vidUrl, setVidUrl] = useState('');
  const [vidCue, setVidCue] = useState('');
  const [vidFeatured, setVidFeatured] = useState(true);
  const [addingVideo, setAddingVideo] = useState(false);

  // Trainer Account Creation & Assignment State
  const [trnName, setTrnName] = useState('');
  const [trnEmail, setTrnEmail] = useState('');
  const [trnPhone, setTrnPhone] = useState('');
  const [trnSpecialty, setTrnSpecialty] = useState('Hipertrofi & Latihan Beban');
  const [trnCertification, setTrnCertification] = useState('CSCS · Pelatih Latihan Beban');
  const [trnBio, setTrnBio] = useState('');
  const [trnPassword, setTrnPassword] = useState('');
  const [trnScope, setTrnScope] = useState<TrainerAccessScope>('all');
  const [trnAssignedIds, setTrnAssignedIds] = useState<string[]>([]);
  const [creatingTrainer, setCreatingTrainer] = useState(false);

  const [editingAssignTrainerId, setEditingAssignTrainerId] = useState<string | null>(null);
  const [editAssignScope, setEditAssignScope] = useState<TrainerAccessScope>('assigned');
  const [editAssignMemberIds, setEditAssignMemberIds] = useState<string[]>([]);
  const [savingAssignment, setSavingAssignment] = useState(false);

  const [resetPwTrainerId, setResetPwTrainerId] = useState<string | null>(null);
  const [resetPwValue, setResetPwValue] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  // Joomla Export Center State
  const [joomlaBaseUrl, setJoomlaBaseUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : '',
  );
  const [downloadingJoomlaKind, setDownloadingJoomlaKind] = useState<
    'package' | 'module' | 'sql' | null
  >(null);
  const [copiedManifestUrl, setCopiedManifestUrl] = useState(false);

  useEffect(() => {
    if (adminToken) return;
    let active = true;
    setStatusLoading(true);
    api
      .getAdminStatus()
      .then((s) => {
        if (active) {
          setAdminConfigured(s.configured);
          setStatusLoading(false);
        }
      })
      .catch(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminToken]);

  useEffect(() => {
    if (!adminToken) return;
    let active = true;
    setLoadingOverview(true);
    api
      .getAdminOverview(adminToken)
      .then((data) => {
        if (!active) return;
        setOverview(data);
        setCoachBio(data.coach.bio);
        setCoachLocation(data.coach.location);
        if (data.plans[0]) {
          setPlanPriceIdr(String(data.plans[0].priceIdr));
          setPlanTagline(data.plans[0].tagline);
        }
        setLoadingOverview(false);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err?.message || 'Gagal memuat data admin.');
        setLoadingOverview(false);
      });
    return () => {
      active = false;
    };
  }, [adminToken]);

  function showNotice(msg: string) {
    setErrorMsg(null);
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  }

  async function handleBootstrapSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (passcode.trim().length < 6) {
      setAuthError('Password admin minimal 6 karakter.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Konfirmasi password tidak cocok.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await api.bootstrapAdmin(passcode.trim());
      setPasscode('');
      setConfirmPasscode('');
      onAdminAuthenticated(res.token);
    } catch (err: any) {
      setAuthError(err?.message || 'Gagal menetapkan password admin.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await api.loginAdmin(passcode.trim());
      setPasscode('');
      onAdminAuthenticated(res.token);
    } catch (err: any) {
      setAuthError(err?.message || 'Password admin salah.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleToggleStatus(memberId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.toggleMemberStatus(adminToken, memberId);
      setOverview(res.overview);
      showNotice(`Status member ${res.member.name} diubah menjadi ${res.member.status}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memperbarui status member.');
    }
  }

  async function handleExtend(memberId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.extendMember(adminToken, memberId, 30);
      setOverview(res.overview);
      showNotice(`Masa aktif ${res.member.name} diperpanjang 30 hari.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memperpanjang masa aktif.');
    }
  }

  async function handleReissueCode(memberId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.reissueMemberCode(adminToken, memberId);
      setOverview(res.overview);
      showNotice(
        `Kode baru ${res.emailDispatch.accessCode} dikirim ke ${res.emailDispatch.recipientEmail}.`,
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menerbitkan kode akses baru.');
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    setErrorMsg(null);
    const parsedPrice = Number(planPriceIdr);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setErrorMsg('Harga paket tidak boleh negatif (isi 0 untuk Gratis).');
      return;
    }
    setSavingSettings(true);
    try {
      const res = await api.updateAdminSettings(adminToken, {
        coachBio,
        coachLocation,
        planPriceIdr: parsedPrice,
        planTagline,
      });
      setOverview(res.overview);
      onPortalContentUpdated();
      showNotice('Pengaturan Coach & tarif paket berhasil diperbarui.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menyimpan pengaturan.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleAddProgram(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    setErrorMsg(null);
    setAddingProgram(true);
    try {
      const res = await api.addCmsProgram(adminToken, {
        category: progCategory,
        title: progTitle,
        subtitle: progSubtitle,
        durationWeeks: Number(progWeeks),
        sessionsPerWeek: Number(progSessions),
        level: progLevel,
        highlights: progHighlights
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setOverview(res.overview);
      setProgTitle('');
      setProgSubtitle('');
      setProgHighlights('');
      onPortalContentUpdated();
      showNotice(`Modul program "${res.program.title}" ditambahkan ke halaman utama.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menambahkan modul program.');
    } finally {
      setAddingProgram(false);
    }
  }

  async function handleDeleteProgram(programId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.deleteCmsProgram(adminToken, programId);
      setOverview(res.overview);
      onPortalContentUpdated();
      showNotice('Modul program berhasil dihapus.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menghapus modul program.');
    }
  }

  async function handleAddVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    setErrorMsg(null);
    setAddingVideo(true);
    try {
      const res = await api.addAdminVideo(adminToken, {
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
      showNotice(`Rekomendasi video "${res.video.title}" dipublikasikan untuk member.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menambahkan rekomendasi video latihan.');
    } finally {
      setAddingVideo(false);
    }
  }

  async function handleToggleVideoFeatured(videoId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.toggleAdminVideoFeatured(adminToken, videoId);
      setOverview(res.overview);
      onPortalContentUpdated();
      showNotice('Status prioritas video berhasil diperbarui.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengubah status video.');
    }
  }

  async function handleDeleteVideo(videoId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.deleteAdminVideo(adminToken, videoId);
      setOverview(res.overview);
      onPortalContentUpdated();
      showNotice('Video latihan dihapus dari daftar rekomendasi.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menghapus video latihan.');
    }
  }

  async function handleToggleJoomlaModule(moduleId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.toggleJoomlaModule(adminToken, moduleId);
      setOverview(res.overview);
      onPortalContentUpdated();
      showNotice('Status modul Joomla portal berhasil diperbarui.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengubah status modul Joomla.');
    }
  }

  async function handleDownloadJoomla(kind: 'package' | 'module' | 'sql') {
    if (!adminToken) return;
    setErrorMsg(null);
    setDownloadingJoomlaKind(kind);
    try {
      const file = await api.downloadJoomlaArtifact(adminToken, kind, joomlaBaseUrl.trim());
      showNotice(`File ${file} berhasil diunduh dan siap diunggah ke Joomla 4/5.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengunduh file instalasi Joomla.');
    } finally {
      setDownloadingJoomlaKind(null);
    }
  }

  async function handleCopyManifestUrl() {
    const manifestUrl = `${joomlaBaseUrl.replace(/\/+$/, '')}/api/public/joomla-manifest`;
    try {
      await navigator.clipboard.writeText(manifestUrl);
      setCopiedManifestUrl(true);
      setTimeout(() => setCopiedManifestUrl(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  }

  async function handleCreateTrainer(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    setErrorMsg(null);
    setCreatingTrainer(true);
    try {
      const res = await api.createTrainer(adminToken, {
        name: trnName,
        email: trnEmail,
        phone: trnPhone,
        specialty: trnSpecialty,
        certification: trnCertification,
        bio: trnBio,
        password: trnPassword,
        accessScope: trnScope,
        assignedMemberIds: trnScope === 'assigned' ? trnAssignedIds : [],
      });
      setOverview(res.overview);
      setTrnName('');
      setTrnEmail('');
      setTrnPhone('');
      setTrnBio('');
      setTrnPassword('');
      setTrnAssignedIds([]);
      showNotice(
        `Akun Pelatih "${res.trainer.name}" berhasil dibuat & siap digunakan login di Portal Pelatih.`,
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal membuat akun pelatih.');
    } finally {
      setCreatingTrainer(false);
    }
  }

  async function handleToggleTrainerStatus(trainerId: string) {
    if (!adminToken) return;
    setErrorMsg(null);
    try {
      const res = await api.toggleTrainerStatus(adminToken, trainerId);
      setOverview(res.overview);
      showNotice(
        `Status pelatih ${res.trainer.name} diubah menjadi ${res.trainer.status === 'active' ? 'Aktif' : 'Nonaktif'}.`,
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memperbarui status pelatih.');
    }
  }

  async function handleSaveTrainerAssignments(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken || !editingAssignTrainerId) return;
    setErrorMsg(null);
    setSavingAssignment(true);
    try {
      const res = await api.updateTrainerAssignments(adminToken, editingAssignTrainerId, {
        accessScope: editAssignScope,
        assignedMemberIds: editAssignScope === 'assigned' ? editAssignMemberIds : [],
      });
      setOverview(res.overview);
      setEditingAssignTrainerId(null);
      showNotice(`Penugasan member untuk ${res.trainer.name} berhasil disimpan.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menyimpan penugasan member.');
    } finally {
      setSavingAssignment(false);
    }
  }

  async function handleResetTrainerPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken || !resetPwTrainerId) return;
    setErrorMsg(null);
    setResettingPw(true);
    try {
      const res = await api.resetTrainerPassword(adminToken, resetPwTrainerId, resetPwValue);
      setOverview(res.overview);
      setResetPwTrainerId(null);
      setResetPwValue('');
      showNotice(`Password baru untuk ${res.trainer.name} berhasil disimpan.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memperbarui password pelatih.');
    } finally {
      setResettingPw(false);
    }
  }

  // ==================== ADMIN AUTH VIEW ====================
  if (!adminToken) {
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
            <div className="w-11 h-11 rounded-2xl bg-slate-950 text-orange-400 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-orange-600">Panel Pengelola & Coach</p>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {statusLoading
                  ? 'Memeriksa Akses Admin...'
                  : adminConfigured
                    ? 'Login Admin Portal'
                    : 'Aktivasi Password Admin'}
              </h1>
            </div>
          </div>

          {authError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {authError}
            </div>
          )}

          {statusLoading ? (
            <p className="text-sm text-slate-500 py-4">Memeriksa konfigurasi admin...</p>
          ) : !adminConfigured ? (
            <form onSubmit={handleBootstrapSubmit} className="space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Belum ada password admin yang ditetapkan. Buat password admin pertama Anda untuk
                mengunci dan mengelola laman Admin Kineta Coach.
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Buat Password Admin (Min. 6 Karakter)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Konfirmasi Password Admin
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Ulangi password admin"
                    className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
              >
                {authSubmitting ? 'Menyimpan...' : 'Simpan & Buka Laman Admin'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <p className="text-sm text-slate-600">
                Masukkan password admin untuk mengelola daftar member, transaksi pembayaran,
                penerbitan kode akses email, serta modul konten CMS.
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Password Admin</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Masukkan password admin"
                    className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
              >
                {authSubmitting ? 'Memverifikasi...' : 'Masuk ke Laman Admin'}
              </button>
            </form>
          )}
          <div className="pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onGoToTrainer}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-orange-200 bg-orange-50/70 hover:bg-orange-100/70 text-orange-800 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Dumbbell className="w-4 h-4 text-orange-600" />
              <span>Pelatih Khusus Training? Login di Portal Pelatih</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== ADMIN WORKSPACE ====================
  const filteredMembers =
    overview?.members.filter(
      (m) =>
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.email.toLowerCase().includes(searchTerm.toLowerCase()),
    ) || [];

  return (
    <div className="space-y-6 pb-24 md:pb-16 pt-2">
      {/* Header Banner */}
      <div className="bg-slate-950 text-white rounded-3xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-orange-400">
            Admin Command Center · Elite Transformation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">
            Manajemen Member, Pembayaran & CMS
          </h1>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!adminToken) return;
              setLoadingOverview(true);
              api
                .getAdminOverview(adminToken)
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
            onClick={onAdminLogout}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-semibold cursor-pointer"
          >
            Keluar Admin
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

      {/* KPI Strip */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-500">Total Pendapatan</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              Rp {overview.stats.totalRevenueIdr.toLocaleString('id-ID')}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-500">Member Aktif / Total</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {overview.stats.activeMembers} / {overview.stats.totalMembers}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-500">Video Latihan & Aktivitas</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {overview.stats.totalVideoRecommendations} Video · {overview.stats.totalActivitiesLogged} Log
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <p className="text-xs text-slate-500">Email & Foto Analisis</p>
            <p className="font-display text-xl sm:text-2xl font-bold text-slate-900 tabular-nums mt-1">
              {overview.stats.totalEmailsSent} Email · {overview.stats.totalPhotoAnalyses} Foto
            </p>
          </div>
        </div>
      )}

      {/* Segmented Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-2xl overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'members', label: 'Member' },
            { id: 'trainers', label: `Akun Pelatih (${overview?.trainers?.length ?? 0})` },
            { id: 'coaching', label: 'Pendampingan 1-on-1' },
            { id: 'videos', label: 'Video' },
            { id: 'cms', label: 'CMS & Joomla' },
            { id: 'emails', label: 'Log Email' },
          ] as { id: AdminTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`flex-1 min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              activeTab === t.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loadingOverview || !overview ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-sm text-slate-500">
          Memuat data panel admin...
        </div>
      ) : activeTab === 'coaching' ? (
        <AdminMemberCoaching
          members={overview.members}
          videoRecommendations={overview.videoRecommendations}
          selectedMemberId={selectedCoachingMemberId}
          onSelectMember={setSelectedCoachingMemberId}
          roleBadgeLabel="Pendampingan 1-on-1 (Admin)"
          coachingActions={{
            sendMessage: async (memberId, text) => {
              const res = await api.sendAdminCoachMessage(adminToken, memberId, text);
              setOverview(res.overview);
            },
            saveTargets: async (memberId, payload) => {
              const res = await api.updateMemberCoachingTargets(adminToken, memberId, payload);
              setOverview(res.overview);
            },
            addExercise: async (memberId, payload) => {
              const res = await api.addMemberExercise(adminToken, memberId, payload);
              setOverview(res.overview);
            },
            removeExercise: async (memberId, dayIndex, exerciseId) => {
              const res = await api.removeMemberExercise(
                adminToken,
                memberId,
                dayIndex,
                exerciseId,
              );
              setOverview(res.overview);
            },
            assignVideo: async (memberId, videoId, coachNote) => {
              const res = await api.assignVideoToMember(adminToken, memberId, videoId, coachNote);
              setOverview(res.overview);
            },
          }}
        />
      ) : activeTab === 'trainers' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CREATE TRAINER ACCOUNT FORM */}
          <form
            onSubmit={handleCreateTrainer}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Dumbbell className="w-5 h-5 text-orange-600" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Buat Akun Pelatih (Training)
                </h2>
              </div>
              <button
                type="button"
                onClick={onGoToTrainer}
                className="text-xs font-semibold text-orange-600 hover:underline cursor-pointer shrink-0"
              >
                Buka Portal Pelatih
              </button>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Akun pelatih terpisah dari Admin: hanya memiliki akses memberikan program latihan
              beban, koreksi foto intervensi, rekomendasi video, dan chat training member.
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Nama Pelatih</label>
              <input
                type="text"
                required
                value={trnName}
                onChange={(e) => setTrnName(e.target.value)}
                placeholder="Contoh: Coach Budi Santoso"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Email Login</label>
                <input
                  type="email"
                  required
                  value={trnEmail}
                  onChange={(e) => setTrnEmail(e.target.value)}
                  placeholder="pelatih@kinetacoach.id"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">No. WhatsApp</label>
                <input
                  type="tel"
                  required
                  value={trnPhone}
                  onChange={(e) => setTrnPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Spesialisasi Latihan
                </label>
                <input
                  type="text"
                  required
                  value={trnSpecialty}
                  onChange={(e) => setTrnSpecialty(e.target.value)}
                  placeholder="Hipertrofi & Powerbuilding"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Sertifikasi</label>
                <input
                  type="text"
                  value={trnCertification}
                  onChange={(e) => setTrnCertification(e.target.value)}
                  placeholder="CSCS / NASM-CPT"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Password Login Pelatih (Min. 6 Karakter)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={trnPassword}
                onChange={(e) => setTrnPassword(e.target.value)}
                placeholder="Password login pelatih"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Cakupan Member Dampingan
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTrnScope('all')}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    trnScope === 'all'
                      ? 'bg-slate-950 text-white border-slate-950'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Semua Member Aktif
                </button>
                <button
                  type="button"
                  onClick={() => setTrnScope('assigned')}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    trnScope === 'assigned'
                      ? 'bg-slate-950 text-white border-slate-950'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  Member Tertentu
                </button>
              </div>
            </div>

            {trnScope === 'assigned' && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 max-h-44 overflow-y-auto">
                <p className="text-[11px] font-semibold text-slate-600">
                  Pilih Member untuk Pelatih Ini ({trnAssignedIds.length} dipilih):
                </p>
                {overview.members.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada member terdaftar.</p>
                ) : (
                  overview.members.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer py-0.5"
                    >
                      <input
                        type="checkbox"
                        checked={trnAssignedIds.includes(m.id)}
                        onChange={(e) =>
                          setTrnAssignedIds((prev) =>
                            e.target.checked ? [...prev, m.id] : prev.filter((id) => id !== m.id),
                          )
                        }
                        className="w-4 h-4 rounded accent-orange-600"
                      />
                      <span className="truncate font-medium">{m.name}</span>
                    </label>
                  ))
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Catatan / Bio Pelatih (Opsional)
              </label>
              <textarea
                rows={2}
                value={trnBio}
                onChange={(e) => setTrnBio(e.target.value)}
                placeholder="Fokus koreksi postur, kekuatan dasar & hipertrofi..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={creatingTrainer}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{creatingTrainer ? 'Menyimpan...' : 'Buat Akun Pelatih Training'}</span>
            </button>
          </form>

          {/* TRAINERS ROSTER & PER-TRAINER ASSIGNMENTS */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-orange-600" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Daftar Akun Pelatih ({overview.trainers?.length || 0})
                </h2>
              </div>
            </div>

            {(overview.trainers?.length || 0) === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Belum ada akun pelatih dibuat. Tambahkan pelatih baru di panel sebelah kiri agar
                pelatih dapat login langsung ke ruang training.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {overview.trainers.map((t) => {
                  const isEditingAssign = editingAssignTrainerId === t.id;
                  const isResetPw = resetPwTrainerId === t.id;
                  return (
                    <div key={t.id} className="py-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-display font-bold text-base text-slate-900">
                              {t.name}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold ${
                                t.status === 'active' ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              {t.status === 'active' ? 'Aktif' : 'Nonaktif'}
                            </span>
                            {t.isDemo && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-500">Demo</span>
                              </>
                            )}
                          </div>
                          <p className="text-xs text-slate-600">
                            {t.email} · {t.phone}
                          </p>
                          <p className="text-xs text-slate-500">
                            {t.specialty} · {t.certification} ·{' '}
                            {t.accessScope === 'all'
                              ? 'Akses Semua Member Aktif'
                              : `${t.assignedMemberIds.length} Member Ditugaskan`}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditingAssign) {
                                setEditingAssignTrainerId(null);
                              } else {
                                setEditingAssignTrainerId(t.id);
                                setEditAssignScope(t.accessScope);
                                setEditAssignMemberIds(t.assignedMemberIds);
                                setResetPwTrainerId(null);
                              }
                            }}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                          >
                            Atur Member
                          </button>
                          {!t.isDemo && (
                            <button
                              type="button"
                              onClick={() => {
                                if (isResetPw) {
                                  setResetPwTrainerId(null);
                                } else {
                                  setResetPwTrainerId(t.id);
                                  setResetPwValue('');
                                  setEditingAssignTrainerId(null);
                                }
                              }}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>Reset Password</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleTrainerStatus(t.id)}
                            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              t.status === 'active'
                                ? 'bg-red-50 hover:bg-red-100 text-red-700'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{t.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}</span>
                          </button>
                        </div>
                      </div>

                      {isEditingAssign && (
                        <form
                          onSubmit={handleSaveTrainerAssignments}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditAssignScope('all')}
                              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                                editAssignScope === 'all'
                                  ? 'bg-slate-950 text-white border-slate-950'
                                  : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              Semua Member Aktif
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditAssignScope('assigned')}
                              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                                editAssignScope === 'assigned'
                                  ? 'bg-slate-950 text-white border-slate-950'
                                  : 'bg-white text-slate-700 border-slate-200'
                              }`}
                            >
                              Pilih Member Tertentu
                            </button>
                          </div>

                          {editAssignScope === 'assigned' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-2 rounded-xl bg-white border border-slate-200">
                              {overview.members.map((m) => (
                                <label
                                  key={m.id}
                                  className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer py-1 px-1"
                                >
                                  <input
                                    type="checkbox"
                                    checked={editAssignMemberIds.includes(m.id)}
                                    onChange={(e) =>
                                      setEditAssignMemberIds((prev) =>
                                        e.target.checked
                                          ? [...prev, m.id]
                                          : prev.filter((id) => id !== m.id),
                                      )
                                    }
                                    className="w-4 h-4 rounded accent-orange-600"
                                  />
                                  <span className="truncate">{m.name}</span>
                                </label>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center gap-2">
                            <button
                              type="submit"
                              disabled={savingAssignment}
                              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                            >
                              {savingAssignment ? 'Menyimpan...' : 'Simpan Penugasan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingAssignTrainerId(null)}
                              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        </form>
                      )}

                      {isResetPw && (
                        <form
                          onSubmit={handleResetTrainerPassword}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-2"
                        >
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={resetPwValue}
                            onChange={(e) => setResetPwValue(e.target.value)}
                            placeholder="Password baru pelatih (min. 6 karakter)"
                            className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                          />
                          <button
                            type="submit"
                            disabled={resettingPw}
                            className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer shrink-0"
                          >
                            {resettingPw ? 'Menyimpan...' : 'Simpan Password'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setResetPwTrainerId(null)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer shrink-0"
                          >
                            Batal
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'members' ? (
        <div className="space-y-6">
          {/* Member Directory */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Daftar Member ({filteredMembers.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari nama atau email..."
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {filteredMembers.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Belum ada member yang sesuai pencarian.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredMembers.map((m) => (
                  <div
                    key={m.id}
                    className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-display font-bold text-base text-slate-900">
                          {m.name}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            m.status === 'active' ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {m.status === 'active' ? 'Aktif' : 'Nonaktif'}
                        </span>
                        {m.isDemo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-500">Demo</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {m.email} · {m.phone} · {m.goal} ({m.weightKg} kg → {m.targetWeightKg} kg)
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {m.planName} · Berlaku s/d{' '}
                        {new Date(m.expiresAt).toLocaleDateString('id-ID')} · Analisis foto:{' '}
                        {m.photoAnalyses.length}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCoachingMemberId(m.id);
                          setActiveTab('coaching');
                        }}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Dampingi 1-on-1</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExtend(m.id)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>+30 Hari</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReissueCode(m.id)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Reset Kode</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(m.id)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          m.status === 'active'
                            ? 'bg-red-50 hover:bg-red-100 text-red-700'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{m.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Transactions */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Riwayat Transaksi Pembayaran ({overview.payments.length})
            </h2>
            {overview.payments.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                Belum ada transaksi pendaftaran masuk.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {overview.payments.map((pay) => (
                  <div
                    key={pay.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {pay.invoiceNumber} · {pay.method}
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {pay.email} · {pay.planName}
                      </p>
                    </div>
                    <div className="sm:text-right">
                      <p className="font-display font-bold text-slate-900 tabular-nums">
                        Rp {pay.amountIdr.toLocaleString('id-ID')}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {new Date(pay.paidAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'videos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddVideo}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2.5">
              <Video className="w-5 h-5 text-orange-600" />
              <h2 className="font-display text-lg font-bold text-slate-900">
                Rekomendasikan Video Latihan
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Video yang ditambahkan tampil di dashboard member (tab Latihan & Foto Intervensi)
              sebagai panduan visual resmi Coach.
            </p>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Judul Video / Latihan</label>
              <input
                type="text"
                required
                value={vidTitle}
                onChange={(e) => setVidTitle(e.target.value)}
                placeholder="Contoh: Koreksi Bahu & Mobilitas Torakal 10 Menit"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Jenis Latihan</label>
                <select
                  value={vidCategory}
                  onChange={(e) => setVidCategory(e.target.value as VideoCategory)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Mobilitas & Intervensi">Mobilitas & Intervensi</option>
                  <option value="Hipertrofi">Hipertrofi</option>
                  <option value="Kardio & Fat Loss">Kardio & Fat Loss</option>
                  <option value="Core & Stabilitas">Core & Stabilitas</option>
                  <option value="Rehabilitasi Sendi">Rehabilitasi Sendi</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Bagian Tubuh Target</label>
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
                Link Video (YouTube / Vimeo / MP4 HTTPS)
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
                Instruksi Teknik & Cue Coach
              </label>
              <textarea
                rows={3}
                required
                value={vidCue}
                onChange={(e) => setVidCue(e.target.value)}
                placeholder="Contoh: Jaga tulang belakang netral, tarik bahu ke bawah sebelum mendorong beban..."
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
              <span>Tandai sebagai Rekomendasi Prioritas Coach</span>
            </label>

            <button
              type="submit"
              disabled={addingVideo}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{addingVideo ? 'Menyimpan...' : 'Publikasikan Video Latihan'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Pustaka Video Rekomendasi ({overview.videoRecommendations.length})
            </h2>
            {overview.videoRecommendations.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Belum ada video latihan yang direkomendasikan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {overview.videoRecommendations.map((vid) => (
                  <div
                    key={vid.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-slate-500 tabular-nums">
                        {vid.category} · Target {vid.targetBodyPart} · {vid.durationMinutes} mnt ·{' '}
                        {vid.estimatedCalories} kkal
                        {vid.featured ? ' · Prioritas Coach' : ''}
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
                        <span>Buka Tautan Video</span>
                      </a>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleVideoFeatured(vid.id)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          vid.featured
                            ? 'bg-orange-50 text-orange-700 border border-orange-200'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>{vid.featured ? 'Prioritas' : 'Standar'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVideo(vid.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-red-50 text-red-600 cursor-pointer"
                        aria-label={`Hapus ${vid.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'cms' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Edit Coach & Pricing Settings */}
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-bold text-slate-900">
              Pengaturan Paket & Profil Coach
            </h2>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Harga Elite Transformation (Rp 0 = Gratis Selamanya)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                required
                value={planPriceIdr}
                onChange={(e) => setPlanPriceIdr(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Tagline Layanan</label>
              <input
                type="text"
                required
                value={planTagline}
                onChange={(e) => setPlanTagline(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Lokasi Studio</label>
              <input
                type="text"
                required
                value={coachLocation}
                onChange={(e) => setCoachLocation(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Bio Coach</label>
              <textarea
                rows={4}
                required
                value={coachBio}
                onChange={(e) => setCoachBio(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Portal'}
            </button>
          </form>

          {/* Add & Manage Joomla-style Program Modules */}
          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={handleAddProgram}
              className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-slate-900">
                Tambah Modul Program Latihan (CMS)
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Kategori</label>
                  <select
                    value={progCategory}
                    onChange={(e) => setProgCategory(e.target.value as PortalProgram['category'])}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Hipertrofi">Hipertrofi</option>
                    <option value="Fat Loss">Fat Loss</option>
                    <option value="Nutrisi">Nutrisi</option>
                    <option value="Mobilitas">Mobilitas</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Level</label>
                  <select
                    value={progLevel}
                    onChange={(e) => setProgLevel(e.target.value as ExperienceLevel)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Pemula">Pemula</option>
                    <option value="Menengah">Menengah</option>
                    <option value="Lanjutan">Lanjutan</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Judul Program</label>
                <input
                  type="text"
                  required
                  value={progTitle}
                  onChange={(e) => setProgTitle(e.target.value)}
                  placeholder="Contoh: Athletic Core & Kettlebell Power"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Deskripsi Singkat
                </label>
                <input
                  type="text"
                  required
                  value={progSubtitle}
                  onChange={(e) => setProgSubtitle(e.target.value)}
                  placeholder="Latihan daya ledak & stabilitas inti 45 menit per sesi"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Durasi (Minggu)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={52}
                    value={progWeeks}
                    onChange={(e) => setProgWeeks(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Sesi / Minggu
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={progSessions}
                    onChange={(e) => setProgSessions(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Poin Utama (1 poin per baris)
                </label>
                <textarea
                  rows={2}
                  value={progHighlights}
                  onChange={(e) => setProgHighlights(e.target.value)}
                  placeholder="Progresi beban mingguan&#10;Panduan video & foto form"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={addingProgram}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>{addingProgram ? 'Menambahkan...' : 'Publikasikan Modul Program'}</span>
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-3">
              <h3 className="font-display font-bold text-base text-slate-900">
                Modul Program Aktif ({overview.programs.length})
              </h3>
              <div className="divide-y divide-slate-100">
                {overview.programs.map((p) => (
                  <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {p.category} · {p.durationWeeks} Minggu · {p.level}
                      </p>
                      <p className="font-display font-bold text-sm text-slate-900 truncate">
                        {p.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteProgram(p.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-red-50 text-red-600 cursor-pointer shrink-0"
                      aria-label={`Hapus ${p.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Joomla 4/5 Upload & Installer ZIP Export Center */}
            <div className="bg-slate-950 text-white rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-600/20 border border-orange-500/30 flex items-center justify-center shrink-0">
                  <Package className="w-5 h-5 text-orange-400" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-orange-400">
                    Siap Upload ke Joomla 4.x / 5.x
                  </p>
                  <h3 className="font-display text-lg font-bold">
                    Unduh Paket Ekstensi Joomla (.ZIP) &amp; Skema MySQL
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Paket berisi Komponen (<span className="font-mono">com_kinetacoach</span>),
                    Modul (<span className="font-mono">mod_kinetacoach</span>), serta skema tabel
                    MySQL yang langsung bisa diunggah melalui{' '}
                    <strong>System → Install → Extensions</strong> di administrator Joomla Anda.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-200">
                  URL Server Aplikasi yang Dihubungkan ke Joomla
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={joomlaBaseUrl}
                    onChange={(e) => setJoomlaBaseUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white font-mono focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={handleCopyManifestUrl}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedManifestUrl ? 'URL Tersalin' : 'Salin API Bridge'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={Boolean(downloadingJoomlaKind)}
                  onClick={() => handleDownloadJoomla('package')}
                  className="sm:col-span-3 min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {downloadingJoomlaKind === 'package'
                      ? 'Menyiapkan Paket Joomla...'
                      : 'Unduh pkg_kinetacoach.zip (Paket Lengkap Komponen + Modul)'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(downloadingJoomlaKind)}
                  onClick={() => handleDownloadJoomla('module')}
                  className="sm:col-span-2 min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-orange-400" />
                  <span>
                    {downloadingJoomlaKind === 'module'
                      ? 'Mengunduh...'
                      : 'Unduh mod_kinetacoach.zip (Modul Saja)'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(downloadingJoomlaKind)}
                  onClick={() => handleDownloadJoomla('sql')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Database className="w-4 h-4 text-emerald-400" />
                  <span>
                    {downloadingJoomlaKind === 'sql' ? 'Mengunduh...' : 'Skema MySQL (.sql)'}
                  </span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs text-slate-300">
                <p className="font-semibold text-white">Langkah Upload ke Website Joomla:</p>
                <p>1. Masuk ke Administrator Joomla (Joomla 4.x atau 5.x).</p>
                <p>
                  2. Buka menu <strong>System → Install → Extensions → Upload Package File</strong>.
                </p>
                <p>
                  3. Unggah file <strong>pkg_kinetacoach.zip</strong> yang baru saja diunduh.
                </p>
                <p>
                  4. Aktifkan modul <em>Kineta Coach</em> di posisi template (atau buat Menu Item
                  baru tipe <em>Kineta Coach → Aplikasi Member &amp; Pelatih</em>).
                </p>
              </div>
            </div>

            {/* Joomla Module Position & Modern Technology Architecture Manager */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Layers className="w-5 h-5 text-orange-600 shrink-0" />
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900">
                      Manajemen Modul Ekstensi Joomla &amp; Bridge REST API
                    </h3>
                    <p className="text-xs text-slate-500">
                      Aktifkan atau nonaktifkan modul yang diekspos ke portal Joomla 4/5 via{' '}
                      <span className="font-mono">/api/public/joomla-manifest</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-slate-100">
                {overview.joomlaModules.map((mod) => (
                  <div key={mod.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-slate-500 truncate">{mod.position}</p>
                      <p className="font-display font-bold text-sm text-slate-900">{mod.title}</p>
                      <p className="text-xs text-slate-600">{mod.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleJoomlaModule(mod.id)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
                        mod.enabled
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {mod.enabled ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Log Email Hak Akses Terkirim ({overview.emailDispatches.length})
          </h2>
          {overview.emailDispatches.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Belum ada email kode akses yang diterbitkan.
            </p>
          ) : (
            <div className="space-y-3">
              {overview.emailDispatches.map((em) => (
                <div
                  key={em.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <span className="font-semibold text-slate-900 inline-flex items-center gap-2">
                      <Mail className="w-4 h-4 text-orange-600" />
                      {em.recipientName} ({em.recipientEmail})
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {new Date(em.sentAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{em.subject}</p>
                  <p className="font-mono text-xs bg-white border border-slate-200 rounded-lg px-3 py-1.5 inline-block">
                    Kode Akses: <strong>{em.accessCode}</strong> · Invoice: {em.invoiceNumber}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
