import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Calculator,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Download,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Mail,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  Scale,
  Send,
  Timer,
  Upload,
  Utensils,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { parseSafeVideoUrl } from '../lib/videoUtils';
import {
  EmailDispatch,
  PhotoAnalysisMode,
  PhotoAnalysisRecord,
  PublicMemberProfile,
  VideoRecommendation,
} from '../types/gym';
import { BodyInterventionPanel } from './BodyInterventionPanel';
import { StravaActivityHub } from './StravaActivityHub';

export type MemberTab = 'dashboard' | 'aktivitas' | 'latihan' | 'analisis' | 'coach';

interface MemberDashboardProps {
  token: string;
  member: PublicMemberProfile;
  videoRecommendations?: VideoRecommendation[];
  activeTab: MemberTab;
  onChangeTab: (tab: MemberTab) => void;
  onMemberUpdated: (member: PublicMemberProfile) => void;
}

function ProgressRing({
  percent,
  label,
  valueText,
  subText,
}: {
  percent: number;
  label: string;
  valueText: string;
  subText: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-3.5">
      <div className="relative w-14 h-14 shrink-0">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="5"
          />
          <circle
            cx="30"
            cy="30"
            r={r}
            fill="none"
            stroke="#EA580C"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold font-mono tabular-nums text-slate-900">
          {Math.round(clamped)}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-slate-500 truncate">{label}</p>
        <p className="font-display text-lg font-bold text-slate-900 tabular-nums truncate">
          {valueText}
        </p>
        <p className="text-[11px] text-slate-500 truncate">{subText}</p>
      </div>
    </div>
  );
}

