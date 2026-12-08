import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Flame,
  Heart,
  MapPin,
  Pause,
  Play,
  Plus,
  Square,
  ThumbsUp,
  Trash2,
  Upload,
  Utensils,
} from 'lucide-react';
import { api } from '../lib/api';
import { parseGpxXml } from '../lib/videoUtils';
import { ActivityType, ClubLeaderboardEntry, PublicMemberProfile } from '../types/gym';

interface StravaActivityHubProps {
  token: string;
  member: PublicMemberProfile;
  onMemberUpdated: (member: PublicMemberProfile) => void;
}

const MET_VALUES: Record<ActivityType, number> = {
  'Latihan Beban': 6.2,
  HIIT: 8.8,
  Mobilitas: 3.0,
  Lari: 9.8,
  Bersepeda: 7.5,
  'Jalan Cepat': 4.3,
};

const ACTIVITY_TYPES: ActivityType[] = [
  'Latihan Beban',
  'HIIT',
  'Mobilitas',
  'Lari',
  'Bersepeda',
  'Jalan Cepat',
];

export function StravaActivityHub({
  token,
  member,
  onMemberUpdated,
}: StravaActivityHubProps) {
  // Live Strava-style workout stopwatch (defaults to Latihan Beban)
  const [liveType, setLiveType] = useState<ActivityType>('Latihan Beban');
  const [liveTitle, setLiveTitle] = useState('Sesi Latihan Beban · Upper / Lower');
  const [liveSets, setLiveSets] = useState('12');
  const [liveVolumeKg, setLiveVolumeKg] = useState('3200');
  const [liveRunning, setLiveRunning] = useState(false);
  const [liveSeconds, setLiveSeconds] = useState(0);
  const [savingLive, setSavingLive] = useState(false);

  // Manual & GPX Activity Log (defaults to Latihan Beban)
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualType, setManualType] = useState<ActivityType>('Latihan Beban');
  const [manualTitle, setManualTitle] = useState('');
  const [manualDuration, setManualDuration] = useState('50');
  const [manualDistance, setManualDistance] = useState('0');
  const [manualSets, setManualSets] = useState('16');
  const [manualVolumeKg, setManualVolumeKg] = useState('4200');
  const [manualTopExercise, setManualTopExercise] = useState('Barbell Bench Press 70 kg × 8');
  const [manualHr, setManualHr] = useState('134');
  const [manualRpe, setManualRpe] = useState('8');
  const [manualNote, setManualNote] = useState('');
  const [savingManual, setSavingManual] = useState(false);
  const gpxInputRef = useRef<HTMLInputElement>(null);

  // Calorie Intake Logger
  const [foodTitle, setFoodTitle] = useState('');
  const [foodCalories, setFoodCalories] = useState('');
  const [foodProtein, setFoodProtein] = useState('');
  const [savingFood, setSavingFood] = useState(false);

  // Club Leaderboard
  const [leaderboard, setLeaderboard] = useState<ClubLeaderboardEntry[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(true);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!liveRunning) return;
    const id = setInterval(() => {
      setLiveSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [liveRunning]);

  useEffect(() => {
    let active = true;
    setLoadingBoard(true);
    api
      .getClubLeaderboard(token)
      .then((res) => {
        if (active) {
          setLeaderboard(res.leaderboard);
          setLoadingBoard(false);
        }
      })
      .catch(() => {
        if (active) setLoadingBoard(false);
      });
    return () => {
      active = false;
    };
  }, [token, member.activities?.length]);

  function notify(msg: string) {
    setErrorMsg(null);
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  }

  const liveMet = MET_VALUES[liveType] || 6.2;
  const liveKcal = Math.max(
    0,
    Math.round((liveMet * 3.5 * member.weightKg * (liveSeconds / 60)) / 200),
  );
  const liveEstKm =
    liveType === 'Lari'
      ? Number(((liveSeconds / 3600) * 9.2).toFixed(2))
      : liveType === 'Bersepeda'
        ? Number(((liveSeconds / 3600) * 21.0).toFixed(2))
        : liveType === 'Jalan Cepat'
          ? Number(((liveSeconds / 3600) * 5.6).toFixed(2))
          : 0;

  async function handleSaveLiveSession() {
    if (liveSeconds < 10) {
      setErrorMsg('Jalankan pelacak minimal 10 detik sebelum menyimpan sesi.');
      return;
    }
    setLiveRunning(false);
    setSavingLive(true);
    setErrorMsg(null);
    try {
      const durationMinutes = Math.max(1, Math.round(liveSeconds / 60));
      const isLifting = liveType === 'Latihan Beban';
      const res = await api.logActivity(token, {
        type: liveType,
        title: liveTitle.trim() || `${liveType} Sesi Langsung`,
        durationMinutes,
        distanceKm: liveEstKm,
        caloriesBurned: Math.max(5, liveKcal),
        rpe: isLifting ? 8 : 7,
        totalVolumeKg: isLifting ? Number(liveVolumeKg) || undefined : undefined,
        totalSets: isLifting ? Number(liveSets) || undefined : undefined,
        source: 'live',
      });
      onMemberUpdated(res.member);
      setLiveSeconds(0);
      notify(`Sesi "${res.activity.title}" (+${res.activity.caloriesBurned} kkal) tersimpan!`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menyimpan sesi aktivitas.');
    } finally {
      setSavingLive(false);
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingManual(true);
    setErrorMsg(null);
    try {
      const isLifting = manualType === 'Latihan Beban';
      const res = await api.logActivity(token, {
        type: manualType,
        title: manualTitle.trim() || `${manualType} Terjadwal`,
        durationMinutes: Number(manualDuration),
        distanceKm: isLifting ? 0 : Number(manualDistance) || 0,
        avgHeartRate: manualHr ? Number(manualHr) : undefined,
        rpe: Number(manualRpe) || 8,
        totalVolumeKg: isLifting ? Number(manualVolumeKg) || undefined : undefined,
        totalSets: isLifting ? Number(manualSets) || undefined : undefined,
        topExercise: isLifting ? manualTopExercise.trim() || undefined : undefined,
        notes: manualNote,
        source: 'manual',
      });
      onMemberUpdated(res.member);
      setManualTitle('');
      setManualNote('');
      setShowManualForm(false);
      notify(`Sesi "${res.activity.title}" tercatat (+${res.activity.caloriesBurned} kkal).`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mencatat aktivitas.');
    } finally {
      setSavingManual(false);
    }
  }

  async function handleGpxUpload(file: File | undefined) {
    if (!file) return;
    setErrorMsg(null);
    try {
      const text = await file.text();
      const gpx = parseGpxXml(text);
      const actType: ActivityType = gpx.distanceKm > 15 ? 'Bersepeda' : 'Lari';
      const met = MET_VALUES[actType];
      const kcal = Math.round((met * 3.5 * member.weightKg * gpx.durationMinutes) / 200);
      const res = await api.logActivity(token, {
        type: actType,
        title: gpx.title,
        durationMinutes: gpx.durationMinutes,
        distanceKm: gpx.distanceKm,
        caloriesBurned: kcal,
        elevationGainM: gpx.elevationGainM,
        routePoints: gpx.routePoints,
        rpe: 8,
        notes: `Diimpor dari GPX (${gpx.distanceKm} km · elevasi +${gpx.elevationGainM} m)`,
        source: 'gpx',
      });
      onMemberUpdated(res.member);
      notify(`Rute GPX "${gpx.title}" (${gpx.distanceKm} km · ${kcal} kkal) berhasil diimpor!`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal membaca file GPX.');
    } finally {
      if (gpxInputRef.current) gpxInputRef.current.value = '';
    }
  }

  async function handleGiveKudos(activityId: string) {
    try {
      const res = await api.giveActivityKudos(token, activityId);
      onMemberUpdated(res.member);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memberi kudos.');
    }
  }

  async function handleDeleteActivity(activityId: string) {
    try {
      const res = await api.deleteActivity(token, activityId);
      onMemberUpdated(res.member);
      notify('Catatan aktivitas dihapus.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menghapus aktivitas.');
    }
  }

  async function handleAddFoodLog(e: React.FormEvent) {
    e.preventDefault();
    setSavingFood(true);
    setErrorMsg(null);
    try {
      const res = await api.logCalorieIntake(token, {
        title: foodTitle,
        calories: Number(foodCalories),
        proteinG: Number(foodProtein) || 0,
      });
      onMemberUpdated(res.member);
      setFoodTitle('');
      setFoodCalories('');
      setFoodProtein('');
      notify('Asupan kalori makanan hari ini ditambahkan.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mencatat asupan makanan.');
    } finally {
      setSavingFood(false);
    }
  }

  async function handleDeleteFoodLog(id: string) {
    try {
      const res = await api.deleteCalorieIntake(token, id);
      onMemberUpdated(res.member);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menghapus catatan makanan.');
    }
  }

  const activities = member.activities || [];
  const calorieLogs = member.calorieIntakeLogs || [];
  const todayIso = new Date().toISOString().slice(0, 10);

  const todayBurnedFromActivities = activities
    .filter((a) => a.recordedAt.slice(0, 10) === todayIso)
    .reduce((acc, a) => acc + a.caloriesBurned, 0);
  const stepsBurnedKcal = Math.round((member.stepsToday || 0) * 0.04);
  const totalActiveBurnToday = todayBurnedFromActivities + stepsBurnedKcal;

  const todayIntakeKcal = calorieLogs
    .filter((c) => c.loggedAt.slice(0, 10) === todayIso)
    .reduce((acc, c) => acc + c.calories, 0);
  const netRemainingKcal = member.dailyCalories + totalActiveBurnToday - todayIntakeKcal;

  const weeklyStats = (() => {
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const result: { label: string; kcal: number; dateStr: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dateStr = d.toISOString().slice(0, 10);
      const kcal = activities
        .filter((a) => a.recordedAt.slice(0, 10) === dateStr)
        .reduce((acc, a) => acc + a.caloriesBurned, 0);
      result.push({ label: days[d.getDay()], kcal, dateStr });
    }
    return result;
  })();
  const maxWeeklyKcal = Math.max(300, ...weeklyStats.map((d) => d.kcal));
  const totalWeeklyKcal = activities.reduce((acc, a) => acc + a.caloriesBurned, 0);
  const totalWeeklyTonnage = activities.reduce((acc, a) => acc + (a.totalVolumeKg || 0), 0);
  const totalWeeklySets = activities.reduce((acc, a) => acc + (a.totalSets || 0), 0);
  const totalWeeklyMin = activities.reduce((acc, a) => acc + a.durationMinutes, 0);

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm">
          {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {successMsg}
        </div>
      )}

      {/* ENERGY BALANCE HERO (LATIHAN BEBAN TONNAGE + CALORIE NET) */}
      <div className="bg-slate-950 text-white rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-orange-400">
              Pelacak Latihan Beban, Tonase & Kalori · Streak {member.currentStreakDays} Hari
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-0.5">
              Tonase Beban, Pembakaran & Neraca Kalori
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={gpxInputRef}
              type="file"
              accept=".gpx,application/gpx+xml,text/xml"
              className="hidden"
              onChange={(e) => handleGpxUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => gpxInputRef.current?.click()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-orange-400" />
              <span>Impor .GPX</span>
            </button>
            <button
              type="button"
              onClick={() => setShowManualForm((s) => !s)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Sesi Beban</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
            <p className="text-xs text-slate-400">Kalori Terbakar Hari Ini</p>
            <p className="font-display text-2xl font-bold text-orange-400 tabular-nums mt-1">
              {totalActiveBurnToday} kkal
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
              Sesi {todayBurnedFromActivities} + NEAT {stepsBurnedKcal} kkal
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
            <p className="text-xs text-slate-400">Total Tonase Terangkat</p>
            <p className="font-display text-2xl font-bold text-white tabular-nums mt-1">
              {totalWeeklyTonnage.toLocaleString('id-ID')} kg
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
              {totalWeeklySets} set kerja · {totalWeeklyMin} menit
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
            <p className="text-xs text-slate-400">Asupan Makan Tercatat</p>
            <p className="font-display text-2xl font-bold text-white tabular-nums mt-1">
              {todayIntakeKcal} kkal
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
              Target {member.dailyCalories} kkal · Protein {member.proteinTargetG}g
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
            <p className="text-xs text-slate-400">Sisa Anggaran Kalori</p>
            <p
              className={`font-display text-2xl font-bold tabular-nums mt-1 ${
                netRemainingKcal >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {netRemainingKcal} kkal
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
              Total terbakar {totalWeeklyKcal.toLocaleString('id-ID')} kkal
            </p>
          </div>
        </div>
      </div>

      {/* LIVE STRAVA SESSION RECORDER */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-orange-600" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Perekam Sesi Langsung (Real-Time MET Tracker)
              </h2>
              <p className="text-xs text-slate-500">
                Menghitung estimasi pembakaran kalori & jarak secara langsung berdasarkan berat{' '}
                {member.weightKg} kg
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              disabled={liveRunning}
              onClick={() => setLiveType(t)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                liveType === t
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 space-y-2">
            <input
              type="text"
              value={liveTitle}
              onChange={(e) => setLiveTitle(e.target.value)}
              placeholder="Nama sesi latihan beban..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            {liveType === 'Latihan Beban' && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={liveSets}
                  onChange={(e) => setLiveSets(e.target.value)}
                  placeholder="Jumlah Set"
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  max={100000}
                  step="50"
                  value={liveVolumeKg}
                  onChange={(e) => setLiveVolumeKg(e.target.value)}
                  placeholder="Est. Tonase (kg)"
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 grid grid-cols-3 gap-2 text-center bg-slate-50 border border-slate-200 rounded-2xl p-3">
            <div>
              <p className="text-[10px] text-slate-500">Durasi</p>
              <p className="font-mono font-bold text-base text-slate-900 tabular-nums">
                {String(Math.floor(liveSeconds / 60)).padStart(2, '0')}:
                {String(liveSeconds % 60).padStart(2, '0')}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Kalori</p>
              <p className="font-mono font-bold text-base text-orange-600 tabular-nums">
                {liveKcal} kkal
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">
                {liveType === 'Latihan Beban' ? 'Target Tonase' : 'Est. Jarak'}
              </p>
              <p className="font-mono font-bold text-base text-slate-900 tabular-nums">
                {liveType === 'Latihan Beban'
                  ? `${Number(liveVolumeKg || 0).toLocaleString('id-ID')} kg`
                  : `${liveEstKm} km`}
              </p>
            </div>
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLiveRunning((r) => !r)}
              className={`flex-1 min-h-[44px] px-4 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                liveRunning ? 'bg-slate-900 hover:bg-slate-800' : 'bg-orange-600 hover:bg-orange-500'
              }`}
            >
              {liveRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{liveRunning ? 'Jeda' : liveSeconds > 0 ? 'Lanjut' : 'Mulai'}</span>
            </button>
            {liveSeconds > 0 && (
              <button
                type="button"
                disabled={savingLive}
                onClick={handleSaveLiveSession}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>{savingLive ? 'Menyimpan' : 'Simpan'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* MANUAL ACTIVITY FORM (WEIGHT TRAINING FOCUS) */}
      {showManualForm && (
        <form
          onSubmit={handleManualSubmit}
          className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">
            Catat Sesi Latihan Beban & Aktivitas
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Jenis Latihan</label>
              <select
                value={manualType}
                onChange={(e) => setManualType(e.target.value as ActivityType)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Judul Sesi</label>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Contoh: Upper Body Push & Pull Hipertrofi / Lower Squat Focus"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Durasi (menit)</label>
              <input
                type="number"
                min={1}
                max={600}
                required
                value={manualDuration}
                onChange={(e) => setManualDuration(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
              />
            </div>
            {manualType === 'Latihan Beban' ? (
              <>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Total Tonase Beban (kg)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={250000}
                    step="25"
                    value={manualVolumeKg}
                    onChange={(e) => setManualVolumeKg(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">Total Set</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={manualSets}
                      onChange={(e) => setManualSets(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">RPE (1-10)</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={manualRpe}
                      onChange={(e) => setManualRpe(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Angkatan Terbaik Hari Ini (Opsional)
                  </label>
                  <input
                    type="text"
                    value={manualTopExercise}
                    onChange={(e) => setManualTopExercise(e.target.value)}
                    placeholder="Contoh: Barbell Back Squat 90 kg × 6 rep"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Detak Jantung Rata-rata
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={220}
                    value={manualHr}
                    onChange={(e) => setManualHr(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Jarak (km, opsional)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={300}
                    value={manualDistance}
                    onChange={(e) => setManualDistance(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">Detak Jantung</label>
                    <input
                      type="number"
                      min={50}
                      max={220}
                      value={manualHr}
                      onChange={(e) => setManualHr(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">RPE (1-10)</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={manualRpe}
                      onChange={(e) => setManualRpe(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
          <input
            type="text"
            value={manualNote}
            onChange={(e) => setManualNote(e.target.value)}
            placeholder="Catatan progresi beban, tempo eksentrik, atau kondisi sendi..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={savingManual}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {savingManual ? 'Menyimpan...' : 'Simpan Sesi ke Feed Aktivitas'}
          </button>
        </form>
      )}

      {/* MAIN GRID: ACTIVITY FEED + WEEKLY BAR CHART / FOOD LOG / CLUB LEADERBOARD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: STRAVA-STYLE ACTIVITY FEED */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Feed Aktivitas & Pembakaran Kalori ({activities.length})
              </h2>
              <Flame className="w-5 h-5 text-orange-600" />
            </div>

            {activities.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Belum ada sesi aktivitas tercatat. Jalankan pelacak langsung di atas atau impor file
                .GPX Anda.
              </p>
            ) : (
              <div className="space-y-4">
                {activities.map((act) => (
                  <article
                    key={act.id}
                    className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {act.type} · {new Date(act.recordedAt).toLocaleString('id-ID')}
                          {act.source === 'gpx' ? ' · Impor GPX' : ''}
                          {act.source === 'video' ? ' · Video Coach' : ''}
                        </p>
                        <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                          {act.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteActivity(act.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Hapus ${act.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-white border border-slate-200/80 rounded-xl p-3">
                      <div>
                        <p className="text-[10px] text-slate-500">Kalori Terbakar</p>
                        <p className="font-display font-bold text-sm text-orange-600 tabular-nums">
                          {act.caloriesBurned} kkal
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">Durasi</p>
                        <p className="font-display font-bold text-sm text-slate-900 tabular-nums">
                          {act.durationMinutes} mnt
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">
                          {act.totalVolumeKg
                            ? 'Total Tonase'
                            : act.distanceKm > 0
                              ? 'Jarak Tempuh'
                              : 'Intensitas'}
                        </p>
                        <p className="font-display font-bold text-sm text-slate-900 tabular-nums">
                          {act.totalVolumeKg
                            ? `${act.totalVolumeKg.toLocaleString('id-ID')} kg`
                            : act.distanceKm > 0
                              ? `${act.distanceKm} km`
                              : `RPE ${act.rpe}/10`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-500">
                          {act.totalSets ? 'Set & RPE' : act.avgHeartRate ? 'Detak Jantung' : 'Intensitas'}
                        </p>
                        <p className="font-display font-bold text-sm text-slate-900 tabular-nums inline-flex items-center gap-1">
                          {act.totalSets ? (
                            <span>
                              {act.totalSets} set · RPE {act.rpe}
                            </span>
                          ) : act.avgHeartRate ? (
                            <>
                              <Heart className="w-3.5 h-3.5 text-red-500" />
                              <span>{act.avgHeartRate} bpm</span>
                            </>
                          ) : (
                            <span>RPE {act.rpe}</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {act.topExercise && (
                      <p className="text-xs font-medium text-slate-800 bg-white border border-slate-200/70 rounded-lg px-3 py-1.5">
                        Angkatan Terbaik: {act.topExercise}
                      </p>
                    )}

                    {act.routePoints && act.routePoints.length >= 2 && (
                      <div className="bg-slate-950 rounded-xl p-3 flex items-center justify-between gap-4">
                        <div className="space-y-1 text-white">
                          <p className="text-[11px] text-orange-400 inline-flex items-center gap-1 font-medium">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Peta Rute Aktivitas</span>
                          </p>
                          <p className="text-xs text-slate-300 tabular-nums">
                            {act.distanceKm} km · Elevasi +{act.elevationGainM || 0} m
                          </p>
                        </div>
                        <svg viewBox="0 0 100 100" className="w-24 h-16 shrink-0">
                          <polyline
                            fill="none"
                            stroke="#F97316"
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={act.routePoints.map((p) => `${p.x},${p.y}`).join(' ')}
                          />
                        </svg>
                      </div>
                    )}

                    {act.notes && <p className="text-xs text-slate-600">{act.notes}</p>}

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() => handleGiveKudos(act.id)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-orange-50 hover:border-orange-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ThumbsUp className="w-3.5 h-3.5 text-orange-600" />
                        <span className="tabular-nums">Kudos ({act.kudosCount})</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: WEEKLY CALORIE CHART + FOOD INTAKE + STRAVA CLUB LEADERBOARD */}
        <div className="lg:col-span-5 space-y-5">
          {/* 7-Day Burned Calorie Chart */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Grafik Pembakaran Kalori 7 Hari Terakhir
            </h2>
            <div className="grid grid-cols-7 gap-2 items-end h-32 pt-4">
              {weeklyStats.map((day) => {
                const heightPct = Math.max(8, Math.round((day.kcal / maxWeeklyKcal) * 100));
                return (
                  <div key={day.dateStr} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                      {day.kcal > 0 ? day.kcal : ''}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-lg transition-all ${
                          day.kcal > 0 ? 'bg-orange-600' : 'bg-slate-200'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-600">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Daily Calorie Intake Quick Logger */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Catatan Kalori Makanan Hari Ini
              </h2>
              <Utensils className="w-4 h-4 text-slate-400" />
            </div>

            <form onSubmit={handleAddFoodLog} className="space-y-2.5">
              <input
                type="text"
                required
                value={foodTitle}
                onChange={(e) => setFoodTitle(e.target.value)}
                placeholder="Nama menu (misal: Nasi + Dada Ayam + Sayur)"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={10}
                  max={4000}
                  required
                  value={foodCalories}
                  onChange={(e) => setFoodCalories(e.target.value)}
                  placeholder="Kalori (kkal)"
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  max={300}
                  value={foodProtein}
                  onChange={(e) => setFoodProtein(e.target.value)}
                  placeholder="Protein (g)"
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={savingFood}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingFood ? 'Menyimpan...' : '+ Catat Kalori Masuk'}
              </button>
            </form>

            {calorieLogs.length > 0 && (
              <div className="divide-y divide-slate-100 max-h-44 overflow-y-auto pt-2">
                {calorieLogs.slice(0, 6).map((c) => (
                  <div key={c.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{c.title}</p>
                      <p className="text-slate-500 tabular-nums">
                        {c.calories} kkal{c.proteinG > 0 ? ` · Protein ${c.proteinG}g` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteFoodLog(c.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      aria-label={`Hapus ${c.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Strava Club Leaderboard */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-orange-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                Klub Komunitas & Peringkat Mingguan
              </h2>
            </div>

            {loadingBoard ? (
              <p className="text-xs text-slate-500 py-4">Memuat peringkat klub...</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {leaderboard.slice(0, 5).map((entry) => (
                  <div
                    key={`${entry.rank}-${entry.memberName}`}
                    className={`py-2.5 flex items-center justify-between gap-3 text-xs ${
                      entry.isCurrentUser ? 'font-semibold text-orange-700' : 'text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-900 font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {entry.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-slate-900">
                          {entry.memberName}
                          {entry.isCurrentUser ? ' (Anda)' : ''}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {entry.goal} · Streak {entry.streakDays} hari
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="font-mono font-bold text-slate-900">
                        {entry.weeklyCalories} kkal
                      </p>
                      <p className="text-[11px] text-slate-500">{entry.weeklyMinutes} mnt</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
