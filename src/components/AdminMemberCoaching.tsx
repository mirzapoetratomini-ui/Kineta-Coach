import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Dumbbell,
  Flame,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
  UserCheck,
  Video,
} from 'lucide-react';
import { PublicMemberProfile, VideoRecommendation } from '../types/gym';

export interface MemberCoachingActions {
  sendMessage: (memberId: string, text: string) => Promise<void>;
  saveTargets: (
    memberId: string,
    payload: {
      adminCoachNote?: string;
      dailyCalories?: number;
      proteinTargetG?: number;
      carbsTargetG?: number;
      fatTargetG?: number;
    },
  ) => Promise<void>;
  addExercise: (
    memberId: string,
    payload: {
      dayIndex: number;
      name: string;
      sets: string;
      reps: string;
      restSeconds: number;
      rpe: string;
      cue: string;
    },
  ) => Promise<void>;
  removeExercise: (memberId: string, dayIndex: number, exerciseId: string) => Promise<void>;
  assignVideo: (memberId: string, videoId: string, coachNote: string) => Promise<void>;
}

interface AdminMemberCoachingProps {
  members: PublicMemberProfile[];
  videoRecommendations: VideoRecommendation[];
  selectedMemberId: string | null;
  onSelectMember: (memberId: string) => void;
  coachingActions: MemberCoachingActions;
  roleBadgeLabel?: string;
  emptyMessage?: string;
}

type CoachingSubTab = 'ringkasan' | 'chat' | 'program' | 'video';

