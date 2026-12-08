import { GoogleGenAI, Type } from '@google/genai';
import {
  BodyInterventionAngle,
  BodyInterventionArea,
  CoachMessage,
  MealItem,
  PhotoAnalysisMode,
  PublicMemberProfile,
  WorkoutDay,
} from '../src/types/gym.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum tersedia di environment server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function analyzeMemberPhoto(params: {
  imageBase64: string;
  mimeType: string;
  mode: PhotoAnalysisMode;
  userNote: string;
  member: PublicMemberProfile;
}): Promise<{
  title: string;
  summary: string;
  assessmentLabel: string;
  strengths: string[];
  corrections: string[];
  actionDrills: string[];
  nutritionTip: string;
  metrics: { label: string; value: string }[];
}> {
  const ai = getGeminiClient();

  const modeDescriptions: Record<PhotoAnalysisMode, string> = {
    posture:
      'Analisis postur tubuh untuk kesiapan latihan beban, keselarasan bahu/skapula/pinggul/tulang belakang, proporsi massa otot, serta koreksi sebelum angkatan berat.',
    form:
      'Analisis biomekanik teknik angkatan beban (Squat, Bench Press, Deadlift, Overhead Press, Row): jalur barbel (bar path), sudut sendi lutut/pinggul/siku, bracing core, dan risiko cedera di bawah beban.',
    meal:
      'Analisis komposisi makanan pada foto untuk mendukung pemulihan latihan beban: estimasi kalori, kecukupan protein pembangun otot, karbohidrat energi latihan, lemak, serta saran penyesuaian porsi.',
  };

  const systemInstruction = `Anda adalah Coach Raka Pratama (CSCS), pelatih kekuatan (Strength & Hypertrophy Coach) dan spesialis nutrisi latihan beban bersertifikat di Kineta Coach.
Berikan analisis foto yang tajam, realistis, empatik, praktis, dan berbasis ilmu biomekanik latihan beban dalam bahasa Indonesia yang natural.
Data lifter/member saat ini:
- Nama: ${params.member.name}
- Tujuan utama: ${params.member.goal}
- Level angkatan: ${params.member.level}
- Tinggi/Berat: ${params.member.heightCm} cm / ${params.member.weightKg} kg (Target: ${params.member.targetWeightKg} kg)
- Target Kalori Harian: ${params.member.dailyCalories} kkal (Protein ${params.member.proteinTargetG}g)

Jika foto tidak jelas atau bukan subjek angkatan beban/postur/makanan, tetap jelaskan dengan sopan di ringkasan apa yang terlihat dan arahkan foto ulang yang lebih ideal.`;

  const prompt = `Mode analisis: ${modeDescriptions[params.mode]}
Catatan member: "${params.userNote || 'Tidak ada catatan tambahan'}"
Analisislah gambar terlampir secara menyeluruh dan kembalikan JSON sesuai skema.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.imageBase64,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Judul singkat hasil analisis dalam bahasa Indonesia (maks 8 kata).',
          },
          summary: {
            type: Type.STRING,
            description: 'Ringkasan analisis profesional trainer 2–3 kalimat.',
          },
          assessmentLabel: {
            type: Type.STRING,
            description: 'Label evaluasi singkat, misal "Postur Baik · Perlu Aktivasi Core" atau "Porsi Protein Cukup · Kalori Seimbang".',
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 sampai 3 poin positif yang sudah baik pada foto.',
          },
          corrections: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 sampai 3 poin perbaikan spesifik yang perlu diperhatikan.',
          },
          actionDrills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2 sampai 3 langkah latihan/tindakan praktis yang bisa langsung dilakukan.',
          },
          nutritionTip: {
            type: Type.STRING,
            description: '1 saran nutrisi atau pemulihan yang relevan dengan target member.',
          },
          metrics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING },
              },
              required: ['label', 'value'],
            },
            description: '3 sampai 4 metrik terukur (misal untuk makanan: Kalori, Protein, Karbo, Lemak; untuk form/postur: Keseimbangan Bahu, Stabilitas Core, Sudut Lutut/Pinggul).',
          },
        },
        required: [
          'title',
          'summary',
          'assessmentLabel',
          'strengths',
          'corrections',
          'actionDrills',
          'nutritionTip',
          'metrics',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}

export async function generatePersonalizedProgram(params: {
  member: PublicMemberProfile;
  equipment: string;
  focusNote: string;
}): Promise<{ workoutPlan: WorkoutDay[]; mealPlan: MealItem[] }> {
  const ai = getGeminiClient();

  const prompt = `Buat ulang jadwal LATIHAN BEBAN (Resistance / Strength & Hypertrophy Training) 7 hari (Senin sampai Minggu, index 0 sampai 6) dan 4 slot rencana makan tinggi protein untuk member:
- Nama: ${params.member.name}
- Tujuan: ${params.member.goal}
- Level: ${params.member.level}
- Berat saat ini: ${params.member.weightKg} kg, Target: ${params.member.targetWeightKg} kg
- Target Kalori: ${params.member.dailyCalories} kkal, Protein: ${params.member.proteinTargetG}g, Karbo: ${params.member.carbsTargetG}g, Lemak: ${params.member.fatTargetG}g
- Ketersediaan Alat Beban: ${params.equipment}
- Permintaan khusus / cedera: ${params.focusNote || 'Tidak ada'}

Pastikan program fokus pada latihan beban (compound & isolasi dengan set, rentang repetisi hipertrofi/kekuatan, rest timer, dan RPE terukur). Hari Minggu (dayIndex 6) dan Rabu adalah hari pemulihan/mobilitas sendi atau evaluasi beban. Gunakan nama gerakan dan cue teknik angkatan berbahasa Indonesia.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'Anda adalah pelatih kekuatan & latihan beban bersertifikat CSCS. Kembalikan program latihan beban terstruktur dan menu makanan tinggi protein Indonesia yang akurat secara ilmiah dalam format JSON.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          workoutPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                dayIndex: { type: Type.INTEGER },
                dayLabel: { type: Type.STRING },
                focusTitle: { type: Type.STRING },
                estimatedMinutes: { type: Type.INTEGER },
                isRestDay: { type: Type.BOOLEAN },
                exercises: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      sets: { type: Type.STRING },
                      reps: { type: Type.STRING },
                      restSeconds: { type: Type.INTEGER },
                      rpe: { type: Type.STRING },
                      cue: { type: Type.STRING },
                    },
                    required: ['id', 'name', 'sets', 'reps', 'restSeconds', 'rpe', 'cue'],
                  },
                },
              },
              required: ['dayIndex', 'dayLabel', 'focusTitle', 'estimatedMinutes', 'exercises'],
            },
          },
          mealPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                slot: { type: Type.STRING },
                title: { type: Type.STRING },
                calories: { type: Type.INTEGER },
                proteinG: { type: Type.INTEGER },
                carbsG: { type: Type.INTEGER },
                fatG: { type: Type.INTEGER },
                notes: { type: Type.STRING },
              },
              required: ['id', 'slot', 'title', 'calories', 'proteinG', 'carbsG', 'fatG', 'notes'],
            },
          },
        },
        required: ['workoutPlan', 'mealPlan'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return parsed;
}

