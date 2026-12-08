import React, { useRef, useState } from 'react';
import {
  Activity,
  Camera,
  Check,
  Dumbbell,
  Play,
  Upload,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { api } from '../lib/api';
import { parseSafeVideoUrl } from '../lib/videoUtils';
import {
  BodyInterventionAngle,
  BodyInterventionArea,
  BodyInterventionRecord,
  PublicMemberProfile,
  VideoRecommendation,
} from '../types/gym';

interface BodyInterventionPanelProps {
  token: string;
  member: PublicMemberProfile;
  videoRecommendations: VideoRecommendation[];
  compressImage: (file: File) => Promise<{
    base64: string;
    mimeType: string;
    thumbnailDataUrl: string;
  }>;
  onMemberUpdated: (member: PublicMemberProfile) => void;
  onPlayVideo: (video: VideoRecommendation) => void;
  speakingId: string | null;
  onToggleSpeak: (id: string, text: string) => void;
}

const BODY_AREAS: BodyInterventionArea[] = [
  'Dada / Pektoral',
  'Punggung / Lats',
  'Bahu',
  'Lengan & Siku',
  'Core & Perut',
  'Punggung Bawah',
  'Pinggul',
  'Paha / Quad & Hamstring',
  'Lutut',
  'Kaki & Pergelangan',
  'Leher & Postur Atas',
  'Komposisi Tubuh Umum',
  'Bagian Lainnya',
];

const CUSTOM_PART_SUGGESTIONS = [
  'Pergelangan Tangan',
  'Betis & Achilles',
  'Glutes / Bokong',
  'Trapezius Atas',
  'Forearm & Grip',
];

const ANGLES: BodyInterventionAngle[] = ['Tampak Depan', 'Tampak Samping', 'Tampak Belakang'];

const FOCUS_GOALS = [
  'Koreksi Postur & Biomekanik Angkatan',
  'Stabilitas Sendi Saat Angkat Beban',
  'Penguatan & Hipertrofi Otot Lemah',
  'Simetri Otot Kiri / Kanan',
];

export function BodyInterventionPanel({
  token,
  member,
  videoRecommendations,
  compressImage,
  onMemberUpdated,
  onPlayVideo,
  speakingId,
  onToggleSpeak,
}: BodyInterventionPanelProps) {
  const [bodyPart, setBodyPart] = useState<BodyInterventionArea>('Bahu');
  const [customBodyPart, setCustomBodyPart] = useState('');
  const [angle, setAngle] = useState<BodyInterventionAngle>('Tampak Depan');
  const [painLevel, setPainLevel] = useState<number>(3);
  const [focusGoal, setFocusGoal] = useState<string>(FOCUS_GOALS[0]);
  const [userNote, setUserNote] = useState('');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prepared, setPrepared] = useState<{
    base64: string;
    mimeType: string;
    thumbnailDataUrl: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const interventions = member.bodyInterventions || [];
  const [activeRecord, setActiveRecord] = useState<BodyInterventionRecord | null>(
    interventions[0] || null,
  );

  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  const selectedAreaLabel =
    bodyPart === 'Bagian Lainnya'
      ? customBodyPart.trim() || 'Bagian Lainnya'
      : bodyPart;

  async function handleFileSelect(file: File | undefined) {
    if (!file) return;
    setErrorMsg(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Format foto harus JPG, PNG, atau WebP.');
      return;
    }
    try {
      const compressed = await compressImage(file);
      setPrepared(compressed);
      setPreviewUrl(compressed.thumbnailDataUrl || `data:image/jpeg;base64,${compressed.base64}`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal memproses foto.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (bodyPart === 'Bagian Lainnya' && customBodyPart.trim().length < 2) {
      setErrorMsg('Tuliskan nama bagian tubuh lainnya yang ingin Anda unggah dan evaluasi.');
      return;
    }
    if (!prepared) {
      setErrorMsg('Pilih atau ambil foto bagian tubuh terlebih dahulu.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await api.analyzeBodyIntervention(token, {
        imageBase64: prepared.base64,
        mimeType: prepared.mimeType,
        bodyPart,
        customBodyPart: bodyPart === 'Bagian Lainnya' ? customBodyPart.trim() : undefined,
        angle,
        painLevel,
        focusGoal,
        userNote,
        thumbnailDataUrl: prepared.thumbnailDataUrl,
      });
      onMemberUpdated(res.member);
      setActiveRecord(res.intervention);
      setPrepared(null);
      setPreviewUrl(null);
      setUserNote('');
      const savedLabel =
        res.intervention.bodyPart === 'Bagian Lainnya' && res.intervention.customBodyPart
          ? res.intervention.customBodyPart
          : res.intervention.bodyPart;
      setSuccessMsg(`Evaluasi area ${savedLabel} selesai disimpan.`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Gagal mengevaluasi foto bagian tubuh.');
    } finally {
      setSubmitting(false);
    }
  }

  const activeRecordAreaLabel = activeRecord
    ? activeRecord.bodyPart === 'Bagian Lainnya' && activeRecord.customBodyPart
      ? activeRecord.customBodyPart
      : activeRecord.bodyPart
    : null;
  const targetAreaForVideos = activeRecord?.bodyPart || bodyPart;
  const matchingVideos = videoRecommendations.filter(
    (v) =>
      v.targetBodyPart === targetAreaForVideos || v.targetBodyPart === 'Seluruh Tubuh',
  );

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

      <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* FORM UPLOAD BAGIAN TUBUH INTERVENSI */}
          <form onSubmit={handleSubmit} className="lg:col-span-5 space-y-4">
            <div>
              <p className="text-xs font-medium text-orange-600">
                Menu Upload Bagian Tertentu &amp; Bagian Lainnya
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
                Unggah Foto Bagian Tubuh Tertentu / Lainnya
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Pilih otot atau sendi tertentu yang ingin dievaluasi, atau pilih{' '}
                <span className="font-semibold text-slate-900">Bagian Lainnya</span> untuk menulis
                area tubuh spesifik secara bebas.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Pilih Bagian Tubuh Tertentu atau Bagian Lainnya
                </label>
                <span className="text-[11px] font-medium text-orange-600">
                  {BODY_AREAS.length} pilihan
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {BODY_AREAS.map((area) => {
                  const isOther = area === 'Bagian Lainnya';
                  const active = bodyPart === area;
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => setBodyPart(area)}
                      className={`min-h-[42px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer truncate ${
                        active
                          ? isOther
                            ? 'bg-orange-600 border-orange-600 text-white'
                            : 'bg-slate-900 border-slate-900 text-white'
                          : isOther
                            ? 'bg-orange-50 border-orange-200 text-orange-800 hover:bg-orange-100 col-span-2 sm:col-span-3'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      } ${active && isOther ? 'col-span-2 sm:col-span-3' : ''}`}
                    >
                      {isOther ? '+ Bagian Lainnya (Tulis Area Sendiri)' : area}
                    </button>
                  );
                })}
              </div>

              {bodyPart === 'Bagian Lainnya' && (
                <div className="p-3.5 rounded-2xl bg-orange-50/80 border border-orange-200 space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-800">
                    Tuliskan Bagian Tubuh Lainnya yang Ingin Diunggah
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={customBodyPart}
                    onChange={(e) => setCustomBodyPart(e.target.value)}
                    placeholder="Contoh: Pergelangan Tangan Kanan, Betis, Glutes, Trapezius..."
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-orange-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {CUSTOM_PART_SUGGESTIONS.map((sugg) => (
                      <button
                        key={sugg}
                        type="button"
                        onClick={() => setCustomBodyPart(sugg)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-orange-200 hover:bg-orange-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                      >
                        + {sugg}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Sudut Foto</label>
                <select
                  value={angle}
                  onChange={(e) => setAngle(e.target.value as BodyInterventionAngle)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                >
                  {ANGLES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Fokus Utama</label>
                <select
                  value={focusGoal}
                  onChange={(e) => setFocusGoal(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white"
                >
                  {FOCUS_GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-slate-700">
                  Tingkat Ketegangan / Ketidaknyamanan
                </label>
                <span className="font-mono font-bold text-orange-600 tabular-nums">
                  {painLevel} / 10
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                value={painLevel}
                onChange={(e) => setPainLevel(Number(e.target.value))}
                className="w-full accent-orange-600 cursor-pointer"
              />
            </div>

            <div>
              <input
                ref={galleryRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />
              <input
                ref={cameraRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileSelect(e.dataTransfer.files?.[0]);
                }}
                className="border-2 border-dashed border-slate-300 rounded-2xl p-4 bg-slate-50/70 text-center space-y-3"
              >
                {previewUrl ? (
                  <div className="space-y-2.5">
                    <img
                      src={previewUrl}
                      alt={`Pratinjau area ${selectedAreaLabel}`}
                      className="w-full max-h-56 object-contain rounded-xl mx-auto bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewUrl(null);
                        setPrepared(null);
                      }}
                      className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Ganti Foto Area
                    </button>
                  </div>
                ) : (
                  <div className="py-3 space-y-1.5">
                    <Upload className="w-6 h-6 text-slate-400 mx-auto" />
                    <p className="text-xs font-medium text-slate-700">
                      Unggah foto area <span className="font-bold text-slate-900">{selectedAreaLabel}</span> (
                      {angle})
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => galleryRef.current?.click()}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Galeri</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraRef.current?.click()}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Kamera HP</span>
                  </button>
                </div>
              </div>
            </div>

            <textarea
              rows={2}
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
              placeholder={`Ceritakan kondisi area ${selectedAreaLabel}, misalnya terasa kaku saat mengangkat beban...`}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />

            <button
              type="submit"
              disabled={submitting || !prepared}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Activity className="w-4 h-4" />
              <span>
                {submitting
                  ? `Menganalisis ${selectedAreaLabel}...`
                  : `Evaluasi ${selectedAreaLabel}`}
              </span>
            </button>
          </form>

          {/* REPORT & MATCHED VIDEO RECOMMENDATIONS */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              {activeRecord ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                    <div className="space-y-1.5">
                      <p className="text-xs text-slate-500 tabular-nums">
                        Area {activeRecordAreaLabel} · {activeRecord.angle} · Skala{' '}
                        {activeRecord.painLevel}/10 ·{' '}
                        {new Date(activeRecord.createdAt).toLocaleDateString('id-ID')}
                      </p>
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {activeRecord.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <p className="text-xs font-semibold text-orange-600">
                          {activeRecord.assessmentLabel}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleSpeak(
                              `bi-${activeRecord.id}`,
                              `Evaluasi ${activeRecordAreaLabel}. ${activeRecord.summary}. Latihan korektif: ${activeRecord.actionDrills.join('. ')}`,
                            )
                          }
                          className="min-h-[36px] px-3 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {speakingId === `bi-${activeRecord.id}` ? (
                            <>
                              <VolumeX className="w-3.5 h-3.5 text-orange-600" />
                              <span>Hentikan</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3.5 h-3.5 text-orange-600" />
                              <span>Dengarkan Coach</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    {activeRecord.imagePreviewDataUrl && (
                      <img
                        src={activeRecord.imagePreviewDataUrl}
                        alt={activeRecord.title}
                        className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    )}
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{activeRecord.summary}</p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {activeRecord.metrics.map((m, i) => (
                      <div key={i} className="bg-white border border-slate-200 rounded-xl p-3">
                        <p className="text-[11px] text-slate-500 truncate">{m.label}</p>
                        <p className="font-display font-bold text-sm text-slate-900 tabular-nums mt-0.5">
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                      <p className="text-xs font-bold text-emerald-700">Observasi Baik</p>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {activeRecord.strengths.map((s, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                      <p className="text-xs font-bold text-orange-700">Koreksi & Pembatasan</p>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {activeRecord.corrections.map((c, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="font-mono font-bold text-orange-600">{idx + 1}.</span>
                            <span>{c}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                    <p className="text-xs font-bold text-slate-900">
                      Protokol Latihan Intervensi
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {activeRecord.actionDrills.map((d, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Dumbbell className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="pt-2 border-t border-slate-100 text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">Pemulihan Jaringan: </span>
                      {activeRecord.nutritionTip}
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center space-y-2">
                  <Camera className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="font-display font-bold text-base text-slate-900">
                    Belum Ada Foto Intervensi Bagian Tubuh
                  </p>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Pilih bagian tubuh target (misal Bahu, Lutut, atau Punggung Bawah) lalu unggah
                    foto untuk mendapatkan koreksi biomekanik & protokol latihan.
                  </p>
                </div>
              )}
            </div>

            {/* MATCHED COACH VIDEO RECOMMENDATIONS FOR THIS BODY AREA */}
            {matchingVideos.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-orange-600" />
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    Video Rekomendasi Admin untuk Area {activeRecordAreaLabel || selectedAreaLabel}
                  </h3>
                </div>
                <div className="divide-y divide-slate-100">
                  {matchingVideos.slice(0, 3).map((vid) => {
                    const hasUrl = Boolean(parseSafeVideoUrl(vid.videoUrl));
                    return (
                      <div key={vid.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {vid.category} · {vid.durationMinutes} mnt · {vid.estimatedCalories} kkal
                          </p>
                          <p className="font-semibold text-sm text-slate-900 truncate">
                            {vid.title}
                          </p>
                        </div>
                        {hasUrl && (
                          <button
                            type="button"
                            onClick={() => onPlayVideo(vid)}
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Putar Video</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SAVED INTERVENTION HISTORY */}
      {interventions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Riwayat Foto Intervensi Tubuh ({interventions.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {interventions.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveRecord(item)}
                className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  activeRecord?.id === item.id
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
                  <p className="text-[11px] text-slate-500 truncate tabular-nums">
                    {item.bodyPart === 'Bagian Lainnya' && item.customBodyPart
                      ? item.customBodyPart
                      : item.bodyPart}{' '}
                    · Skala {item.painLevel}/10
                  </p>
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
  );
}