async function compressImageForUpload(file: File): Promise<{
  base64: string;
  mimeType: string;
  thumbnailDataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const fullDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64 = fullDataUrl.split(',')[1] || '';

        // Create smaller thumbnail for persistent history display
        const thumbMax = 360;
        const thumbRatio = Math.min(1, thumbMax / Math.max(width, height));
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = Math.round(width * thumbRatio);
        thumbCanvas.height = Math.round(height * thumbRatio);
        const tCtx = thumbCanvas.getContext('2d');
        let thumbnailDataUrl = '';
        if (tCtx) {
          tCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
          thumbnailDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
        }

        resolve({
          base64,
          mimeType: 'image/jpeg',
          thumbnailDataUrl,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MemberDashboard({
  token,
  member,
  videoRecommendations = [],
  activeTab,
  onChangeTab,
  onMemberUpdated,
}: MemberDashboardProps) {
  // Day selection (0=Mon..6=Sun)
  const jsDay = new Date().getDay();
  const initialDayIdx = jsDay === 0 ? 6 : jsDay - 1;
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(initialDayIdx);

  // Weight check-in state
  const [weightInput, setWeightInput] = useState(String(member.weightKg));
  const [weightNote, setWeightNote] = useState('');
  const [savingWeight, setSavingWeight] = useState(false);

  // Rest timer state
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState(false);

  // AI Program Adaptation Sheet
  const [showAdaptSheet, setShowAdaptSheet] = useState(false);
  const [adaptEquipment, setAdaptEquipment] = useState('Gym Lengkap');
  const [adaptNote, setAdaptNote] = useState('');
  const [adaptingProgram, setAdaptingProgram] = useState(false);

  // Email Inbox Sheet
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [inboxEmails, setInboxEmails] = useState<EmailDispatch[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);

  // Photo Analysis state
  const [analysisMode, setAnalysisMode] = useState<PhotoAnalysisMode>('posture');
  const [photoNote, setPhotoNote] = useState('');
  const [selectedFilePreview, setSelectedFilePreview] = useState<string | null>(null);
  const [preparedPhoto, setPreparedPhoto] = useState<{
    base64: string;
    mimeType: string;
    thumbnailDataUrl: string;
  } | null>(null);
  const [analyzingPhoto, setAnalyzingPhoto] = useState(false);
  const [activeAnalysis, setActiveAnalysis] = useState<PhotoAnalysisRecord | null>(
    member.photoAnalyses[0] || null,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Virtual Coach Chat state
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Wellness (hydration & steps) state
  const [savingWellness, setSavingWellness] = useState(false);

  // 1RM & Progressive Overload Calculator state
  const [oneRmExercise, setOneRmExercise] = useState('Barbell Bench Press');
  const [oneRmWeight, setOneRmWeight] = useState('60');
  const [oneRmReps, setOneRmReps] = useState('8');

  // Voice Coaching TTS state
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Global inline feedback banner
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  // Admin Video Recommendation & Sub-tab state
  const [activeVideo, setActiveVideo] = useState<VideoRecommendation | null>(null);
  const [videoFilter, setVideoFilter] = useState<string>('Semua');
  const [loggingVideo, setLoggingVideo] = useState(false);
  const [analisisSubTab, setAnalisisSubTab] = useState<'intervensi' | 'umum'>('intervensi');

  useEffect(() => {
    setWeightInput(String(member.weightKg));
  }, [member.weightKg]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) {
      if (timerSeconds <= 0) setTimerRunning(false);
      return;
    }
    const id = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerSeconds]);

  useEffect(() => {
    if (activeTab === 'coach') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeTab, member.coachMessages.length]);

  const totalExercises = member.workoutPlan.reduce((acc, d) => acc + d.exercises.length, 0);
  const completedCount = Object.values(member.completedExercises).filter(Boolean).length;
  const completionPercent = totalExercises > 0 ? (completedCount / totalExercises) * 100 : 0;

  const activeDayPlan =
    member.workoutPlan.find((d) => d.dayIndex === selectedDayIdx) || member.workoutPlan[0];

  const todayWeekDates = (() => {
    const now = new Date();
    const currentDay = now.getDay();
    const diffToMon = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMon);
    const shortDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
    return shortDays.map((label, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        index: i,
        short: label,
        dateNum: d.getDate(),
      };
    });
  })();

  function notifySuccess(msg: string) {
    setBannerError(null);
    setBannerSuccess(msg);
    setTimeout(() => setBannerSuccess(null), 3500);
  }

  async function handleLogVideoActivity(vid: VideoRecommendation) {
    setBannerError(null);
    setLoggingVideo(true);
    try {
      const res = await api.logActivity(token, {
        type: vid.category.includes('Kardio') ? 'HIIT' : 'Mobilitas',
        title: vid.title,
        durationMinutes: vid.durationMinutes,
        caloriesBurned: vid.estimatedCalories,
        rpe: 6,
        source: 'video',
        notes: `Menyelesaikan video rekomendasi Coach (${vid.targetBodyPart})`,
      });
      onMemberUpdated(res.member);
      setActiveVideo(null);
      notifySuccess(`Aktivitas video dicatat (+${vid.estimatedCalories} kkal terbakar).`);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal mencatat sesi video ke pelacak kalori.');
    } finally {
      setLoggingVideo(false);
    }
  }

  async function handleToggleExercise(exerciseId: string) {
    setBannerError(null);
    try {
      const res = await api.toggleExercise(token, exerciseId);
      onMemberUpdated(res.member);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menyimpan status latihan.');
    }
  }

  async function handleWeightSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBannerError(null);
    setSavingWeight(true);
    try {
      const res = await api.logWeight(token, Number(weightInput), weightNote);
      onMemberUpdated(res.member);
      setWeightNote('');
      notifySuccess('Berat badan & target kalori berhasil diperbarui.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menyimpan berat badan.');
    } finally {
      setSavingWeight(false);
    }
  }

  async function handleOpenInbox() {
    setShowEmailModal(true);
    setLoadingInbox(true);
    try {
      const res = await api.getEmailInbox(token);
      setInboxEmails(res.emails);
    } catch {
      setInboxEmails([]);
    } finally {
      setLoadingInbox(false);
    }
  }

  async function handleAdaptProgram(e: React.FormEvent) {
    e.preventDefault();
    setBannerError(null);
    setAdaptingProgram(true);
    try {
      const res = await api.regenerateProgram(token, adaptEquipment, adaptNote);
      onMemberUpdated(res.member);
      setShowAdaptSheet(false);
      setAdaptNote('');
      notifySuccess('Program latihan & nutrisi baru telah disesuaikan oleh Virtual Coach.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menyesuaikan program dengan AI Coach.');
    } finally {
      setAdaptingProgram(false);
    }
  }

  async function handlePhotoSelected(file: File | undefined) {
    if (!file) return;
    setBannerError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setBannerError('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    try {
      const compressed = await compressImageForUpload(file);
      setPreparedPhoto(compressed);
      setSelectedFilePreview(compressed.thumbnailDataUrl || `data:image/jpeg;base64,${compressed.base64}`);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal memproses foto.');
    }
  }

  async function handleRunPhotoAnalysis(e: React.FormEvent) {
    e.preventDefault();
    if (!preparedPhoto) {
      setBannerError('Pilih atau ambil foto terlebih dahulu sebelum memulai analisis.');
      return;
    }
    setBannerError(null);
    setAnalyzingPhoto(true);
    try {
      const res = await api.analyzePhoto(token, {
        imageBase64: preparedPhoto.base64,
        mimeType: preparedPhoto.mimeType,
        mode: analysisMode,
        userNote: photoNote,
        thumbnailDataUrl: preparedPhoto.thumbnailDataUrl,
      });
      onMemberUpdated(res.member);
      setActiveAnalysis(res.analysis);
      setPhotoNote('');
      setPreparedPhoto(null);
      setSelectedFilePreview(null);
      notifySuccess('Analisis foto selesai dan tersimpan ke riwayat member Anda.');
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal menganalisis foto.');
    } finally {
      setAnalyzingPhoto(false);
    }
  }

  async function handleSendChat(textOverride?: string) {
    const msg = (textOverride ?? chatInput).trim();
    if (!msg || sendingChat) return;
    setBannerError(null);
    setSendingChat(true);
    if (!textOverride) setChatInput('');
    try {
      const res = await api.sendCoachChat(token, msg);
      onMemberUpdated(res.member);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal mengirim pesan ke Virtual Coach.');
    } finally {
      setSendingChat(false);
    }
  }

  async function handleWellnessUpdate(nextHydration: number, nextSteps: number) {
    setBannerError(null);
    setSavingWellness(true);
    try {
      const res = await api.updateWellness(token, {
        hydrationMl: Math.max(0, Math.min(8000, Math.round(nextHydration))),
        stepsToday: Math.max(0, Math.min(50000, Math.round(nextSteps))),
      });
      onMemberUpdated(res.member);
    } catch (err: any) {
      setBannerError(err?.message || 'Gagal memperbarui tracker hidrasi & langkah.');
    } finally {
      setSavingWellness(false);
    }
  }

  function toggleVoiceSpeak(id: string, text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setBannerError('Peramban Anda belum mendukung pemutaran suara (Web Speech API).');
      return;
    }
    window.speechSynthesis.cancel();
    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = 1.0;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  }

  function handleExportSchedule() {
    const lines: string[] = [
      `JADWAL LATIHAN & NUTRISI — ${member.name.toUpperCase()}`,
      `Paket: ${member.planName} | Tujuan: ${member.goal} | Level: ${member.level}`,
      `Target Harian: ${member.dailyCalories} kkal (P ${member.proteinTargetG}g / K ${member.carbsTargetG}g / L ${member.fatTargetG}g)`,
      `Diekspor pada: ${new Date().toLocaleDateString('id-ID')}`,
      '',
      '=== PROGRAM LATIHAN MINGGUAN ===',
    ];
    for (const day of member.workoutPlan) {
      lines.push(`\n[${day.dayLabel}] ${day.focusTitle} (~${day.estimatedMinutes} menit)`);
      for (const ex of day.exercises) {
        lines.push(`- ${ex.name}: ${ex.sets} x ${ex.reps} (${ex.rpe}, rest ${ex.restSeconds}s) | ${ex.cue}`);
      }
    }
    lines.push('', '=== PANDUAN MENU HARIAN ===');
    for (const meal of member.mealPlan) {
      lines.push(
        `- ${meal.slot}: ${meal.title} (${meal.calories} kkal | P ${meal.proteinG}g, K ${meal.carbsG}g, L ${meal.fatG}g) — ${meal.notes}`,
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug = member.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'member';
    a.href = url;
    a.download = `jadwal-latihan-${safeSlug}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notifySuccess('Jadwal latihan & panduan menu berhasil diunduh (.txt).');
  }

  const parsedRmWeight = Math.max(0, Number(oneRmWeight) || 0);
  const parsedRmReps = Math.max(1, Math.min(30, Math.round(Number(oneRmReps) || 1)));
  const estimatedOneRm =
    parsedRmWeight > 0
      ? parsedRmReps === 1
        ? parsedRmWeight
        : Math.round(parsedRmWeight * (1 + parsedRmReps / 30) * 10) / 10
      : 0;
  const strengthZoneKg = Math.round(estimatedOneRm * 0.9 * 2) / 2;
  const hypertrophyZoneKg = Math.round(estimatedOneRm * 0.8 * 2) / 2;
  const volumeZoneKg = Math.round(estimatedOneRm * 0.7 * 2) / 2;
  const nextProgressionKg = parsedRmWeight > 0 ? Math.round((parsedRmWeight + 2.5) * 2) / 2 : 0;

  const hydrationMl = member.hydrationMl ?? 0;
  const hydrationTargetMl = member.hydrationTargetMl || 2500;
  const hydrationPct = Math.min(100, (hydrationMl / hydrationTargetMl) * 100);
  const stepsToday = member.stepsToday ?? 0;
  const stepsTarget = member.stepsTarget || 8000;
  const stepsPct = Math.min(100, (stepsToday / stepsTarget) * 100);

  return (
    <div className="space-y-6 pb-24 md:pb-12 pt-2">
      {/* Status Feedback Banners */}
      {bannerError && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between gap-3">
          <span>{bannerError}</span>
          <button
            type="button"
            onClick={() => setBannerError(null)}
            className="p-1 text-red-600 cursor-pointer"
            aria-label="Tutup pesan error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {bannerSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3">
          <span>{bannerSuccess}</span>
          <button
            type="button"
            onClick={() => setBannerSuccess(null)}
            className="p-1 text-emerald-600 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ==================== TAB 1: DASHBOARD ==================== */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Member Hero Card */}
          <div className="bg-slate-950 text-white rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <p className="text-xs text-orange-400 font-medium">
                {member.planName} · {member.goal}
                {member.isDemo ? ' · Mode Demo' : ''}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Halo, {member.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 tabular-nums">
                Aktif hingga {new Date(member.expiresAt).toLocaleDateString('id-ID')} · Berat saat ini{' '}
                {member.weightKg} kg (Target {member.targetWeightKg} kg)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenInbox}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Mail className="w-4 h-4 text-orange-400" />
                <span>Kotak Email</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('aktivitas')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Flame className="w-4 h-4 text-orange-400" />
                <span>Lacak Kalori</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('analisis')}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Foto Intervensi</span>
              </button>
            </div>
          </div>

          {/* Direct 1-on-1 Admin Coach Note */}
          {member.adminCoachNote && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-orange-700">
                  Catatan Pendampingan Langsung 1-on-1 · Coach Raka
                  {member.adminCoachNoteUpdatedAt
                    ? ` · ${new Date(member.adminCoachNoteUpdatedAt).toLocaleDateString('id-ID')}`
                    : ''}
                </p>
                <p className="text-sm text-slate-900 leading-relaxed">{member.adminCoachNote}</p>
              </div>
              <button
                type="button"
                onClick={() => onChangeTab('coach')}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                Balas Coach
              </button>
            </div>
          )}

          {/* 2-col Mobile / 4-col Desktop Metric Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <ProgressRing
              percent={completionPercent}
              label="Latihan Minggu Ini"
              valueText={`${completedCount}/${totalExercises}`}
              subText="Item gerakan selesai"
            />
            <ProgressRing
              percent={Math.min(100, (member.proteinTargetG / 200) * 100)}
              label="Target Kalori Harian"
              valueText={`${member.dailyCalories} kkal`}
              subText={`Protein ${member.proteinTargetG}g / hari`}
            />
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-center">
              <p className="text-xs text-slate-500">Pembagian Makro</p>
              <p className="font-display text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                P {member.proteinTargetG}g · K {member.carbsTargetG}g
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                Lemak {member.fatTargetG}g · Serat 28g+
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-center">
              <p className="text-xs text-slate-500">Analisis Foto Tersimpan</p>
              <p className="font-display text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                {member.photoAnalyses.length} Laporan
              </p>
              <p className="text-[11px] text-slate-500">Postur, teknik & nutrisi</p>
            </div>
          </div>

          {/* Horizontal Date Scroller + Today's Session & Weight Check-In */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Jadwal Mingguan Anda
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pilih hari untuk melihat fokus sesi dan langsung mulai latihan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeTab('latihan')}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>Buka Penuh</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Horizontal Date Scroller (Pattern 4A) */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {todayWeekDates.map((d) => {
                  const active = selectedDayIdx === d.index;
                  return (
                    <button
                      key={d.index}
                      type="button"
                      onClick={() => setSelectedDayIdx(d.index)}
                      className={`min-w-[54px] min-h-[56px] px-3 py-2 rounded-full flex flex-col items-center justify-center text-xs transition-colors shrink-0 cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white font-semibold'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <span className="text-[10px] opacity-80">{d.short}</span>
                      <span className="font-mono text-sm tabular-nums mt-0.5">{d.dateNum}</span>
                    </button>
                  );
                })}
              </div>

              {activeDayPlan && (
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-orange-600 font-semibold">
                        {activeDayPlan.dayLabel} · {activeDayPlan.estimatedMinutes} menit
                      </p>
                      <h3 className="font-display font-bold text-base text-slate-900">
                        {activeDayPlan.focusTitle}
                      </h3>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {activeDayPlan.exercises.map((ex) => {
                      const done = Boolean(member.completedExercises[ex.id]);
                      return (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => handleToggleExercise(ex.id)}
                          className="w-full min-h-[58px] py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-xl px-2 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
                                done
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-slate-50 border-slate-300 text-slate-400'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`font-semibold text-sm truncate ${
                                  done ? 'line-through text-slate-400' : 'text-slate-900'
                                }`}
                              >
                                {ex.name}
                              </p>
                              <p className="text-xs text-slate-500 tabular-nums">
                                {ex.sets} × {ex.reps} · {ex.rpe}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Weight Check-in & Trend */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Check-In Berat Badan
                  </h2>
                  <p className="text-xs text-slate-500">
                    Target kalori menyesuaikan otomatis saat berat diperbarui
                  </p>
                </div>
                <Scale className="w-5 h-5 text-slate-400" />
              </div>

              <form onSubmit={handleWeightSubmit} className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    step="0.1"
                    min={35}
                    max={250}
                    required
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="col-span-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                    aria-label="Berat badan kg"
                  />
                  <input
                    type="text"
                    value={weightNote}
                    onChange={(e) => setWeightNote(e.target.value)}
                    placeholder="Catatan singkat (opsional)"
                    className="col-span-2 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingWeight}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingWeight ? 'Menyimpan...' : 'Catat Berat Badan Hari Ini'}
                </button>
              </form>

              {/* Weight Trend SVG Chart */}
              {member.weightHistory.length >= 2 && (() => {
                const recent = member.weightHistory.slice(-8);
                const weights = recent.map((w) => w.weightKg);
                const minW = Math.min(...weights) - 0.8;
                const maxW = Math.max(...weights) + 0.8;
                const range = Math.max(0.5, maxW - minW);
                const width = 280;
                const height = 76;
                const points = recent
                  .map((w, idx) => {
                    const x = recent.length === 1 ? width / 2 : (idx / (recent.length - 1)) * (width - 20) + 10;
                    const y = height - 10 - ((w.weightKg - minW) / range) * (height - 22);
                    return { x, y, weightKg: w.weightKg, date: w.date };
                  });
                const polylinePoints = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
                const delta = Math.round((recent[recent.length - 1].weightKg - recent[0].weightKg) * 10) / 10;
                return (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">Grafik Tren Berat</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          delta <= 0 ? 'text-emerald-700' : 'text-orange-600'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta} kg ({recent.length} catatan)
                      </span>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-2.5">
                      <svg
                        viewBox={`0 0 ${width} ${height}`}
                        className="w-full h-20 overflow-visible"
                        aria-label="Grafik tren berat badan"
                      >
                        <polyline
                          fill="none"
                          stroke="#EA580C"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polylinePoints}
                        />
                        {points.map((p, idx) => (
                          <g key={idx}>
                            <circle cx={p.x} cy={p.y} r="3.5" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.5" />
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700">Riwayat Check-In Terbaru</p>
                <div className="divide-y divide-slate-100 max-h-48 overflow-y-auto">
                  {[...member.weightHistory].reverse().slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="py-2.5 flex items-center justify-between text-xs gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-slate-500 tabular-nums">{entry.date}</p>
                        {entry.note && <p className="text-slate-600 truncate">{entry.note}</p>}
                      </div>
                      <span className="font-display font-bold text-sm text-slate-900 tabular-nums shrink-0">
                        {entry.weightKg} kg
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Daily Hydration & Steps Tracker */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Pelacak Hidrasi Harian
                    </h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Target {hydrationTargetMl.toLocaleString('id-ID')} ml · Terpenuhi{' '}
                      {Math.round(hydrationPct)}%
                    </p>
                  </div>
                </div>
                <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {hydrationMl.toLocaleString('id-ID')} ml
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-sky-600 rounded-full transition-all duration-300"
                  style={{ width: `${hydrationPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={savingWellness || hydrationMl <= 0}
                  onClick={() => handleWellnessUpdate(hydrationMl - 250, stepsToday)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-800 text-xs font-semibold tabular-nums cursor-pointer"
                >
                  -250 ml
                </button>
                <button
                  type="button"
                  disabled={savingWellness}
                  onClick={() => handleWellnessUpdate(hydrationMl + 250, stepsToday)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold tabular-nums cursor-pointer"
                >
                  +250 ml
                </button>
                <button
                  type="button"
                  disabled={savingWellness}
                  onClick={() => handleWellnessUpdate(hydrationMl + 500, stepsToday)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-semibold tabular-nums cursor-pointer"
                >
                  +500 ml
                </button>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                    <Footprints className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Langkah & NEAT Harian
                    </h3>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Target {stepsTarget.toLocaleString('id-ID')} langkah ·{' '}
                      {Math.round(stepsPct)}%
                    </p>
                  </div>
                </div>
                <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  {stepsToday.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                  style={{ width: `${stepsPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={savingWellness}
                  onClick={() => handleWellnessUpdate(hydrationMl, stepsToday + 1000)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold tabular-nums cursor-pointer"
                >
                  +1.000
                </button>
                <button
                  type="button"
                  disabled={savingWellness}
                  onClick={() => handleWellnessUpdate(hydrationMl, stepsToday + 2500)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-semibold tabular-nums cursor-pointer"
                >
                  +2.500
                </button>
                <button
                  type="button"
                  disabled={savingWellness || stepsToday <= 0}
                  onClick={() => handleWellnessUpdate(hydrationMl, 0)}
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: LATIHAN & NUTRISI ==================== */}
      {activeTab === 'latihan' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6">
            <div>
              <p className="text-xs font-medium text-orange-600">Program Personal Aktif</p>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Latihan, Rest Timer & Nutrisi
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Tandai gerakan yang selesai atau sesuaikan program dengan peralatan Anda.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleExportSchedule}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor Jadwal</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAdaptSheet(true)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Sesuaikan Program AI Coach</span>
              </button>
            </div>
          </div>

          {/* Built-in Gym Rest Timer Bar */}
          <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Timer className="w-5 h-5 text-orange-400" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Rest Timer Antar Set</p>
                <p className="font-mono text-2xl font-bold tabular-nums">
                  {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:
                  {String(timerSeconds % 60).padStart(2, '0')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setTimerSeconds(sec);
                    setTimerRunning(true);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-mono tabular-nums cursor-pointer"
                >
                  {sec}s
                </button>
              ))}
              {timerSeconds > 0 && (
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{timerRunning ? 'Jeda' : 'Lanjut'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Workout Split */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {member.workoutPlan.map((day) => (
                  <button
                    key={day.dayIndex}
                    type="button"
                    onClick={() => setSelectedDayIdx(day.dayIndex)}
                    className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedDayIdx === day.dayIndex
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {day.dayLabel}
                  </button>
                ))}
              </div>

              {activeDayPlan && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {activeDayPlan.focusTitle}
                      </h2>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Estimasi durasi: {activeDayPlan.estimatedMinutes} menit ·{' '}
                        {activeDayPlan.exercises.length} gerakan beban
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const totalSetsEst = activeDayPlan.exercises.length * 3;
                          const estTonase = Math.round(member.weightKg * 48);
                          const res = await api.logActivity(token, {
                            type: 'Latihan Beban',
                            title: `${activeDayPlan.dayLabel}: ${activeDayPlan.focusTitle}`,
                            durationMinutes: activeDayPlan.estimatedMinutes || 45,
                            rpe: 8,
                            totalSets: totalSetsEst,
                            totalVolumeKg: estTonase,
                            topExercise: activeDayPlan.exercises[0]?.name,
                            notes: `Selesai ${activeDayPlan.exercises.length} gerakan sesi ${activeDayPlan.dayLabel}`,
                            source: 'manual',
                          });
                          onMemberUpdated(res.member);
                          notifySuccess(
                            `Sesi "${activeDayPlan.focusTitle}" dicatat (+${res.activity.caloriesBurned} kkal · ${estTonase.toLocaleString('id-ID')} kg tonase).`,
                          );
                        } catch (err: any) {
                          setBannerError(err?.message || 'Gagal mencatat sesi latihan beban.');
                        }
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Dumbbell className="w-3.5 h-3.5 text-orange-400" />
                      <span>Catat Sesi ke Pelacak</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {activeDayPlan.exercises.map((ex) => {
                      const done = Boolean(member.completedExercises[ex.id]);
                      return (
                        <div
                          key={ex.id}
                          className={`p-4 rounded-2xl border transition-colors ${
                            done
                              ? 'bg-emerald-50/50 border-emerald-200'
                              : 'bg-slate-50/70 border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => handleToggleExercise(ex.id)}
                              className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                            >
                              <div
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                                  done
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'bg-white border-slate-300 text-transparent'
                                }`}
                              >
                                <Check className="w-4 h-4" />
                              </div>
                              <div className="space-y-1">
                                <p
                                  className={`font-display font-bold text-sm ${
                                    done ? 'line-through text-slate-500' : 'text-slate-900'
                                  }`}
                                >
                                  {ex.name}
                                </p>
                                <p className="text-xs text-slate-600 tabular-nums">
                                  {ex.sets} × {ex.reps} · {ex.rpe} · Istirahat {ex.restSeconds}s
                                </p>
                                <p className="text-xs text-slate-500 leading-relaxed">{ex.cue}</p>
                              </div>
                            </button>

                            {ex.restSeconds > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTimerSeconds(ex.restSeconds);
                                  setTimerRunning(true);
                                }}
                                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-xs font-mono text-slate-700 shrink-0 cursor-pointer"
                              >
                                {ex.restSeconds}s
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Daily Meal Plan */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Panduan Menu Harian
                  </h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Target {member.dailyCalories} kkal · P {member.proteinTargetG}g · K{' '}
                    {member.carbsTargetG}g · L {member.fatTargetG}g
                  </p>
                </div>
                <Utensils className="w-5 h-5 text-slate-400" />
              </div>

              <div className="space-y-3">
                {member.mealPlan.map((meal) => (
                  <div
                    key={meal.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-medium text-orange-600">{meal.slot}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {meal.calories} kkal
                      </span>
                    </div>
                    <p className="font-display font-bold text-sm text-slate-900">{meal.title}</p>
                    <p className="text-xs font-mono text-slate-600 tabular-nums">
                      P {meal.proteinG}g · K {meal.carbsG}g · L {meal.fatG}g
                    </p>
                    <p className="text-xs text-slate-500 leading-relaxed">{meal.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 1RM & Progressive Overload Calculator */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Kalkulator 1RM & Progresi Beban Otomatis
                  </h2>
                  <p className="text-xs text-slate-500">
                    Hitung estimasi 1-Rep Max (rumus Epley) dan zona beban latihan minggu berikutnya
                  </p>
                </div>
              </div>
              {estimatedOneRm > 0 && (
                <div className="text-left sm:text-right">
                  <p className="text-[11px] text-slate-500">Target Progresi Berikutnya</p>
                  <p className="font-mono text-sm font-bold text-orange-600 tabular-nums">
                    {nextProgressionKg} kg × {parsedRmReps} rep
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Gerakan Utama</label>
                <input
                  type="text"
                  value={oneRmExercise}
                  onChange={(e) => setOneRmExercise(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Beban Terangkat (kg)</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step="0.5"
                  value={oneRmWeight}
                  onChange={(e) => setOneRmWeight(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">Repetisi Bersih (1-30)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={oneRmReps}
                  onChange={(e) => setOneRmReps(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-4 rounded-2xl bg-slate-950 text-white">
                <p className="text-[11px] text-slate-400 truncate">Estimasi 1RM ({oneRmExercise || 'Latihan'})</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-1">
                  {estimatedOneRm} kg
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] text-slate-500">Zona Strength (90% · 3-4 rep)</p>
                <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-1">
                  {strengthZoneKg} kg
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] text-slate-500">Zona Hipertrofi (80% · 6-8 rep)</p>
                <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-1">
                  {hypertrophyZoneKg} kg
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="text-[11px] text-slate-500">Zona Volume (70% · 10-12 rep)</p>
                <p className="font-display text-xl font-bold text-slate-900 tabular-nums mt-1">
                  {volumeZoneKg} kg
                </p>
              </div>
            </div>
          </div>

          {/* Personally Assigned Videos by Coach/Admin (1-on-1) */}
          {(member.assignedVideos?.length || 0) > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-3xl p-5 sm:p-6 space-y-3">
              <div>
                <p className="text-xs font-bold text-orange-700">
                  Pendampingan Pribadi 1-on-1
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Video Khusus Direkomendasikan Coach untuk Anda
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {member.assignedVideos?.map((av) => {
                  const fullVideo = videoRecommendations.find((v) => v.id === av.videoId);
                  return (
                    <div
                      key={av.id}
                      className="p-4 rounded-2xl bg-white border border-orange-200 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <p className="text-[11px] font-semibold text-orange-600">
                          {av.category} · {av.targetBodyPart}
                        </p>
                        <p className="font-display font-bold text-sm text-slate-900">{av.title}</p>
                        <p className="text-xs text-slate-600">{av.coachNote}</p>
                      </div>
                      {fullVideo && (
                        <button
                          type="button"
                          onClick={() => setActiveVideo(fullVideo)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Video className="w-4 h-4" />
                          <span>Putar Video Tugas Coach</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Admin / Coach Video Recommendations Library */}
          {videoRecommendations.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-orange-600">
                    Pustaka Rekomendasi Admin &amp; Coach
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                    Video Latihan &amp; Koreksi Terkurasi
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Semua',
                    'Hipertrofi',
                    'Rehabilitasi Sendi',
                    'Mobilitas & Intervensi',
                    'Core & Stabilitas',
                    'Kardio & Fat Loss',
                  ].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setVideoFilter(cat)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                        videoFilter === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {videoRecommendations
                  .filter((v) => videoFilter === 'Semua' || v.category === videoFilter)
                  .map((vid) => (
                    <div
                      key={vid.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className="text-orange-600">{vid.category}</span>
                          {vid.featured && (
                            <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                              Unggulan
                            </span>
                          )}
                        </div>
                        <h3 className="font-display font-bold text-sm text-slate-900 leading-snug">
                          {vid.title}
                        </h3>
                        <p className="text-xs text-slate-600 line-clamp-2">{vid.coachCue}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums pt-1">
                          {vid.targetBodyPart} · {vid.durationMinutes} mnt · ~{vid.estimatedCalories}{' '}
                          kkal · {vid.level}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveVideo(vid)}
                        className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Video className="w-4 h-4 text-orange-400" />
                        <span>Putar Video &amp; Catat Kalori</span>
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2B: AKTIVITAS & PELACAK KALORI (STRAVA STYLE) ==================== */}
      {activeTab === 'aktivitas' && (
        <StravaActivityHub
          token={token}
          member={member}
          onMemberUpdated={onMemberUpdated}
        />
      )}

      {/* ==================== TAB 3: INTERVENSI & ANALISIS FOTO AI ==================== */}
      {activeTab === 'analisis' && (
        <div className="space-y-5">
          {/* Sub-tab Switcher: Specific/Other Body Parts Upload vs General Form/Meal Photo */}
          <div className="inline-grid grid-cols-2 p-1 rounded-2xl bg-slate-200/80 gap-1 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setAnalisisSubTab('intervensi')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                analisisSubTab === 'intervensi'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bagian Tertentu &amp; Lainnya
            </button>
            <button
              type="button"
              onClick={() => setAnalisisSubTab('umum')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                analisisSubTab === 'umum'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Teknik Gerak &amp; Foto Makanan
            </button>
          </div>

          {analisisSubTab === 'intervensi' ? (
            <BodyInterventionPanel
              token={token}
              member={member}
              videoRecommendations={videoRecommendations}
              compressImage={compressImageForUpload}
              onMemberUpdated={onMemberUpdated}
              onPlayVideo={(vid) => setActiveVideo(vid)}
              speakingId={speakingId}
              onToggleSpeak={toggleVoiceSpeak}
            />
          ) : (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Upload & Controls */}
              <form onSubmit={handleRunPhotoAnalysis} className="lg:col-span-5 space-y-5">
                <div>
                  <p className="text-xs font-medium text-orange-600">
                    Evaluasi Visual Trainer Virtual
                  </p>
                  <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
                    Unggah Foto untuk Analisis
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Kirim foto postur, teknik gerakan latihan, atau makanan Anda untuk evaluasi
                    mendalam dari Virtual Coach.
                  </p>
                </div>

                {/* Mode selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Pilih Jenis Analisis
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'posture', label: 'Postur Tubuh' },
                        { id: 'form', label: 'Teknik Gerak' },
                        { id: 'meal', label: 'Foto Makanan' },
                      ] as { id: PhotoAnalysisMode; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setAnalysisMode(m.id)}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          analysisMode === m.id
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Upload Dropzone + Mobile Camera/Gallery Actions */}
                <div className="space-y-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
                  />
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handlePhotoSelected(e.target.files?.[0])}
                  />

                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handlePhotoSelected(e.dataTransfer.files?.[0]);
                    }}
                    className="border-2 border-dashed border-slate-300 rounded-2xl p-4 bg-slate-50/70 text-center space-y-3"
                  >
                    {selectedFilePreview ? (
                      <div className="space-y-3">
                        <img
                          src={selectedFilePreview}
                          alt="Pratinjau foto untuk analisis"
                          className="w-full max-h-60 object-contain rounded-xl mx-auto bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFilePreview(null);
                            setPreparedPhoto(null);
                          }}
                          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          Ganti Foto Lain
                        </button>
                      </div>
                    ) : (
                      <div className="py-4 space-y-2">
                        <Upload className="w-7 h-7 text-slate-400 mx-auto" />
                        <p className="text-xs sm:text-sm font-medium text-slate-700">
                          Tarik foto ke sini atau pilih melalui tombol di bawah
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Format JPG, PNG, atau WebP · Dikompresi otomatis
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Pilih Galeri</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Buka Kamera</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Catatan / Keluhan Tambahan (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    value={photoNote}
                    onChange={(e) => setPhotoNote(e.target.value)}
                    placeholder={
                      analysisMode === 'posture'
                        ? 'Contoh: Bahu kanan terasa lebih maju saat berdiri santai...'
                        : analysisMode === 'form'
                          ? 'Contoh: Squat set ke-3 beban 60 kg, punggung bawah terasa tegang...'
                          : 'Contoh: Makan siang nasi 150g + ayam panggang + sambal...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={analyzingPhoto || !preparedPhoto}
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Activity className="w-4 h-4" />
                  <span>
                    {analyzingPhoto ? 'Coach Sedang Menganalisis Foto...' : 'Mulai Analisis Foto AI'}
                  </span>
                </button>
              </form>

              {/* Analysis Report Viewer */}
              <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                {activeAnalysis ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                      <div className="space-y-1.5">
                        <p className="text-xs text-slate-500">
                          {activeAnalysis.modeLabel} ·{' '}
                          {new Date(activeAnalysis.createdAt).toLocaleString('id-ID')}
                        </p>
                        <h2 className="font-display text-xl font-bold text-slate-900">
                          {activeAnalysis.title}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                          <p className="text-xs font-semibold text-orange-600">
                            {activeAnalysis.assessmentLabel}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              toggleVoiceSpeak(
                                `analysis-${activeAnalysis.id}`,
                                `${activeAnalysis.title}. ${activeAnalysis.assessmentLabel}. ${activeAnalysis.summary}. Fokus perbaikan: ${activeAnalysis.corrections.join('. ')}`,
                              )
                            }
                            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            {speakingId === `analysis-${activeAnalysis.id}` ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5 text-orange-600" />
                                <span>Hentikan Suara</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-orange-600" />
                                <span>Dengarkan Ringkasan</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      {activeAnalysis.imagePreviewDataUrl && (
                        <img
                          src={activeAnalysis.imagePreviewDataUrl}
                          alt={activeAnalysis.title}
                          className="w-20 h-20 object-cover rounded-xl border border-slate-200 shrink-0"
                        />
                      )}
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      {activeAnalysis.summary}
                    </p>

                    {/* Metrics */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {activeAnalysis.metrics.map((m, idx) => (
                        <div
                          key={idx}
                          className="bg-white border border-slate-200 rounded-xl p-3"
                        >
                          <p className="text-[11px] text-slate-500 truncate">{m.label}</p>
                          <p className="font-display font-bold text-sm text-slate-900 tabular-nums mt-0.5">
                            {m.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                        <p className="text-xs font-bold text-emerald-700">Poin Positif</p>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                          {activeAnalysis.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                        <p className="text-xs font-bold text-orange-700">Area Perbaikan</p>
                        <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                          {activeAnalysis.corrections.map((c, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="font-mono text-xs text-orange-600 font-bold mt-0.5">
                                {i + 1}.
                              </span>
                              <span>{c}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                      <p className="text-xs font-bold text-slate-900">
                        Rekomendasi Tindakan & Latihan Korektif
                      </p>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                        {activeAnalysis.actionDrills.map((d, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Dumbbell className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                            <span>{d}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                        <span className="font-semibold text-slate-900">Catatan Nutrisi: </span>
                        {activeAnalysis.nutritionTip}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center space-y-2.5">
                    <Camera className="w-8 h-8 text-slate-400 mx-auto" />
                    <p className="font-display font-bold text-base text-slate-900">
                      Belum Ada Foto yang Dianalisis
                    </p>
                    <p className="text-sm text-slate-600 max-w-md mx-auto">
                      Unggah foto postur, gerakan gym, atau makanan di panel sebelah untuk melihat
                      evaluasi profesional lengkap dari Virtual Coach.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Saved History List */}
          {member.photoAnalyses.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Riwayat Analisis Foto ({member.photoAnalyses.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {member.photoAnalyses.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveAnalysis(item)}
                    className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      activeAnalysis?.id === item.id
                        ? 'border-orange-600 bg-orange-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    {item.imagePreviewDataUrl ? (
                      <img
                        src={item.imagePreviewDataUrl}
                        alt={item.title}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                        <Camera className="w-5 h-5 text-slate-500" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 truncate">{item.modeLabel}</p>
                      <p className="font-display font-bold text-sm text-slate-900 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                        {new Date(item.createdAt).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: VIRTUAL COACH CHAT ==================== */}
      {activeTab === 'coach' && (
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col h-[calc(100vh-13rem)] min-h-[500px]">
          <div className="px-5 py-4 bg-slate-950 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-orange-600 flex items-center justify-center font-display font-bold text-sm shrink-0">
                RP
              </div>
              <div>
                <h1 className="font-display font-bold text-sm sm:text-base">
                  Virtual Coach Raka Pratama, CSCS
                </h1>
                <p className="text-xs text-slate-300">
                  Terhubung dengan profil, target {member.dailyCalories} kkal & riwayat foto Anda
                </p>
              </div>
            </div>
            <MessageSquare className="w-5 h-5 text-orange-400 shrink-0 hidden sm:block" />
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-slate-50">
            {member.coachMessages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-slate-900 text-white rounded-br-sm'
                        : msg.isDirectAdmin
                          ? 'bg-orange-50 border border-orange-200 text-slate-900 rounded-bl-sm'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {!isUser && msg.isDirectAdmin && (
                      <p className="text-[10px] font-bold text-orange-700 mb-1">
                        {msg.authorLabel || 'Pendampingan Langsung Coach'}
                      </p>
                    )}
                    <p>{msg.text}</p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <p className="text-[10px] tabular-nums text-slate-400">
                        {new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {!isUser && (
                        <button
                          type="button"
                          onClick={() => toggleVoiceSpeak(`chat-${msg.id}`, msg.text)}
                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {speakingId === `chat-${msg.id}` ? (
                            <>
                              <VolumeX className="w-3 h-3 text-orange-600" />
                              <span>Berhenti</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3 text-orange-600" />
                              <span>Dengarkan</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {sendingChat && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-500">
                  Coach Raka sedang mengetik saran...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Suggested Prompts + Input Bar */}
          <div className="p-3 sm:p-4 bg-white border-t border-slate-200 space-y-2.5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {[
                'Berikan alternatif pengganti squat jika lutut pegal',
                'Menu makan malam tinggi protein di bawah 500 kkal',
                'Cara meningkatkan beban bench press minggu ini',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSendChat(prompt)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tanya Coach tentang latihan, nutrisi, atau pemulihan..."
                className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              <button
                type="submit"
                disabled={sendingChat || !chatInput.trim()}
                className="min-h-[46px] min-w-[46px] px-4 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white flex items-center justify-center cursor-pointer shrink-0"
                aria-label="Kirim pesan ke Coach"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADAPT PROGRAM AI ==================== */}
      {showAdaptSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setShowAdaptSheet(false)}
        >
          <form
            onSubmit={handleAdaptProgram}
            className="w-full md:max-w-md bg-white rounded-t-3xl md:rounded-3xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto md:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Sesuaikan Program dengan AI Coach
              </h3>
              <button
                type="button"
                onClick={() => setShowAdaptSheet(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Ketersediaan Alat
              </label>
              <div className="grid grid-cols-1 gap-2">
                {['Gym Lengkap', 'Dumbbell Rumahan', 'Bodyweight Tanpa Alat'].map((eq) => (
                  <button
                    key={eq}
                    type="button"
                    onClick={() => setAdaptEquipment(eq)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-left text-sm font-medium cursor-pointer ${
                      adaptEquipment === eq
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {eq}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Fokus Khusus / Catatan Cedera (Opsional)
              </label>
              <textarea
                rows={3}
                value={adaptNote}
                onChange={(e) => setAdaptNote(e.target.value)}
                placeholder="Contoh: Fokus otot punggung & bahu, hindari lompatan karena lutut sensitif"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <button
              type="submit"
              disabled={adaptingProgram}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold text-sm cursor-pointer"
            >
              {adaptingProgram ? 'Menyusun Program Baru...' : 'Buat Program & Menu Baru'}
            </button>
          </form>
        </div>
      )}

      {/* ==================== MODAL: EMAIL ACCESS INBOX ==================== */}
      {showEmailModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
          onClick={() => setShowEmailModal(false)}
        >
          <div
            className="w-full md:max-w-lg bg-white rounded-t-3xl md:rounded-3xl p-6 space-y-4 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto md:hidden" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Kotak Email Hak Akses
                </h3>
                <p className="text-xs text-slate-500">{member.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingInbox ? (
              <p className="text-sm text-slate-500 py-6 text-center">Memuat riwayat email...</p>
            ) : inboxEmails.length === 0 ? (
              <div className="p-5 rounded-2xl bg-slate-50 text-center text-sm text-slate-600">
                Belum ada riwayat email transaksi untuk akun ini.
              </div>
            ) : (
              <div className="space-y-3">
                {inboxEmails.map((em) => (
                  <div
                    key={em.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">{em.subject}</span>
                      <span className="text-[11px] text-slate-500 inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        {new Date(em.sentAt).toLocaleDateString('id-ID')}
                      </span>
                    </div>
                    <p className="font-mono text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-900">
                      Kode Akses: <strong>{em.accessCode}</strong>
                    </p>
                    <div className="text-xs text-slate-600 space-y-1">
                      {em.bodyLines.map((l, idx) => (
                        <p key={idx}>{l}</p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL: VIDEO REKOMENDASI PLAYER ==================== */}
      {activeVideo && (() => {
        const parsed = parseSafeVideoUrl(activeVideo.videoUrl);
        return (
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
            onClick={() => setActiveVideo(null)}
          >
            <div
              className="w-full md:max-w-2xl bg-white rounded-t-3xl md:rounded-3xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto md:hidden" />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-orange-600">
                    {activeVideo.category} · {activeVideo.targetBodyPart}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {activeVideo.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {parsed && (parsed.kind === 'youtube' || parsed.kind === 'vimeo') && parsed.embedUrl ? (
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950">
                  <iframe
                    src={parsed.embedUrl}
                    title={activeVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : parsed && parsed.kind === 'direct' && parsed.embedUrl ? (
                <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950">
                  <video src={parsed.embedUrl} controls className="w-full h-full" />
                </div>
              ) : parsed ? (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-700 space-y-2">
                  <p>Video ini menggunakan tautan eksternal terverifikasi:</p>
                  <a
                    href={parsed.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-orange-600 underline break-all"
                  >
                    Buka Tautan Video Latihan
                  </a>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700">
                  Tautan video tidak valid atau bukan protokol HTTPS yang aman.
                </div>
              )}

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs sm:text-sm text-slate-700">
                <p className="font-semibold text-slate-900">Catatan Eksekusi Coach:</p>
                <p>{activeVideo.coachCue}</p>
                <p className="text-xs text-slate-500 tabular-nums pt-1">
                  Durasi {activeVideo.durationMinutes} menit · Estimasi pembakaran ~
                  {activeVideo.estimatedCalories} kkal · Level {activeVideo.level}
                </p>
              </div>

              <button
                type="button"
                disabled={loggingVideo}
                onClick={() => handleLogVideoActivity(activeVideo)}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {loggingVideo
                    ? 'Mencatat ke Pelacak...'
                    : `Tandai Selesai & Catat +${activeVideo.estimatedCalories} kkal`}
                </span>
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