export async function chatWithVirtualCoach(params: {
  member: PublicMemberProfile;
  history: CoachMessage[];
  userMessage: string;
}): Promise<string> {
  const ai = getGeminiClient();
  const latestPhoto = params.member.photoAnalyses[0];
  const completedCount = Object.values(params.member.completedExercises).filter(Boolean).length;

  const systemInstruction = `Anda adalah Coach Raka Pratama, Personal Trainer Virtual profesional untuk ${params.member.name}.
Konteks member:
- Paket: ${params.member.planName}
- Tujuan: ${params.member.goal} (Level ${params.member.level})
- Data tubuh: ${params.member.heightCm} cm, berat saat ini ${params.member.weightKg} kg, target ${params.member.targetWeightKg} kg
- Target Harian: ${params.member.dailyCalories} kkal | P ${params.member.proteinTargetG}g | K ${params.member.carbsTargetG}g | L ${params.member.fatTargetG}g
- Latihan selesai minggu ini: ${completedCount} item latihan
${latestPhoto ? `- Ringkasan analisis foto terakhir (${latestPhoto.modeLabel}): ${latestPhoto.title} — ${latestPhoto.summary}` : '- Belum ada foto yang diunggah untuk analisis.'}

Jawab pertanyaan member dengan bahasa Indonesia yang hangat, tegas, profesional, langsung ke inti solusi, dan berikan saran teknis yang aman serta terukur.`;

  const recentTranscript = params.history
    .slice(-8)
    .map((m) => `${m.sender === 'user' ? 'Member' : 'Coach Raka'}: ${m.text}`)
    .join('\n');

  const prompt = `${recentTranscript ? `Riwayat percakapan sebelumnya:\n${recentTranscript}\n\n` : ''}Pesan baru Member: ${params.userMessage}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
    },
  });

  return (
    response.text?.trim() ||
    'Saya siap membantu menyesuaikan latihan dan nutrisi Anda. Bisa ceritakan kendala spesifik yang Anda rasakan hari ini?'
  );
}

export async function analyzeBodyPartIntervention(params: {
  imageBase64: string;
  mimeType: string;
  bodyPart: BodyInterventionArea;
  customBodyPart?: string;
  angle: BodyInterventionAngle;
  painLevel: number;
  focusGoal: string;
  userNote: string;
  member: PublicMemberProfile;
}): Promise<{
  title: string;
  summary: string;
  assessmentLabel: string;
  strengths: string[];
  corrections: string[];
  actionDrills: string[];
  nutritionTip: string;
  metrics: { label: string; value: string }[];
}> {
  const ai = getGeminiClient();
  const targetAreaLabel =
    params.bodyPart === 'Bagian Lainnya' && params.customBodyPart?.trim()
      ? params.customBodyPart.trim()
      : params.bodyPart;

  const systemInstruction = `Anda adalah Coach Raka Pratama (CSCS), spesialis biomekanik latihan beban, koreksi postur, dan rehabilitasi sendi di Kineta Coach.
Member mengunggah foto spesifik untuk bagian tubuh yang sedang diintervensi / difokuskan selama menjalani program latihan beban.
Data lifter/member:
- Nama: ${params.member.name}
- Tujuan: ${params.member.goal} (Level ${params.member.level})
- Tinggi/Berat: ${params.member.heightCm} cm / ${params.member.weightKg} kg
- Bagian Tubuh Intervensi: ${targetAreaLabel} (${params.angle})
- Tingkat Ketegangan/Nyeri Saat Angkat Beban (1-10): ${params.painLevel}
- Fokus Intervensi: ${params.focusGoal}

Berikan evaluasi biomekanik terarah yang aman untuk latihan beban (penyesuaian grip, stance, rentang gerak/ROM, tempo, beban aman, dan latihan pemanasan/penguatan spesifik) tanpa mendiagnosis medis klinis, dalam bahasa Indonesia.`;

  const prompt = `Analisis foto bagian tubuh "${targetAreaLabel}" dari sudut "${params.angle}".
Skala ketidaknyamanan/ketegangan: ${params.painLevel}/10.
Target intervensi: ${params.focusGoal}.
Catatan member: "${params.userNote || 'Tidak ada catatan tambahan'}"
Kembalikan JSON terstruktur sesuai skema.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.imageBase64,
          },
        },
        { text: prompt },
      ],
    },
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Judul singkat evaluasi area intervensi dalam bahasa Indonesia.',
          },
          summary: {
            type: Type.STRING,
            description: 'Ringkasan observasi postur/simetri area target dalam 2-3 kalimat.',
          },
          assessmentLabel: {
            type: Type.STRING,
            description: 'Status singkat misal "Intervensi Prioritas · Mobilitas Bahu & Skapula".',
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2-3 hal positif pada keselarasan atau proporsi area tubuh tersebut.',
          },
          corrections: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '2-3 titik fokus koreksi atau pembatasan gerakan sementara.',
          },
          actionDrills: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 latihan korektif / intervensi lengkap dengan set dan repetisi.',
          },
          nutritionTip: {
            type: Type.STRING,
            description: '1 saran pemulihan jaringan, hidrasi, atau anti-inflamasi alami.',
          },
          metrics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                value: { type: Type.STRING },
              },
              required: ['label', 'value'],
            },
            description: '4 metrik evaluasi area target (misal Simetri Kiri/Kanan, Beban Aman, Intensitas Koreksi, Estimasi Pemulihan).',
          },
        },
        required: [
          'title',
          'summary',
          'assessmentLabel',
          'strengths',
          'corrections',
          'actionDrills',
          'nutritionTip',
          'metrics',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim());
}