export function AdminMemberCoaching({
  members,
  videoRecommendations,
  selectedMemberId,
  onSelectMember,
  coachingActions,
  roleBadgeLabel = 'Pendampingan 1-on-1',
  emptyMessage = 'Belum ada member terdaftar untuk didampingi 1-on-1.',
}: AdminMemberCoachingProps) {
  const [memberSearch, setMemberSearch] = useState('');
  const [subTab, setSubTab] = useState<CoachingSubTab>('ringkasan');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedMember: PublicMemberProfile | null =
    members.find((m) => m.id === selectedMemberId) || members[0] || null;

  // Chat state
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Target & Note state
  const [coachNote, setCoachNote] = useState('');
  const [calTarget, setCalTarget] = useState('2100');
  const [proTarget, setProTarget] = useState('140');
  const [carbTarget, setCarbTarget] = useState('220');
  const [fatTarget, setFatTarget] = useState('65');
  const [savingTargets, setSavingTargets] = useState(false);

  // Custom Exercise state
  const [exDayIdx, setExDayIdx] = useState<number>(0);
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('4 set');
  const [exReps, setExReps] = useState('8–10');
  const [exRest, setExRest] = useState('120');
  const [exRpe, setExRpe] = useState('RPE 8');
  const [exCue, setExCue] = useState('');
  const [addingExercise, setAddingExercise] = useState(false);

  // Assign Video state
  const [assignVideoId, setAssignVideoId] = useState(videoRecommendations[0]?.id || '');
  const [assignVideoNote, setAssignVideoNote] = useState('');
  const [assigningVideo, setAssigningVideo] = useState(false);

  useEffect(() => {
    if (!assignVideoId && videoRecommendations[0]?.id) {
      setAssignVideoId(videoRecommendations[0].id);
    }
  }, [assignVideoId, videoRecommendations]);

  useEffect(() => {
    if (!selectedMember) return;
    setCoachNote(selectedMember.adminCoachNote || '');
    setCalTarget(String(selectedMember.dailyCalories));
    setProTarget(String(selectedMember.proteinTargetG));
    setCarbTarget(String(selectedMember.carbsTargetG));
    setFatTarget(String(selectedMember.fatTargetG));
  }, [selectedMember?.id, selectedMember?.dailyCalories, selectedMember?.adminCoachNote]);

  function flashSuccess(msg: string) {
    setErrorMsg(null);
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  }

  async function handleSendDirectMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMember || !chatText.trim()) return;
    setSendingMsg(true);
    setErrorMsg(null);
    try {
      await coachingActions.sendMessage(selectedMember.id, chatText.trim());
      setChatText('');
      flashSuccess(`Pesan pendampingan langsung terkirim ke ${selectedMember.name}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengirim pesan pendampingan.');
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleSaveTargets(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMember) return;
    setSavingTargets(true);
    setErrorMsg(null);
    try {
      await coachingActions.saveTargets(selectedMember.id, {
        adminCoachNote: coachNote,
        dailyCalories: Number(calTarget),
        proteinTargetG: Number(proTarget),
        carbsTargetG: Number(carbTarget),
        fatTargetG: Number(fatTarget),
      });
      flashSuccess(`Catatan & target nutrisi khusus ${selectedMember.name} berhasil disimpan.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menyimpan catatan dan target member.');
    } finally {
      setSavingTargets(false);
    }
  }

  async function handleAddExercise(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMember || !exName.trim()) return;
    setAddingExercise(true);
    setErrorMsg(null);
    try {
      await coachingActions.addExercise(selectedMember.id, {
        dayIndex: exDayIdx,
        name: exName.trim(),
        sets: exSets.trim() || '3 set',
        reps: exReps.trim() || '8–12',
        restSeconds: Number(exRest) || 90,
        rpe: exRpe.trim() || 'RPE 8',
        cue: exCue.trim(),
      });
      setExName('');
      setExCue('');
      flashSuccess(`Gerakan beban "${exName.trim()}" ditambahkan ke jadwal ${selectedMember.name}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menambahkan gerakan latihan.');
    } finally {
      setAddingExercise(false);
    }
  }

  async function handleRemoveExercise(dayIndex: number, exerciseId: string) {
    if (!selectedMember) return;
    setErrorMsg(null);
    try {
      await coachingActions.removeExercise(selectedMember.id, dayIndex, exerciseId);
      flashSuccess('Gerakan latihan dihapus dari jadwal member.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal menghapus gerakan latihan.');
    }
  }

  async function handleAssignVideo(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMember || !assignVideoId) return;
    setAssigningVideo(true);
    setErrorMsg(null);
    try {
      await coachingActions.assignVideo(selectedMember.id, assignVideoId, assignVideoNote);
      setAssignVideoNote('');
      flashSuccess(`Video latihan direkomendasikan khusus ke ${selectedMember.name}.`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengirim rekomendasi video.');
    } finally {
      setAssigningVideo(false);
    }
  }

  const filteredList = members.filter(
    (m) =>
      m.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
      m.email.toLowerCase().includes(memberSearch.toLowerCase()),
  );

  if (members.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const totalEx = selectedMember
    ? selectedMember.workoutPlan.reduce((acc, d) => acc + d.exercises.length, 0)
    : 0;
  const doneEx = selectedMember
    ? Object.values(selectedMember.completedExercises || {}).filter(Boolean).length
    : 0;
  const memberTonnage = selectedMember
    ? (selectedMember.activities || []).reduce((acc, a) => acc + (a.totalVolumeKg || 0), 0)
    : 0;
  const selectedDayObj = selectedMember?.workoutPlan.find((d) => d.dayIndex === exDayIdx);

  return (
    <div className="space-y-4">
      {notice && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: MEMBER LIST SELECTOR (1-ON-1 PICKER) */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 space-y-3">
          <div>
            <p className="text-xs font-semibold text-orange-600">{roleBadgeLabel}</p>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Pilih Member ({filteredList.length})
            </h2>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Cari nama / email..."
              className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
            />
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredList.map((m) => {
              const active = selectedMember?.id === m.id;
              const photoCount = (m.photoAnalyses?.length || 0) + (m.bodyInterventions?.length || 0);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMember(m.id)}
                  className={`w-full p-3.5 rounded-2xl border text-left transition-colors cursor-pointer space-y-1 ${
                    active
                      ? 'bg-slate-950 border-slate-950 text-white'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm truncate">{m.name}</span>
                    <span
                      className={`text-[10px] font-semibold shrink-0 ${
                        active
                          ? 'text-orange-400'
                          : m.status === 'active'
                            ? 'text-emerald-700'
                            : 'text-red-600'
                      }`}
                    >
                      {m.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] truncate ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {m.goal} · {m.weightKg} kg → {m.targetWeightKg} kg
                  </p>
                  <p
                    className={`text-[11px] tabular-nums ${
                      active ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Foto/Intervensi: {photoCount} · Pesan: {m.coachMessages?.length || 0}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT: SELECTED MEMBER COACHING CONSOLE */}
        {selectedMember && (
          <section className="lg:col-span-8 space-y-4">
            {/* Member Summary Banner */}
            <div className="bg-slate-950 text-white rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-orange-600 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-orange-400 font-medium">
                      Pendampingan Pribadi · {selectedMember.goal} ({selectedMember.level})
                    </p>
                    <h2 className="font-display text-xl font-bold">{selectedMember.name}</h2>
                    <p className="text-xs text-slate-300">{selectedMember.email}</p>
                  </div>
                </div>
                <div className="text-left sm:text-right text-xs text-slate-300 tabular-nums">
                  <p>
                    Berat {selectedMember.weightKg} kg → Target {selectedMember.targetWeightKg} kg
                  </p>
                  <p>
                    Kalori {selectedMember.dailyCalories} kkal · Protein{' '}
                    {selectedMember.proteinTargetG}g
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-[11px] text-slate-400">Latihan Selesai</p>
                  <p className="font-display font-bold text-base tabular-nums mt-0.5">
                    {doneEx}/{totalEx}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-[11px] text-slate-400">Tonase Tercatat</p>
                  <p className="font-display font-bold text-base text-orange-400 tabular-nums mt-0.5">
                    {memberTonnage.toLocaleString('id-ID')} kg
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-[11px] text-slate-400">Foto & Intervensi</p>
                  <p className="font-display font-bold text-base tabular-nums mt-0.5">
                    {(selectedMember.bodyInterventions?.length || 0) +
                      (selectedMember.photoAnalyses?.length || 0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Sub-tab Switcher */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-200/80 rounded-2xl">
              {(
                [
                  { id: 'ringkasan', label: 'Audit Foto & Progres' },
                  { id: 'chat', label: 'Chat Langsung 1-on-1' },
                  { id: 'program', label: 'Program & Makro' },
                  { id: 'video', label: 'Kirim Video Khusus' },
                ] as { id: CoachingSubTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    subTab === t.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* SUBTAB 1: AUDIT FOTO INTERVENSI & AKTIVITAS BEBAN */}
            {subTab === 'ringkasan' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Foto Bagian Tubuh Intervensi & Form Angkatan Member
                    </h3>
                    <Camera className="w-4 h-4 text-orange-600" />
                  </div>

                  {(selectedMember.bodyInterventions?.length || 0) === 0 &&
                  (selectedMember.photoAnalyses?.length || 0) === 0 ? (
                    <p className="text-sm text-slate-500 py-4">
                      Member ini belum mengunggah foto evaluasi atau bagian tubuh intervensi.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedMember.bodyInterventions?.map((bi) => (
                        <div
                          key={bi.id}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-3.5"
                        >
                          {bi.imagePreviewDataUrl && (
                            <img
                              src={bi.imagePreviewDataUrl}
                              alt={bi.bodyPart}
                              className="w-24 h-24 rounded-xl object-cover shrink-0 bg-slate-200"
                            />
                          )}
                          <div className="space-y-1 min-w-0 flex-1">
                            <p className="text-xs font-semibold text-orange-600 tabular-nums">
                              Intervensi {bi.bodyPart} · {bi.angle} · Skala Nyeri {bi.painLevel}/10
                            </p>
                            <p className="font-display font-bold text-sm text-slate-900">
                              {bi.title}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">{bi.summary}</p>
                            <button
                              type="button"
                              onClick={() => {
                                setChatText(
                                  `Evaluasi ${bi.bodyPart} (${bi.angle}): ${bi.corrections[0] || bi.summary}`,
                                );
                                setSubTab('chat');
                              }}
                              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:underline cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>Tindak Lanjuti via Chat 1-on-1</span>
                            </button>
                          </div>
                        </div>
                      ))}

                      {selectedMember.photoAnalyses?.slice(0, 4).map((pa) => (
                        <div
                          key={pa.id}
                          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row gap-3.5"
                        >
                          {pa.imagePreviewDataUrl && (
                            <img
                              src={pa.imagePreviewDataUrl}
                              alt={pa.title}
                              className="w-24 h-24 rounded-xl object-cover shrink-0 bg-slate-200"
                            />
                          )}
                          <div className="space-y-1 min-w-0 flex-1">
                            <p className="text-xs font-semibold text-slate-500">
                              {pa.modeLabel} · {new Date(pa.createdAt).toLocaleDateString('id-ID')}
                            </p>
                            <p className="font-display font-bold text-sm text-slate-900">
                              {pa.title}
                            </p>
                            <p className="text-xs text-slate-600 leading-relaxed">{pa.summary}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Riwayat Sesi Latihan Beban & Aktivitas Terbaru
                    </h3>
                    <Flame className="w-4 h-4 text-orange-600" />
                  </div>
                  {(selectedMember.activities?.length || 0) === 0 ? (
                    <p className="text-sm text-slate-500">Belum ada catatan sesi aktivitas.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {selectedMember.activities.slice(0, 5).map((act) => (
                        <div
                          key={act.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 truncate">{act.title}</p>
                            <p className="text-slate-500 tabular-nums">
                              {act.type} · {act.durationMinutes} mnt · RPE {act.rpe}/10
                              {act.totalVolumeKg
                                ? ` · ${act.totalVolumeKg.toLocaleString('id-ID')} kg`
                                : ''}
                            </p>
                          </div>
                          <span className="font-mono font-bold text-orange-600 shrink-0 tabular-nums">
                            {act.caloriesBurned} kkal
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SUBTAB 2: CHAT PENDAMPINGAN LANGSUNG 1-ON-1 */}
            {subTab === 'chat' && (
              <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col h-[520px]">
                <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm">
                      Ruang Pendampingan Langsung: {selectedMember.name}
                    </h3>
                    <p className="text-[11px] text-slate-300">
                      Pesan yang Anda kirim muncul berlabel Pendampingan Langsung di akun member
                    </p>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                  {selectedMember.coachMessages.map((msg) => {
                    const isMember = msg.sender === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isMember ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm space-y-1 ${
                            isMember
                              ? 'bg-white border border-slate-200 text-slate-900'
                              : msg.isDirectAdmin
                                ? 'bg-orange-600 text-white'
                                : 'bg-slate-900 text-white'
                          }`}
                        >
                          <p className="text-[10px] font-semibold opacity-80">
                            {isMember
                              ? selectedMember.name
                              : msg.authorLabel || 'Virtual Coach'}
                          </p>
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={handleSendDirectMessage}
                  className="p-3.5 bg-white border-t border-slate-200 space-y-2"
                >
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                    {[
                      'Naikkan beban angkatan utama +2.5 kg minggu ini dengan tempo eksentrik 2 detik.',
                      'Fokus pemanasan mobilitas bahu sebelum sesi Bench Press hari ini.',
                      'Tambahkan 25g protein pasca latihan beban untuk percepat pemulihan otot.',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setChatText(preset)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder={`Tulis arahan pendampingan untuk ${selectedMember.name}...`}
                      className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !chatText.trim()}
                      className="min-h-[44px] px-4 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                      <span>Kirim</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* SUBTAB 3: PROGRAM BEBAN & TARGET KALORI KHUSUS MEMBER */}
            {subTab === 'program' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleSaveTargets}
                  className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4"
                >
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Catatan Pendampingan & Target Makro Khusus {selectedMember.name}
                  </h3>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Catatan Instruksi Resmi dari Coach (Tampil di Dashboard Member)
                    </label>
                    <textarea
                      rows={2}
                      value={coachNote}
                      onChange={(e) => setCoachNote(e.target.value)}
                      placeholder="Contoh: Fokus progresi Bench Press 75 kg × 6 dan jaga kedalaman squat paralel..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Kalori (kkal)
                      </label>
                      <input
                        type="number"
                        value={calTarget}
                        onChange={(e) => setCalTarget(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        Protein (g)
                      </label>
                      <input
                        type="number"
                        value={proTarget}
                        onChange={(e) => setProTarget(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">Karbo (g)</label>
                      <input
                        type="number"
                        value={carbTarget}
                        onChange={(e) => setCarbTarget(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">Lemak (g)</label>
                      <input
                        type="number"
                        value={fatTarget}
                        onChange={(e) => setFatTarget(e.target.value)}
                        className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingTargets}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    {savingTargets ? 'Menyimpan...' : 'Simpan Catatan & Target Member'}
                  </button>
                </form>

                {/* Customize Member's Weekly Weight-Training Split */}
                <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Dumbbell className="w-4 h-4 text-orange-600" />
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Sesuaikan Jadwal Latihan Beban {selectedMember.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {selectedMember.workoutPlan.map((day) => (
                      <button
                        key={day.dayIndex}
                        type="button"
                        onClick={() => setExDayIdx(day.dayIndex)}
                        className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                          exDayIdx === day.dayIndex
                            ? 'bg-orange-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {day.dayLabel}
                      </button>
                    ))}
                  </div>

                  {selectedDayObj && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-600">
                        {selectedDayObj.focusTitle} ({selectedDayObj.exercises.length} gerakan)
                      </p>
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl px-3">
                        {selectedDayObj.exercises.map((ex) => (
                          <div
                            key={ex.id}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{ex.name}</p>
                              <p className="text-slate-500 tabular-nums">
                                {ex.sets} × {ex.reps} · {ex.rpe} · Istirahat {ex.restSeconds}s
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveExercise(selectedDayObj.dayIndex, ex.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                              aria-label={`Hapus ${ex.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <form
                    onSubmit={handleAddExercise}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <p className="text-xs font-bold text-slate-900 inline-flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-orange-600" />
                      <span>Tambah Gerakan Beban Baru di Hari Terpilih</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={exName}
                        onChange={(e) => setExName(e.target.value)}
                        placeholder="Nama gerakan (misal: Pause Barbell Squat)"
                        className="sm:col-span-2 min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                      />
                      <input
                        type="text"
                        value={exSets}
                        onChange={(e) => setExSets(e.target.value)}
                        placeholder="Set (misal: 4 set)"
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                      />
                      <input
                        type="text"
                        value={exReps}
                        onChange={(e) => setExReps(e.target.value)}
                        placeholder="Rep (misal: 6–8)"
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                      />
                      <input
                        type="number"
                        value={exRest}
                        onChange={(e) => setExRest(e.target.value)}
                        placeholder="Istirahat (detik)"
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white font-mono tabular-nums"
                      />
                      <input
                        type="text"
                        value={exRpe}
                        onChange={(e) => setExRpe(e.target.value)}
                        placeholder="RPE (misal: RPE 8.5)"
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                      />
                      <input
                        type="text"
                        value={exCue}
                        onChange={(e) => setExCue(e.target.value)}
                        placeholder="Cue teknik singkat untuk member..."
                        className="sm:col-span-2 min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={addingExercise}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      {addingExercise ? 'Menambahkan...' : 'Tambahkan ke Jadwal Member'}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* SUBTAB 4: KIRIM REKOMENDASI VIDEO KHUSUS MEMBER */}
            {subTab === 'video' && (
              <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Video className="w-5 h-5 text-orange-600" />
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Kirim Rekomendasi Video Khusus untuk {selectedMember.name}
                  </h3>
                </div>

                <form onSubmit={handleAssignVideo} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Pilih Video Latihan Beban / Intervensi
                    </label>
                    <select
                      value={assignVideoId}
                      onChange={(e) => setAssignVideoId(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {videoRecommendations.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.title} ({v.targetBodyPart} · {v.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Catatan Khusus untuk Member Ini
                    </label>
                    <textarea
                      rows={2}
                      value={assignVideoNote}
                      onChange={(e) => setAssignVideoNote(e.target.value)}
                      placeholder="Contoh: Tonton video ini sebelum sesi squat Selasa, fokus di posisi lutut dan bracing."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={assigningVideo}
                    className="min-h-[44px] px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    {assigningVideo ? 'Mengirim...' : 'Kirim Video ke Akun Member'}
                  </button>
                </form>

                {(selectedMember.assignedVideos?.length || 0) > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-xs font-semibold text-slate-500">
                      Video yang Sudah Ditugaskan ke {selectedMember.name}:
                    </p>
                    <div className="space-y-2">
                      {selectedMember.assignedVideos?.map((av) => (
                        <div
                          key={av.id}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                        >
                          <p className="font-bold text-slate-900">{av.title}</p>
                          <p className="text-slate-600">{av.coachNote}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
