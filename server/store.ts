import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  ActivityLog,
  AdminAssignedVideo,
  AdminOverviewData,
  BodyInterventionArea,
  ClubLeaderboardEntry,
  CoachProfile,
  EmailDispatch,
  ExerciseItem,
  ExperienceLevel,
  FitnessGoal,
  JoomlaModuleConfig,
  MealItem,
  MembershipPlan,
  MembershipPlanId,
  PaymentMethod,
  PaymentRecord,
  PortalArticle,
  PortalProgram,
  PublicMemberProfile,
  PublicTrainerProfile,
  Testimonial,
  TrainerAccessScope,
  TrainerOverviewData,
  VideoCategory,
  VideoRecommendation,
  WorkoutDay,
} from '../src/types/gym.ts';

export interface StoredMember extends PublicMemberProfile {
  accessCodeHash: string;
  accessCodeSalt: string;
}

export interface StoredTrainer extends PublicTrainerProfile {
  passwordHash: string;
  passwordSalt: string;
}

export interface AdminCredential {
  hash: string;
  salt: string;
  claimedAt: string;
}

interface DatabaseSchema {
  members: StoredMember[];
  trainers?: StoredTrainer[];
  payments: PaymentRecord[];
  emailDispatches: EmailDispatch[];
  adminCredential?: AdminCredential;
  coachProfile?: CoachProfile;
  plans?: MembershipPlan[];
  programs?: PortalProgram[];
  videoRecommendations?: VideoRecommendation[];
  joomlaModules?: JoomlaModuleConfig[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'kineta_coach_db.json');

export const MIN_REGISTRATION_PRICE_IDR = 0;

export const DEFAULT_COACH_PROFILE: CoachProfile = {
  name: 'Coach Raka Pratama, CSCS',
  title: 'Head Strength & Resistance Training Coach',
  experienceYears: 8,
  activeClients: 340,
  completionRate: '94%',
  location: 'Jakarta Selatan & Virtual Strength Coaching',
  bio: 'Spesialis latihan beban, hipertrofi otot, dan powerbuilding untuk lebih dari 340 klien dari pemula hingga lifter berpengalaman dengan progresi beban terukur, koreksi form multi-sudut, serta nutrisi tinggi protein.',
};

export const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: 'elite',
    name: 'Elite Transformation',
    tagline: 'Akses penuh program latihan beban, analisis foto AI & pendampingan Coach — 100% Gratis',
    priceIdr: 0,
    minPriceIdr: 0,
    billingCycle: 'Gratis Selamanya',
    recommended: true,
    features: [
      'Akses penuh Virtual Strength Coach 100% gratis tanpa biaya langganan',
      'Evaluasi biomekanik foto multi-sudut untuk bagian tubuh tertentu & bagian lainnya',
      'Penyesuaian periodisasi mingguan berbasis RPE & tonase beban',
      'Pendampingan 1-on-1 & rekomendasi video langsung dari Coach Raka Pratama, CSCS',
    ],
  },
];

export const PORTAL_PROGRAMS: PortalProgram[] = [
  {
    id: 'prog-hypertrophy',
    category: 'Hipertrofi',
    title: 'Upper / Lower Powerbuilding & Hipertrofi',
    subtitle: 'Progresi beban barbel & dumbbell terukur untuk kepadatan otot maksimal',
    durationWeeks: 12,
    sessionsPerWeek: 4,
    level: 'Menengah',
    highlights: [
      'Fokus angkatan compound utama (Squat, Bench, RDL, Row) + isolasi simetri',
      'Kontrol tempo eksentrik 3 detik & progresi beban mingguan berbasis RPE',
      'Ideal untuk gym komersial maupun home gym dengan rak beban & dumbbell',
    ],
    recommendedPlanId: 'elite',
  },
  {
    id: 'prog-fatloss',
    category: 'Fat Loss',
    title: 'Strength-First Lean Cut Protocol',
    subtitle: 'Pertahankan massa otot dan kekuatan angkatan saat fase defisit kalori',
    durationWeeks: 8,
    sessionsPerWeek: 4,
    level: 'Pemula',
    highlights: [
      'Latihan beban penuh berintensitas terukur agar otot tidak menyusut',
      'Defisit kalori presisi dengan asupan protein tinggi (1.8–2.2 g/kg)',
      'Audit foto angkatan & komposisi tubuh mingguan',
    ],
    recommendedPlanId: 'elite',
  },
  {
    id: 'prog-nutrition',
    category: 'Nutrisi',
    title: 'High-Protein Lifter Macro Blueprint',
    subtitle: 'Strategi nutrisi pendukung pemulihan otot & tenaga di ruang beban',
    durationWeeks: 8,
    sessionsPerWeek: 7,
    level: 'Pemula',
    highlights: [
      'Menu tinggi protein berbahan lokal untuk pemulihan mikro-robekan otot',
      'Pengaturan karbohidrat pre-workout agar energi angkatan tetap puncak',
      'Analisis kalori & makro instan cukup dari foto piring',
    ],
    recommendedPlanId: 'elite',
  },
  {
    id: 'prog-mobility',
    category: 'Mobilitas',
    title: 'Lifter Joint Prep & Biomechanical Fix',
    subtitle: 'Buka mobilitas bahu, pinggul & pergelangan demi angkatan bebas nyeri',
    durationWeeks: 6,
    sessionsPerWeek: 3,
    level: 'Pemula',
    highlights: [
      'Koreksi posisi bahu saat bench press dan overhead press',
      'Aktivasi core bracing 360° & stabilitas lutut saat deep squat',
      'Mengurangi ketegangan punggung bawah ketika deadlift dan barbell row',
    ],
    recommendedPlanId: 'elite',
  },
];

export const PORTAL_ARTICLES: PortalArticle[] = [
  {
    id: 'art-1',
    moduleTag: 'Metodologi Pelatihan',
    title: 'Mengapa Progresi Beban Mengalahkan Variasi Gerakan Acak',
    excerpt: 'Banyak member mengganti latihan setiap minggu tanpa mencatat beban. Ini alasan struktur 8–12 minggu menghasilkan transformasi nyata.',
    readTime: '4 menit baca',
    publishedAt: 'Desember 2026',
    body: [
      'Tubuh manusia beradaptasi terhadap stimulus mekanis yang konsisten dan terukur. Jika latihan berubah setiap hari tanpa pencatatan repetisi dan beban, sistem saraf dan jaringan otot tidak mendapatkan sinyal progresi yang jelas.',
      'Di Kineta Coach, setiap sesi berfokus pada 4–5 gerakan inti dengan rentang repetisi spesifik dan target RPE (Rate of Perceived Exertion) antara 7 hingga 9.',
      'Melalui dashboard member, Anda cukup menandai set selesai dan mengunggah foto teknik gerakan jika merasa ada ketegangan sendi yang tidak wajar untuk segera dikoreksi.',
    ],
  },
  {
    id: 'art-2',
    moduleTag: 'Nutrisi & Pemulihan',
    title: 'Panduan Target Protein Realistis untuk Pekerja Sibuk',
    excerpt: 'Cara memenuhi 1.6–2.0 gram protein per kilogram berat badan menggunakan menu harian Nusantara tanpa stres menghitung manual.',
    readTime: '3 menit baca',
    publishedAt: 'Desember 2026',
    body: [
      'Protein menjaga massa otot tetap utuh saat defisit kalori sekaligus meningkatkan rasa kenyang lebih lama dibanding karbohidrat sederhana.',
      'Gunakan pola 3 kali makan utama plus 1 camilan tinggi protein. Kombinasi dada ayam, ikan kembung, tempe, telur rebus, dan tahu putih sudah mampu menutup kebutuhan harian dengan biaya hemat.',
      'Gunakan fitur Analisis Foto Makanan di akun member Anda untuk mendapatkan estimasi cepat komposisi protein dan kalori langsung dari foto menu Anda.',
    ],
  },
  {
    id: 'art-3',
    moduleTag: 'Panduan Akses Member',
    title: 'Cara Aktivasi Kode Akses Gratis via Email & Mulai Evaluasi Foto Awal',
    excerpt: 'Langkah singkat setelah mendaftar gratis hingga sesi konsultasi pertama bersama Virtual Coach.',
    readTime: '2 menit baca',
    publishedAt: 'Desember 2026',
    body: [
      'Setelah menyelesaikan pendaftaran gratis (Rp 0) tanpa biaya apa pun, sistem kami langsung mengirimkan kode akses unik ke alamat email Anda.',
      'Masuk melalui tab Login Member menggunakan email terdaftar dan kode akses tersebut. Program latihan beban dan target kalori langsung terhitung otomatis berdasarkan data tinggi, berat, usia, dan tujuan Anda.',
      'Langkah pertama yang direkomendasikan adalah mengunggah foto bagian tubuh yang ingin difokuskan di menu Foto Bagian Tubuh Intervensi agar Virtual Coach memiliki patokan awal.',
    ],
  },
];

export const PORTAL_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    name: 'Dimas Pradipta',
    role: 'Product Manager · Jakarta',
    beforeStat: '84.5 kg',
    afterStat: '74.2 kg',
    duration: '14 minggu',
    quote: 'Koreksi form squat lewat analisis foto membuat nyeri lutut saya hilang di minggu ketiga, dan jadwal 45 menitnya pas di sela jam kantor.',
  },
  {
    id: 'test-2',
    name: 'Nadia Kusuma',
    role: 'Arsitek · Bandung',
    beforeStat: 'Lingkar pinggang 81 cm',
    afterStat: '71 cm · Deadlift 70 kg',
    duration: '12 minggu',
    quote: 'Fitur analisis foto makanan membantu saya tetap menikmati masakan rumah tanpa menebak-nebak porsi protein harian.',
  },
  {
    id: 'test-3',
    name: 'Bima Santoso',
    role: 'Dokter Umum · Surabaya',
    beforeStat: '61.0 kg',
    afterStat: '67.8 kg massa padat',
    duration: '16 minggu',
    quote: 'Meski jadwal jaga malam tidak menentu, Virtual Coach selalu menyesuaikan volume latihan saat energi saya sedang turun.',
  },
];

export const PORTAL_FAQS = [
  {
    q: 'Apakah seluruh fitur Elite Transformation dan Virtual Coach benar-benar gratis?',
    a: 'Ya, 100% gratis (Rp 0 selamanya). Anda cukup mendaftar menggunakan email aktif untuk langsung menerima kode akses member tanpa biaya langganan ataupun kartu kredit.',
  },
  {
    q: 'Bagaimana cara mendapatkan akses login setelah mendaftar?',
    a: 'Begitu pendaftaran gratis dikonfirmasi, sistem langsung menerbitkan kode akses member unik dan mengirimkannya ke email Anda. Anda dapat langsung menyalin kode tersebut untuk login.',
  },
  {
    q: 'Foto apa saja yang bisa diunggah untuk dianalisis?',
    a: 'Anda dapat memilih bagian tubuh tertentu (Dada, Punggung, Bahu, Lutut, Lengan, Paha, dll.), menuliskan Bagian Lainnya secara bebas, mengunggah foto teknik angkatan beban, maupun foto piring makanan harian.',
  },
];

export const DEFAULT_VIDEO_RECOMMENDATIONS: VideoRecommendation[] = [
  {
    id: 'vid-shoulder-mob',
    title: 'Retraksi Skapula & Teknik Bench Press Aman Bahu',
    category: 'Hipertrofi',
    targetBodyPart: 'Bahu',
    level: 'Pemula',
    durationMinutes: 12,
    estimatedCalories: 85,
    videoUrl: 'https://www.youtube.com/watch?v=rT7DgCr-3pg',
    coachCue: 'Kunci bahu ke bawah dan belakang menempel bangku, bentuk sudut siku 45 derajat dari torso sebelum menurunkan barbel.',
    featured: true,
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'vid-knee-squat',
    title: 'Barbell Back Squat & Tracking Lutut Bebas Nyeri',
    category: 'Hipertrofi',
    targetBodyPart: 'Lutut',
    level: 'Menengah',
    durationMinutes: 16,
    estimatedCalories: 145,
    videoUrl: 'https://www.youtube.com/watch?v=ultWZbUMPL8',
    coachCue: 'Bracing perut 360 derajat sebelum turun, arahkan lutut sejajar jari kaki dan jaga jalur barbel lurus di tengah telapak kaki.',
    featured: true,
    createdAt: '2026-12-02T08:00:00.000Z',
  },
  {
    id: 'vid-lower-back',
    title: 'Romanian Deadlift (RDL) & Penguatan Punggung Bawah',
    category: 'Rehabilitasi Sendi',
    targetBodyPart: 'Punggung Bawah',
    level: 'Menengah',
    durationMinutes: 15,
    estimatedCalories: 130,
    videoUrl: 'https://www.youtube.com/watch?v=2_e4I-brfqs',
    coachCue: 'Dorong pinggul lurus ke belakang sambil menjaga punggung netral dan barbel tetap menempel paha hingga terasa regangan hamstring.',
    featured: true,
    createdAt: '2026-12-03T08:00:00.000Z',
  },
  {
    id: 'vid-upper-pull',
    title: 'Progresi Pull-Up, Lat Pulldown & Barbell Row untuk Punggung Lebar',
    category: 'Hipertrofi',
    targetBodyPart: 'Seluruh Tubuh',
    level: 'Menengah',
    durationMinutes: 18,
    estimatedCalories: 155,
    videoUrl: 'https://www.youtube.com/watch?v=FWJR5Ve8bnQ',
    coachCue: 'Tarik siku ke arah kantong celana belakang dan tahan puncak kontraksi otot lats selama 1 detik penuh.',
    featured: false,
    createdAt: '2026-12-04T08:00:00.000Z',
  },
];

export const DEFAULT_JOOMLA_MODULES: JoomlaModuleConfig[] = [
  {
    id: 'mod_kineta_hero',
    position: 'top-a · Hero & Profil Pelatih',
    title: 'Profil Coach Raka & CTA Elite Transformation',
    description: 'Menampilkan kredensial CSCS, metrik keberhasilan klien, dan tombol pendaftaran gratis instan.',
    enabled: true,
  },
  {
    id: 'mod_kineta_tdee',
    position: 'sidebar-a · Kalkulator TDEE & BMI',
    title: 'Kalkulator BMI, BMR & Zona Detak Jantung',
    description: 'Modul kalkulator interaktif bergaya ekstensi Joomla untuk menghitung kebutuhan kalori harian pengunjung.',
    enabled: true,
  },
  {
    id: 'mod_kineta_programs',
    position: 'main-top · Katalog Kurikulum',
    title: 'Katalog Program Latihan Modular',
    description: 'Grid program terfilter (Hipertrofi, Fat Loss, Nutrisi, Mobilitas) dengan detail kurikulum mingguan.',
    enabled: true,
  },
  {
    id: 'mod_kineta_video_hub',
    position: 'main-bottom · Pustaka Video Admin',
    title: 'Rekomendasi Video Latihan & Intervensi Sendi',
    description: 'Menyalurkan daftar video latihan pilihan Admin langsung ke halaman publik dan dashboard member.',
    enabled: true,
  },
  {
    id: 'mod_kineta_strava_club',
    position: 'bottom-a · Komunitas & Leaderboard',
    title: 'Klub Pelacakan Kalori & Tantangan Mingguan',
    description: 'Widget peringkat kalori terbakar dan durasi latihan mingguan bergaya komunitas Strava.',
    enabled: true,
  },
];

function ensureDbFile(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = {
      members: [],
      trainers: [],
      payments: [],
      emailDispatches: [],
      coachProfile: DEFAULT_COACH_PROFILE,
      plans: MEMBERSHIP_PLANS,
      programs: PORTAL_PROGRAMS,
      videoRecommendations: DEFAULT_VIDEO_RECOMMENDATIONS,
      joomlaModules: DEFAULT_JOOMLA_MODULES,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  const parsed = JSON.parse(raw) as DatabaseSchema;

  let changed = false;
  // Sync plan defaults to 100% Free Elite Transformation if previous paid seed existed
  if (
    !parsed.plans ||
    parsed.plans.length !== 1 ||
    parsed.plans[0]?.id !== 'elite' ||
    parsed.plans[0]?.priceIdr !== 0 ||
    parsed.plans[0]?.billingCycle !== 'Gratis Selamanya'
  ) {
    parsed.plans = MEMBERSHIP_PLANS;
    changed = true;
  }
  if (!parsed.coachProfile || parsed.coachProfile.title === 'Head Strength & Body Transformation Coach') {
    parsed.coachProfile = DEFAULT_COACH_PROFILE;
    parsed.programs = PORTAL_PROGRAMS;
    parsed.videoRecommendations = DEFAULT_VIDEO_RECOMMENDATIONS;
    changed = true;
  }
  if (!parsed.programs) {
    parsed.programs = PORTAL_PROGRAMS;
    changed = true;
  }
  if (!parsed.videoRecommendations) {
    parsed.videoRecommendations = DEFAULT_VIDEO_RECOMMENDATIONS;
    changed = true;
  }
  if (!parsed.joomlaModules) {
    parsed.joomlaModules = DEFAULT_JOOMLA_MODULES;
    changed = true;
  } else {
    const heroMod = parsed.joomlaModules.find((m) => m.id === 'mod_kineta_hero');
    if (heroMod && heroMod.description.includes('50.000')) {
      heroMod.description = DEFAULT_JOOMLA_MODULES[0].description;
      changed = true;
    }
  }
  if (changed) {
    writeDb(parsed);
  }
  return parsed;
}

function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function hashAccessCode(code: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(code.trim().toUpperCase(), salt, 64).toString('hex');
  return { hash, salt };
}

export function verifyAccessCode(code: string, expectedHash: string, salt: string): boolean {
  const { hash } = hashAccessCode(code, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function hashSecret(secret: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { hash, salt };
}

export function verifySecret(secret: string, expectedHash: string, salt: string): boolean {
  const { hash } = hashSecret(secret, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getPublicPortalCatalog() {
  const db = ensureDbFile();
  return {
    coach: db.coachProfile || DEFAULT_COACH_PROFILE,
    plans: db.plans || MEMBERSHIP_PLANS,
    programs: db.programs || PORTAL_PROGRAMS,
    articles: PORTAL_ARTICLES,
    testimonials: PORTAL_TESTIMONIALS,
    faqs: PORTAL_FAQS,
    videoRecommendations: db.videoRecommendations || DEFAULT_VIDEO_RECOMMENDATIONS,
    joomlaModules: db.joomlaModules || DEFAULT_JOOMLA_MODULES,
  };
}

export function isAdminConfigured(): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) return true;
  const db = ensureDbFile();
  return Boolean(db.adminCredential?.hash && db.adminCredential?.salt);
}

export function claimAdminPasscode(passcode: string): boolean {
  const db = ensureDbFile();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass || db.adminCredential) {
    return false;
  }
  const { hash, salt } = hashSecret(passcode);
  db.adminCredential = {
    hash,
    salt,
    claimedAt: new Date().toISOString(),
  };
  writeDb(db);
  return true;
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = crypto.createHash('sha256').update(passcode).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  const db = ensureDbFile();
  if (!db.adminCredential) return false;
  return verifySecret(passcode, db.adminCredential.hash, db.adminCredential.salt);
}

export function calculateNutritionTargets(params: {
  weightKg: number;
  heightCm: number;
  age: number;
  goal: FitnessGoal;
}) {
  const bmr = 10 * params.weightKg + 6.25 * params.heightCm - 5 * params.age - 40;
  const tdee = Math.round(bmr * 1.45);
  let dailyCalories = tdee;
  if (params.goal === 'Turun Berat Badan') dailyCalories = Math.max(1450, tdee - 400);
  else if (params.goal === 'Tambah Massa Otot') dailyCalories = tdee + 300;
  else if (params.goal === 'Body Recomposition') dailyCalories = tdee - 100;

  const proteinTargetG = Math.round(params.weightKg * 1.85);
  const fatTargetG = Math.round((dailyCalories * 0.27) / 9);
  const carbsTargetG = Math.max(
    90,
    Math.round((dailyCalories - proteinTargetG * 4 - fatTargetG * 9) / 4),
  );

  return {
    dailyCalories,
    proteinTargetG,
    carbsTargetG,
    fatTargetG,
  };
}

export function buildDefaultWorkoutPlan(goal: FitnessGoal, level: ExperienceLevel): WorkoutDay[] {
  const setsSuffix = level === 'Pemula' ? '3 set' : level === 'Menengah' ? '4 set' : '4–5 set';
  const isHypertrophy = goal === 'Tambah Massa Otot' || goal === 'Body Recomposition';

  return [
    {
      dayIndex: 0,
      dayLabel: 'Senin',
      focusTitle: isHypertrophy ? 'Upper Push (Dada, Bahu & Trisep)' : 'Full Body Compound Strength A',
      estimatedMinutes: 55,
      exercises: [
        {
          id: 'mon-1',
          name: 'Barbell Flat Bench Press',
          sets: setsSuffix,
          reps: isHypertrophy ? '6–8' : '8–10',
          restSeconds: 120,
          rpe: 'RPE 8',
          cue: 'Tarik tulang belikat rapat ke bangku, turunkan barbel terkontrol ke garis dada bawah.',
        },
        {
          id: 'mon-2',
          name: 'Incline Dumbbell Press',
          sets: setsSuffix,
          reps: '8–12',
          restSeconds: 90,
          rpe: 'RPE 8.5',
          cue: 'Gunakan sudut bangku 30 derajat, kontrol fase turun 2 detik penuh.',
        },
        {
          id: 'mon-3',
          name: 'Seated Overhead Dumbbell Press',
          sets: '3 set',
          reps: '8–10',
          restSeconds: 90,
          rpe: 'RPE 8',
          cue: 'Kunci rongga perut dan glutes agar punggung bawah tetap stabil.',
        },
        {
          id: 'mon-4',
          name: 'Cable Lateral Raise + Rope Triceps Pushdown',
          sets: '3 set',
          reps: '12–15',
          restSeconds: 60,
          rpe: 'RPE 9',
          cue: 'Hindari ayunan pinggul, fokus ketegangan murni pada bahu samping dan trisep.',
        },
      ],
    },
    {
      dayIndex: 1,
      dayLabel: 'Selasa',
      focusTitle: 'Lower Quad Focus (Squat & Kaki Depan)',
      estimatedMinutes: 55,
      exercises: [
        {
          id: 'tue-1',
          name: 'Barbell Back Squat / Hack Squat',
          sets: setsSuffix,
          reps: '6–8',
          restSeconds: 150,
          rpe: 'RPE 8',
          cue: 'Tarik napas perut (bracing), jaga lutut searah jari kaki hingga paha sejajar lantai.',
        },
        {
          id: 'tue-2',
          name: 'Leg Press 45°',
          sets: '3 set',
          reps: '10–12',
          restSeconds: 90,
          rpe: 'RPE 8.5',
          cue: 'Jangan angkat pinggul dari sandaran pada posisi bawah terdalam.',
        },
        {
          id: 'tue-3',
          name: 'Leg Extension & Seated Calf Raise',
          sets: '3 set',
          reps: '12–15',
          restSeconds: 60,
          rpe: 'RPE 9',
          cue: 'Tahan kontraksi puncak selama 1 detik di setiap repetisi.',
        },
      ],
    },
    {
      dayIndex: 2,
      dayLabel: 'Rabu',
      focusTitle: 'Mobilitas Angkatan, Core & Pemulihan Sendi',
      estimatedMinutes: 30,
      isRestDay: true,
      exercises: [
        {
          id: 'wed-1',
          name: 'Thoracic Opener, Hip 90/90 & Banded Shoulder Dislocate',
          sets: '3 putaran',
          reps: '10 / sisi',
          restSeconds: 30,
          rpe: 'RPE 5',
          cue: 'Persiapkan ruang gerak bahu dan pinggul untuk sesi tarik dan angkatan berat.',
        },
        {
          id: 'wed-2',
          name: 'Hanging Leg Raise / Cable Crunch',
          sets: '3 set',
          reps: '12–15',
          restSeconds: 45,
          rpe: 'RPE 8',
          cue: 'Gulung tulang panggul ke atas tanpa mengayunkan kaki.',
        },
      ],
    },
    {
      dayIndex: 3,
      dayLabel: 'Kamis',
      focusTitle: 'Upper Pull (Punggung, Lats & Bisep)',
      estimatedMinutes: 55,
      exercises: [
        {
          id: 'thu-1',
          name: 'Barbell Bent-Over Row / T-Bar Row',
          sets: setsSuffix,
          reps: '8–10',
          restSeconds: 120,
          rpe: 'RPE 8',
          cue: 'Condongkan torso 45 derajat dengan punggung rata, tarik barbel ke perut bawah.',
        },
        {
          id: 'thu-2',
          name: 'Wide-Grip Lat Pulldown / Weighted Pull-Up',
          sets: setsSuffix,
          reps: '8–12',
          restSeconds: 90,
          rpe: 'RPE 8.5',
          cue: 'Turunkan bahu menjauhi telinga terlebih dahulu sebelum menekuk siku.',
        },
        {
          id: 'thu-3',
          name: 'Face Pull (Kesehatan Bahu Belakang) & EZ-Bar Curl',
          sets: '3 set',
          reps: '12–15',
          restSeconds: 60,
          rpe: 'RPE 8.5',
          cue: 'Tarik tali ke arah dahi sambil memutar pergelangan tangan keluar.',
        },
      ],
    },
    {
      dayIndex: 4,
      dayLabel: 'Jumat',
      focusTitle: 'Lower Posterior Chain (Deadlift, RDL & Glutes)',
      estimatedMinutes: 55,
      exercises: [
        {
          id: 'fri-1',
          name: 'Romanian Deadlift (RDL) / Trap Bar Deadlift',
          sets: setsSuffix,
          reps: '6–8',
          restSeconds: 150,
          rpe: 'RPE 8',
          cue: 'Dorong pinggul lurus ke belakang dengan batang barbel menempel rapat tulang kering.',
        },
        {
          id: 'fri-2',
          name: 'Bulgarian Split Squat dengan Dumbbell',
          sets: '3 set',
          reps: '10 / kaki',
          restSeconds: 90,
          rpe: 'RPE 8.5',
          cue: 'Condongkan badan sedikit ke depan agar beban terfokus ke glutes dan quad.',
        },
        {
          id: 'fri-3',
          name: 'Lying / Seated Leg Curl & Standing Calf Raise',
          sets: '3 set',
          reps: '10–12',
          restSeconds: 60,
          rpe: 'RPE 9',
          cue: 'Kontrol fase kembali agar pinggul tidak terangkat dari bantalan.',
        },
      ],
    },
    {
      dayIndex: 5,
      dayLabel: 'Sabtu',
      focusTitle: 'Upper Hypertrophy, Lengan & Core Bracing',
      estimatedMinutes: 48,
      exercises: [
        {
          id: 'sat-1',
          name: 'Dumbbell Chest Fly / Cable Crossover',
          sets: '3 set',
          reps: '12–15',
          restSeconds: 60,
          rpe: 'RPE 8.5',
          cue: 'Rasakan regangan dada bawah pada titik terjauh sebelum merapatkan lengan.',
        },
        {
          id: 'sat-2',
          name: 'Superset Incline Dumbbell Curl & Overhead Triceps Extension',
          sets: '3 set',
          reps: '10–12',
          restSeconds: 60,
          rpe: 'RPE 9',
          cue: 'Pertahankan siku terkunci diam di samping tubuh sepanjang repetisi.',
        },
        {
          id: 'sat-3',
          name: 'Heavy Farmer Carry (Grip & Core Stability)',
          sets: '3 set',
          reps: '30 meter',
          restSeconds: 75,
          rpe: 'RPE 8',
          cue: 'Pegang dumbbell berat di kedua tangan, bahu ditarik ke belakang, langkah stabil.',
        },
      ],
    },
    {
      dayIndex: 6,
      dayLabel: 'Minggu',
      focusTitle: 'Rest Day & Evaluasi Check-In Mingguan',
      estimatedMinutes: 15,
      isRestDay: true,
      exercises: [
        {
          id: 'sun-1',
          name: 'Timbang Berat Badan Pagi & Unggah Foto Evaluasi',
          sets: '1 cek',
          reps: 'Pagi sebelum makan',
          restSeconds: 0,
          rpe: 'Evaluasi',
          cue: 'Catat berat badan dan kirim foto progres untuk penyesuaian minggu depan.',
        },
      ],
    },
  ];
}

export function buildDefaultMealPlan(nutrition: {
  dailyCalories: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
}): MealItem[] {
  const c1 = Math.round(nutrition.dailyCalories * 0.24);
  const c2 = Math.round(nutrition.dailyCalories * 0.34);
  const c3 = Math.round(nutrition.dailyCalories * 0.14);
  const c4 = Math.max(300, nutrition.dailyCalories - c1 - c2 - c3);

  return [
    {
      id: 'meal-1',
      slot: 'Sarapan · 07.30',
      title: '3 Telur Rebus/Orak-Arik + Roti Gandum & Alpukat',
      calories: c1,
      proteinG: Math.round(nutrition.proteinTargetG * 0.24),
      carbsG: Math.round(nutrition.carbsTargetG * 0.25),
      fatG: Math.round(nutrition.fatTargetG * 0.32),
      notes: 'Tambahkan kopi hitam atau teh hijau tanpa gula untuk fokus pagi.',
    },
    {
      id: 'meal-2',
      slot: 'Makan Siang · 12.30',
      title: '160g Dada Ayam Panggang + Nasi Merah + Tumis Brokoli & Tempe',
      calories: c2,
      proteinG: Math.round(nutrition.proteinTargetG * 0.36),
      carbsG: Math.round(nutrition.carbsTargetG * 0.38),
      fatG: Math.round(nutrition.fatTargetG * 0.26),
      notes: 'Gunakan maksimal 1 sdt minyak zaitun/kelapa saat memasak.',
    },
    {
      id: 'meal-3',
      slot: 'Pre/Post Workout · 16.30',
      title: 'Greek Yogurt / Whey Isolate + 1 Pisang Raja',
      calories: c3,
      proteinG: Math.round(nutrition.proteinTargetG * 0.16),
      carbsG: Math.round(nutrition.carbsTargetG * 0.17),
      fatG: Math.round(nutrition.fatTargetG * 0.1),
      notes: 'Konsumsi 60 menit sebelum atau 30 menit setelah latihan beban.',
    },
    {
      id: 'meal-4',
      slot: 'Makan Malam · 19.30',
      title: '180g Ikan Kembung / Kakap Bakar + Kentang Rebus & Lalapan Segar',
      calories: c4,
      proteinG: Math.max(25, nutrition.proteinTargetG - Math.round(nutrition.proteinTargetG * 0.76)),
      carbsG: Math.max(20, nutrition.carbsTargetG - Math.round(nutrition.carbsTargetG * 0.8)),
      fatG: Math.max(10, nutrition.fatTargetG - Math.round(nutrition.fatTargetG * 0.68)),
      notes: 'Hindari camilan tinggi gula setelah pukul 21.00 demi kualitas tidur.',
    },
  ];
}

export function sanitizeMember(member: StoredMember): PublicMemberProfile {
  const { accessCodeHash: _h, accessCodeSalt: _s, ...publicProfile } = member;
  return {
    ...publicProfile,
    hydrationMl: publicProfile.hydrationMl ?? 1250,
    hydrationTargetMl: publicProfile.hydrationTargetMl ?? 2500,
    stepsToday: publicProfile.stepsToday ?? 5400,
    stepsTarget: publicProfile.stepsTarget ?? 8500,
    bodyInterventions: publicProfile.bodyInterventions ?? [],
    activities: publicProfile.activities ?? [],
    calorieIntakeLogs: publicProfile.calorieIntakeLogs ?? [],
    assignedVideos: publicProfile.assignedVideos ?? [],
  };
}

export function getMemberById(id: string): StoredMember | undefined {
  const db = ensureDbFile();
  return db.members.find((m) => m.id === id);
}

export function getMemberByEmail(email: string): StoredMember | undefined {
  const db = ensureDbFile();
  const normalized = email.trim().toLowerCase();
  return db.members.find((m) => m.email.toLowerCase() === normalized);
}

export function saveMember(member: StoredMember): void {
  const db = ensureDbFile();
  const idx = db.members.findIndex((m) => m.id === member.id);
  if (idx >= 0) {
    db.members[idx] = member;
  } else {
    db.members.push(member);
  }
  writeDb(db);
}

export function getEmailDispatchesForRecipient(email: string): EmailDispatch[] {
  const db = ensureDbFile();
  const normalized = email.trim().toLowerCase();
  return db.emailDispatches
    .filter((d) => d.recipientEmail.toLowerCase() === normalized)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}

export function createMemberAndPayment(input: {
  name: string;
  email: string;
  phone: string;
  age: number;
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  goal: FitnessGoal;
  level: ExperienceLevel;
  planId: MembershipPlanId;
  method: PaymentMethod;
  amountIdr?: number;
}): { member: PublicMemberProfile; payment: PaymentRecord; emailDispatch: EmailDispatch } {
  const db = ensureDbFile();
  const plans = db.plans || MEMBERSHIP_PLANS;
  const plan = plans.find((p) => p.id === input.planId) || plans[0];
  const minAmount = Math.max(MIN_REGISTRATION_PRICE_IDR, plan.priceIdr);
  const finalAmount =
    input.amountIdr !== undefined && Number.isFinite(input.amountIdr) && input.amountIdr >= minAmount
      ? Math.round(input.amountIdr)
      : plan.priceIdr;
  const effectiveMethod: PaymentMethod =
    finalAmount === 0 ? 'Akses Gratis Instan' : input.method;

  const normalizedEmail = input.email.trim().toLowerCase();
  const randomCode = `KNT-${crypto.randomInt(1000, 9999)}-${plan.id.slice(0, 3).toUpperCase()}`;
  const { hash, salt } = hashAccessCode(randomCode);
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const todayStr = now.toISOString().slice(0, 10);

  const nutrition = calculateNutritionTargets({
    weightKg: input.weightKg,
    heightCm: input.heightCm,
    age: input.age,
    goal: input.goal,
  });

  const existingIdx = db.members.findIndex((m) => m.email.toLowerCase() === normalizedEmail);
  const memberId = existingIdx >= 0 ? db.members[existingIdx].id : `mem_${crypto.randomUUID().slice(0, 8)}`;

  const newMember: StoredMember = {
    id: memberId,
    name: input.name.trim(),
    email: normalizedEmail,
    phone: input.phone.trim(),
    age: input.age,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    targetWeightKg: input.targetWeightKg,
    goal: input.goal,
    level: input.level,
    planId: plan.id,
    planName: plan.name,
    status: 'active',
    createdAt: existingIdx >= 0 ? db.members[existingIdx].createdAt : now.toISOString(),
    expiresAt: expires.toISOString(),
    ...nutrition,
    currentStreakDays: existingIdx >= 0 ? db.members[existingIdx].currentStreakDays : 1,
    hydrationMl: existingIdx >= 0 ? (db.members[existingIdx].hydrationMl ?? 0) : 0,
    hydrationTargetMl: 2500,
    stepsToday: existingIdx >= 0 ? (db.members[existingIdx].stepsToday ?? 0) : 0,
    stepsTarget: 8500,
    weightHistory:
      existingIdx >= 0
        ? db.members[existingIdx].weightHistory
        : [{ id: `w_${Date.now()}`, date: todayStr, weightKg: input.weightKg, note: 'Pengukuran awal' }],
    workoutPlan: buildDefaultWorkoutPlan(input.goal, input.level),
    mealPlan: buildDefaultMealPlan(nutrition),
    completedExercises: existingIdx >= 0 ? db.members[existingIdx].completedExercises : {},
    photoAnalyses: existingIdx >= 0 ? db.members[existingIdx].photoAnalyses : [],
    bodyInterventions: existingIdx >= 0 ? (db.members[existingIdx].bodyInterventions ?? []) : [],
    activities: existingIdx >= 0 ? (db.members[existingIdx].activities ?? []) : [],
    calorieIntakeLogs: existingIdx >= 0 ? (db.members[existingIdx].calorieIntakeLogs ?? []) : [],
    coachMessages:
      existingIdx >= 0
        ? db.members[existingIdx].coachMessages
        : [
            {
              id: `msg_${Date.now()}`,
              sender: 'coach',
              createdAt: now.toISOString(),
              text: `Selamat datang di Kineta Coach, ${input.name.trim()}! Program ${plan.name} Anda untuk target "${input.goal}" sudah aktif. Anda bisa langsung cek jadwal latihan hari ini, catat aktivitas kalori ala Strava, atau unggah foto bagian tubuh yang perlu diintervensi.`,
            },
          ],
    accessCodeHash: hash,
    accessCodeSalt: salt,
  };

  if (existingIdx >= 0) {
    db.members[existingIdx] = newMember;
  } else {
    db.members.push(newMember);
  }

  const invoiceNumber = `INV-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${crypto.randomInt(10000, 99999)}`;
  const payment: PaymentRecord = {
    id: `pay_${crypto.randomUUID().slice(0, 8)}`,
    memberId: newMember.id,
    email: normalizedEmail,
    planId: plan.id,
    planName: plan.name,
    amountIdr: finalAmount,
    method: effectiveMethod,
    invoiceNumber,
    status: 'paid',
    paidAt: now.toISOString(),
  };
  db.payments.push(payment);

  const isFree = finalAmount === 0;
  const emailDispatch: EmailDispatch = {
    id: `mail_${crypto.randomUUID().slice(0, 8)}`,
    recipientEmail: normalizedEmail,
    recipientName: newMember.name,
    subject: isFree
      ? `[Kineta Coach] Akun Gratis Aktif & Kode Akses Member (${invoiceNumber})`
      : `[Kineta Coach] Pembayaran Berhasil & Kode Akses Member (${invoiceNumber})`,
    invoiceNumber,
    accessCode: randomCode,
    planName: plan.name,
    sentAt: now.toISOString(),
    bodyLines: [
      `Halo ${newMember.name},`,
      isFree
        ? `Pendaftaran keanggotaan gratis Anda pada program ${plan.name} (Rp 0) telah langsung diaktifkan.`
        : `Pembayaran Anda sebesar Rp ${finalAmount.toLocaleString('id-ID')} melalui ${effectiveMethod} telah terverifikasi.`,
      `Berikut kredensial resmi untuk mengakses dashboard Virtual Personal Trainer Anda:`,
      `Email Terdaftar: ${normalizedEmail}`,
      `Kode Akses Member: ${randomCode}`,
      `Paket Aktif: ${plan.name} (${isFree ? 'Gratis · ' : ''}berlaku hingga ${expires.toLocaleDateString('id-ID')})`,
      `Gunakan halaman Login Member untuk mulai mengakses jadwal latihan beban personal, rencana nutrisi, chat Coach, dan fitur Analisis Foto AI.`,
    ],
  };
  db.emailDispatches.push(emailDispatch);

  writeDb(db);
  return {
    member: sanitizeMember(newMember),
    payment,
    emailDispatch,
  };
}

export function getOrCreateDemoMember(): StoredMember {
  const demoEmail = 'demo@kinetacoach.id';
  const existing = getMemberByEmail(demoEmail);
  if (existing) {
    let dirty = false;
    if (existing.planId !== 'elite') {
      existing.planId = 'elite';
      existing.planName = 'Elite Transformation';
      dirty = true;
    }
    const hasOldDemoActivity = existing.activities?.some((a) => a.id === 'act_demo_1' && !a.totalVolumeKg);
    if (!existing.activities || existing.activities.length === 0 || hasOldDemoActivity) {
      const now = Date.now();
      existing.activities = [
        {
          id: 'act_demo_1',
          type: 'Latihan Beban',
          title: 'Lower Body Squat & RDL (Total Tonase 4.820 kg)',
          durationMinutes: 58,
          distanceKm: 0,
          caloriesBurned: 410,
          avgHeartRate: 136,
          rpe: 8,
          totalVolumeKg: 4820,
          totalSets: 16,
          topExercise: 'Barbell Back Squat 90 kg × 6',
          kudosCount: 6,
          notes: 'Kedalaman squat konsisten sejajar paralel dan lutut stabil tanpa nyeri.',
          recordedAt: new Date(now - 86400000).toISOString(),
          source: 'live',
        },
        {
          id: 'act_demo_2',
          type: 'Latihan Beban',
          title: 'Upper Push & Pull Hipertrofi (Total Tonase 3.950 kg)',
          durationMinutes: 52,
          distanceKm: 0,
          caloriesBurned: 355,
          avgHeartRate: 131,
          rpe: 8,
          totalVolumeKg: 3950,
          totalSets: 15,
          topExercise: 'Barbell Bench Press 72.5 kg × 8',
          kudosCount: 4,
          notes: 'Bench press naik +2.5 kg dengan retraksi skapula rapi tanpa nyeri bahu depan.',
          recordedAt: new Date(now - 2 * 86400000).toISOString(),
          source: 'manual',
        },
      ];
      existing.workoutPlan = buildDefaultWorkoutPlan(existing.goal, existing.level);
      dirty = true;
    }
    if (!existing.bodyInterventions) {
      existing.bodyInterventions = [];
      dirty = true;
    }
    if (!existing.calorieIntakeLogs || existing.calorieIntakeLogs.length === 0) {
      const nowIso = new Date().toISOString();
      existing.calorieIntakeLogs = [
        {
          id: 'cal_demo_1',
          title: 'Sarapan Telur + Roti Gandum + Kopi Hitam',
          calories: 490,
          proteinG: 31,
          carbsG: 46,
          fatG: 19,
          loggedAt: nowIso,
        },
        {
          id: 'cal_demo_2',
          title: 'Dada Ayam Panggang + Nasi Merah + Tempe',
          calories: 640,
          proteinG: 48,
          carbsG: 68,
          fatG: 16,
          loggedAt: nowIso,
        },
      ];
      dirty = true;
    }
    if (dirty) saveMember(existing);
    return existing;
  }

  const db = ensureDbFile();
  const { hash, salt } = hashAccessCode('DEMO-MEMBER-2026');
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const nutrition = calculateNutritionTargets({
    weightKg: 74,
    heightCm: 173,
    age: 29,
    goal: 'Body Recomposition',
  });

  const demoMember: StoredMember = {
    id: 'mem_demo_01',
    name: 'Andika Wijaya (Demo)',
    email: demoEmail,
    phone: '0812-0000-2026',
    age: 29,
    heightCm: 173,
    weightKg: 74,
    targetWeightKg: 71,
    goal: 'Body Recomposition',
    level: 'Menengah',
    planId: 'elite',
    planName: 'Elite Transformation',
    isDemo: true,
    status: 'active',
    createdAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    ...nutrition,
    currentStreakDays: 6,
    hydrationMl: 1500,
    hydrationTargetMl: 2500,
    stepsToday: 6240,
    stepsTarget: 8500,
    weightHistory: [
      { id: 'w1', date: new Date(now.getTime() - 21 * 86400000).toISOString().slice(0, 10), weightKg: 76.2, note: 'Minggu 1' },
      { id: 'w2', date: new Date(now.getTime() - 14 * 86400000).toISOString().slice(0, 10), weightKg: 75.4, note: 'Minggu 2' },
      { id: 'w3', date: new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10), weightKg: 74.6, note: 'Minggu 3' },
      { id: 'w4', date: now.toISOString().slice(0, 10), weightKg: 74.0, note: 'Check-in terbaru' },
    ],
    workoutPlan: buildDefaultWorkoutPlan('Body Recomposition', 'Menengah'),
    mealPlan: buildDefaultMealPlan(nutrition),
    completedExercises: { 'mon-1': true, 'mon-2': true },
    photoAnalyses: [],
    bodyInterventions: [],
    activities: [
      {
        id: 'act_demo_1',
        type: 'Latihan Beban',
        title: 'Lower Body Squat & RDL (Total Tonase 4.820 kg)',
        durationMinutes: 58,
        distanceKm: 0,
        caloriesBurned: 410,
        avgHeartRate: 136,
        rpe: 8,
        totalVolumeKg: 4820,
        totalSets: 16,
        topExercise: 'Barbell Back Squat 90 kg × 6',
        kudosCount: 6,
        notes: 'Kedalaman squat konsisten sejajar paralel dan lutut stabil tanpa nyeri.',
        recordedAt: new Date(now.getTime() - 86400000).toISOString(),
        source: 'live',
      },
      {
        id: 'act_demo_2',
        type: 'Latihan Beban',
        title: 'Upper Push & Pull Hipertrofi (Total Tonase 3.950 kg)',
        durationMinutes: 52,
        distanceKm: 0,
        caloriesBurned: 355,
        avgHeartRate: 131,
        rpe: 8,
        totalVolumeKg: 3950,
        totalSets: 15,
        topExercise: 'Barbell Bench Press 72.5 kg × 8',
        kudosCount: 4,
        notes: 'Bench press naik +2.5 kg dengan retraksi skapula rapi tanpa nyeri bahu depan.',
        recordedAt: new Date(now.getTime() - 2 * 86400000).toISOString(),
        source: 'manual',
      },
    ],
    calorieIntakeLogs: [
      {
        id: 'cal_demo_1',
        title: 'Sarapan Telur + Roti Gandum + Kopi Hitam',
        calories: 490,
        proteinG: 31,
        carbsG: 46,
        fatG: 19,
        loggedAt: now.toISOString(),
      },
      {
        id: 'cal_demo_2',
        title: 'Dada Ayam Panggang + Nasi Merah + Tempe',
        calories: 640,
        proteinG: 48,
        carbsG: 68,
        fatG: 16,
        loggedAt: now.toISOString(),
      },
    ],
    coachMessages: [
      {
        id: 'demo-msg-1',
        sender: 'coach',
        createdAt: now.toISOString(),
        text: 'Halo Andika! Berat badan Anda turun stabil 2.2 kg dalam 3 minggu tanpa kehilangan kekuatan bench press. Coba unggah foto bagian tubuh yang perlu diintervensi atau catat sesi kardio Anda di tab Aktivitas.',
      },
    ],
    accessCodeHash: hash,
    accessCodeSalt: salt,
  };

  db.members.push(demoMember);
  writeDb(db);
  return demoMember;
}

export function getAdminOverview(): AdminOverviewData {
  const db = ensureDbFile();
  const sanitizedMembers = db.members.map(sanitizeMember);
  const sanitizedTrainers = (db.trainers || []).map(sanitizeTrainer);
  const totalRevenueIdr = db.payments.reduce((acc, p) => acc + p.amountIdr, 0);
  const totalPhotoAnalyses = db.members.reduce(
    (acc, m) => acc + (m.photoAnalyses?.length || 0) + (m.bodyInterventions?.length || 0),
    0,
  );
  const videos = db.videoRecommendations || DEFAULT_VIDEO_RECOMMENDATIONS;
  const totalActivitiesLogged = db.members.reduce((acc, m) => acc + (m.activities?.length || 0), 0);

  return {
    stats: {
      totalMembers: sanitizedMembers.length,
      activeMembers: sanitizedMembers.filter((m) => m.status === 'active').length,
      totalTrainers: sanitizedTrainers.length,
      activeTrainers: sanitizedTrainers.filter((t) => t.status === 'active').length,
      totalRevenueIdr,
      totalPhotoAnalyses,
      totalEmailsSent: db.emailDispatches.length,
      totalVideoRecommendations: videos.length,
      totalActivitiesLogged,
    },
    members: sanitizedMembers,
    trainers: sanitizedTrainers,
    payments: [...db.payments].reverse(),
    emailDispatches: [...db.emailDispatches].reverse(),
    coach: db.coachProfile || DEFAULT_COACH_PROFILE,
    plans: db.plans || MEMBERSHIP_PLANS,
    programs: db.programs || PORTAL_PROGRAMS,
    videoRecommendations: videos,
    joomlaModules: db.joomlaModules || DEFAULT_JOOMLA_MODULES,
  };
}

export function toggleMemberStatusByAdmin(memberId: string): PublicMemberProfile | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;
  m.status = m.status === 'active' ? 'suspended' : 'active';
  writeDb(db);
  return sanitizeMember(m);
}

export function extendMemberByAdmin(memberId: string, days = 30): PublicMemberProfile | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;
  const base = Math.max(Date.now(), new Date(m.expiresAt).getTime());
  m.expiresAt = new Date(base + days * 24 * 60 * 60 * 1000).toISOString();
  m.status = 'active';
  writeDb(db);
  return sanitizeMember(m);
}

export function reissueMemberAccessCodeByAdmin(memberId: string): EmailDispatch | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;

  const newCode = `KNT-${crypto.randomInt(1000, 9999)}-ELI`;
  const { hash, salt } = hashAccessCode(newCode);
  m.accessCodeHash = hash;
  m.accessCodeSalt = salt;

  const dispatch: EmailDispatch = {
    id: `mail_${crypto.randomUUID().slice(0, 8)}`,
    recipientEmail: m.email,
    recipientName: m.name,
    subject: `[Kineta Coach] Pembaruan Kode Akses Member oleh Admin`,
    invoiceNumber: 'ADMIN-REISSUE',
    accessCode: newCode,
    planName: m.planName,
    sentAt: new Date().toISOString(),
    bodyLines: [
      `Halo ${m.name},`,
      `Admin Coach telah menerbitkan kode akses login baru untuk akun Anda.`,
      `Email Terdaftar: ${m.email}`,
      `Kode Akses Baru: ${newCode}`,
      `Silakan gunakan kode ini pada halaman Login Member.`,
    ],
  };
  db.emailDispatches.push(dispatch);
  writeDb(db);
  return dispatch;
}

export function addCmsProgramByAdmin(input: {
  category: PortalProgram['category'];
  title: string;
  subtitle: string;
  durationWeeks: number;
  sessionsPerWeek: number;
  level: ExperienceLevel;
  highlights: string[];
}): PortalProgram {
  const db = ensureDbFile();
  const programs = db.programs || [...PORTAL_PROGRAMS];
  const created: PortalProgram = {
    id: `prog_${crypto.randomUUID().slice(0, 8)}`,
    category: input.category,
    title: input.title,
    subtitle: input.subtitle,
    durationWeeks: input.durationWeeks,
    sessionsPerWeek: input.sessionsPerWeek,
    level: input.level,
    highlights: input.highlights.length > 0 ? input.highlights : ['Program terstruktur Elite Transformation'],
    recommendedPlanId: 'elite',
  };
  db.programs = [created, ...programs];
  writeDb(db);
  return created;
}

export function deleteCmsProgramByAdmin(programId: string): boolean {
  const db = ensureDbFile();
  const programs = db.programs || [...PORTAL_PROGRAMS];
  const next = programs.filter((p) => p.id !== programId);
  if (next.length === programs.length) return false;
  db.programs = next;
  writeDb(db);
  return true;
}

export function updatePortalSettingsByAdmin(input: {
  coachBio?: string;
  coachLocation?: string;
  planPriceIdr?: number;
  planTagline?: string;
}) {
  const db = ensureDbFile();
  const coach = db.coachProfile || { ...DEFAULT_COACH_PROFILE };
  if (input.coachBio && input.coachBio.trim().length >= 10) {
    coach.bio = input.coachBio.trim();
  }
  if (input.coachLocation && input.coachLocation.trim().length >= 3) {
    coach.location = input.coachLocation.trim();
  }
  db.coachProfile = coach;

  const plans = db.plans || [...MEMBERSHIP_PLANS];
  if (plans[0]) {
    if (
      typeof input.planPriceIdr === 'number' &&
      Number.isFinite(input.planPriceIdr) &&
      input.planPriceIdr >= MIN_REGISTRATION_PRICE_IDR
    ) {
      plans[0].priceIdr = Math.round(input.planPriceIdr);
    }
    if (input.planTagline && input.planTagline.trim().length >= 5) {
      plans[0].tagline = input.planTagline.trim();
    }
  }
  db.plans = plans;
  writeDb(db);
}

export function addVideoRecommendationByAdmin(input: {
  title: string;
  category: VideoCategory;
  targetBodyPart: BodyInterventionArea | 'Seluruh Tubuh';
  level: ExperienceLevel;
  durationMinutes: number;
  estimatedCalories: number;
  videoUrl: string;
  coachCue: string;
  featured: boolean;
}): VideoRecommendation {
  const db = ensureDbFile();
  const videos = db.videoRecommendations || [...DEFAULT_VIDEO_RECOMMENDATIONS];
  const created: VideoRecommendation = {
    id: `vid_${crypto.randomUUID().slice(0, 8)}`,
    title: input.title,
    category: input.category,
    targetBodyPart: input.targetBodyPart,
    level: input.level,
    durationMinutes: input.durationMinutes,
    estimatedCalories: input.estimatedCalories,
    videoUrl: input.videoUrl,
    coachCue: input.coachCue,
    featured: input.featured,
    createdAt: new Date().toISOString(),
  };
  db.videoRecommendations = [created, ...videos];
  writeDb(db);
  return created;
}

export function toggleVideoFeaturedByAdmin(videoId: string): boolean {
  const db = ensureDbFile();
  const videos = db.videoRecommendations || [...DEFAULT_VIDEO_RECOMMENDATIONS];
  const target = videos.find((v) => v.id === videoId);
  if (!target) return false;
  target.featured = !target.featured;
  db.videoRecommendations = videos;
  writeDb(db);
  return true;
}

export function deleteVideoRecommendationByAdmin(videoId: string): boolean {
  const db = ensureDbFile();
  const videos = db.videoRecommendations || [...DEFAULT_VIDEO_RECOMMENDATIONS];
  const next = videos.filter((v) => v.id !== videoId);
  if (next.length === videos.length) return false;
  db.videoRecommendations = next;
  writeDb(db);
  return true;
}

export function toggleJoomlaModuleByAdmin(moduleId: string): JoomlaModuleConfig[] | null {
  const db = ensureDbFile();
  const mods = db.joomlaModules || [...DEFAULT_JOOMLA_MODULES];
  const target = mods.find((m) => m.id === moduleId);
  if (!target) return null;
  target.enabled = !target.enabled;
  db.joomlaModules = mods;
  writeDb(db);
  return mods;
}

export function getClubLeaderboard(currentMemberId: string): ClubLeaderboardEntry[] {
  const db = ensureDbFile();
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const entries = db.members
    .filter((m) => m.status === 'active')
    .map((m) => {
      const recentActs = (m.activities || []).filter(
        (a) => new Date(a.recordedAt).getTime() >= sevenDaysAgo,
      );
      const weeklyCalories = recentActs.reduce((acc, a) => acc + a.caloriesBurned, 0);
      const weeklyMinutes = recentActs.reduce((acc, a) => acc + a.durationMinutes, 0);
      return {
        memberId: m.id,
        memberName: m.name,
        goal: m.goal,
        weeklyCalories,
        weeklyMinutes,
        streakDays: m.currentStreakDays || 1,
        isCurrentUser: m.id === currentMemberId,
      };
    })
    .sort((a, b) => b.weeklyCalories - a.weeklyCalories || b.weeklyMinutes - a.weeklyMinutes);

  return entries.map((e, idx) => ({
    rank: idx + 1,
    memberName: e.memberName,
    goal: e.goal,
    weeklyCalories: e.weeklyCalories,
    weeklyMinutes: e.weeklyMinutes,
    streakDays: e.streakDays,
    isCurrentUser: e.isCurrentUser,
  }));
}

export function sendAdminCoachMessageToMember(
  memberId: string,
  text: string,
  authorLabel = 'Coach Raka (Pendampingan Langsung)',
  trainerId?: string,
): PublicMemberProfile | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;

  m.coachMessages = [
    ...(m.coachMessages || []),
    {
      id: `msg_adm_${Date.now()}`,
      sender: 'coach' as const,
      isDirectAdmin: true,
      authorLabel,
      ...(trainerId ? { trainerId } : {}),
      text: text.trim(),
      createdAt: new Date().toISOString(),
    },
  ].slice(-60);
  writeDb(db);
  return sanitizeMember(m);
}

export function updateMemberCoachingTargetsByAdmin(
  memberId: string,
  input: {
    adminCoachNote?: string;
    dailyCalories?: number;
    proteinTargetG?: number;
    carbsTargetG?: number;
    fatTargetG?: number;
  },
): PublicMemberProfile | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;

  if (input.adminCoachNote !== undefined) {
    m.adminCoachNote = input.adminCoachNote.trim();
    m.adminCoachNoteUpdatedAt = new Date().toISOString();
  }
  if (typeof input.dailyCalories === 'number' && Number.isFinite(input.dailyCalories)) {
    m.dailyCalories = Math.max(1100, Math.min(6000, Math.round(input.dailyCalories)));
  }
  if (typeof input.proteinTargetG === 'number' && Number.isFinite(input.proteinTargetG)) {
    m.proteinTargetG = Math.max(40, Math.min(400, Math.round(input.proteinTargetG)));
  }
  if (typeof input.carbsTargetG === 'number' && Number.isFinite(input.carbsTargetG)) {
    m.carbsTargetG = Math.max(30, Math.min(800, Math.round(input.carbsTargetG)));
  }
  if (typeof input.fatTargetG === 'number' && Number.isFinite(input.fatTargetG)) {
    m.fatTargetG = Math.max(20, Math.min(250, Math.round(input.fatTargetG)));
  }

  writeDb(db);
  return sanitizeMember(m);
}

export function addExerciseToMemberDayByAdmin(
  memberId: string,
  dayIndex: number,
  exercise: Omit<ExerciseItem, 'id'>,
): PublicMemberProfile | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;

  const day = m.workoutPlan.find((d) => d.dayIndex === dayIndex);
  if (!day) return null;

  day.exercises.push({
    id: `adm_ex_${Date.now()}`,
    name: exercise.name,
    sets: exercise.sets,
    reps: exercise.reps,
    restSeconds: exercise.restSeconds,
    rpe: exercise.rpe,
    cue: exercise.cue,
  });
  day.isRestDay = false;
  writeDb(db);
  return sanitizeMember(m);
}

export function removeExerciseFromMemberDayByAdmin(
  memberId: string,
  dayIndex: number,
  exerciseId: string,
): PublicMemberProfile | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;

  const day = m.workoutPlan.find((d) => d.dayIndex === dayIndex);
  if (!day) return null;

  const next = day.exercises.filter((ex) => ex.id !== exerciseId);
  if (next.length === day.exercises.length) return null;
  day.exercises = next;
  writeDb(db);
  return sanitizeMember(m);
}

export function assignVideoToMemberByAdmin(
  memberId: string,
  videoId: string,
  coachNote: string,
  assignedBy = 'Coach Raka',
): PublicMemberProfile | null {
  const db = ensureDbFile();
  const m = db.members.find((item) => item.id === memberId);
  if (!m) return null;

  const videos = db.videoRecommendations || DEFAULT_VIDEO_RECOMMENDATIONS;
  const video = videos.find((v) => v.id === videoId);
  if (!video) return null;

  const entry: AdminAssignedVideo = {
    id: `av_${Date.now()}`,
    videoId: video.id,
    title: video.title,
    category: video.category,
    targetBodyPart: video.targetBodyPart,
    coachNote: coachNote.trim() || video.coachCue,
    assignedAt: new Date().toISOString(),
    assignedBy,
  };

  m.assignedVideos = [entry, ...(m.assignedVideos || []).filter((v) => v.videoId !== video.id)].slice(0, 12);
  writeDb(db);
  return sanitizeMember(m);
}

// ==================== TRAINER ACCOUNTS (TRAINING-ONLY ROLE) ====================

export function sanitizeTrainer(trainer: StoredTrainer): PublicTrainerProfile {
  const { passwordHash: _ph, passwordSalt: _ps, ...pub } = trainer;
  return {
    ...pub,
    assignedMemberIds: pub.assignedMemberIds || [],
    accessScope: pub.accessScope || 'assigned',
  };
}

export function getTrainerById(id: string): StoredTrainer | undefined {
  const db = ensureDbFile();
  return (db.trainers || []).find((t) => t.id === id);
}

export function getTrainerByEmail(email: string): StoredTrainer | undefined {
  const db = ensureDbFile();
  const normalized = email.trim().toLowerCase();
  return (db.trainers || []).find((t) => t.email.toLowerCase() === normalized);
}

export function isMemberAllowedForTrainer(
  trainer: Pick<PublicTrainerProfile, 'accessScope' | 'assignedMemberIds'>,
  memberId: string,
): boolean {
  if (trainer.accessScope === 'all') return true;
  return (trainer.assignedMemberIds || []).includes(memberId);
}

export function createTrainerByAdmin(input: {
  name: string;
  email: string;
  phone: string;
  specialty: string;
  certification: string;
  bio: string;
  password: string;
  accessScope: TrainerAccessScope;
  assignedMemberIds: string[];
}): { trainer?: PublicTrainerProfile; error?: string } {
  const db = ensureDbFile();
  const trainers = db.trainers || [];
  const normalizedEmail = input.email.trim().toLowerCase();

  if (trainers.some((t) => t.email.toLowerCase() === normalizedEmail)) {
    return { error: 'Email pelatih sudah terdaftar. Gunakan email lain atau perbarui akun yang ada.' };
  }

  const validMemberIds = new Set(db.members.map((m) => m.id));
  const cleanAssignedIds = Array.from(
    new Set(input.assignedMemberIds.filter((id) => validMemberIds.has(id))),
  );

  const { hash, salt } = hashSecret(input.password);
  const now = new Date().toISOString();
  const created: StoredTrainer = {
    id: `trn_${crypto.randomUUID().slice(0, 8)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    phone: input.phone.trim(),
    specialty: input.specialty.trim(),
    certification: input.certification.trim(),
    bio: input.bio.trim(),
    status: 'active',
    accessScope: input.accessScope,
    assignedMemberIds: cleanAssignedIds,
    createdAt: now,
    passwordHash: hash,
    passwordSalt: salt,
  };

  db.trainers = [created, ...trainers];

  db.emailDispatches.push({
    id: `mail_${crypto.randomUUID().slice(0, 8)}`,
    recipientEmail: normalizedEmail,
    recipientName: created.name,
    subject: '[Kineta Coach] Aktivasi Akun Pelatih Khusus Training',
    invoiceNumber: 'TRAINER-ACCOUNT',
    accessCode: 'PASSWORD-TERENKRIPSI',
    planName: `Pelatih · ${created.specialty}`,
    sentAt: now,
    bodyLines: [
      `Halo Coach ${created.name},`,
      `Admin telah mengaktifkan akun Pelatih khusus training Anda pada portal Kineta Coach.`,
      `Email Login Pelatih: ${normalizedEmail}`,
      `Password: Menggunakan password yang ditetapkan Admin saat pembuatan akun.`,
      `Silakan login melalui menu Portal Pelatih untuk mulai mendampingi member & memberi program latihan beban.`,
    ],
  });

  writeDb(db);
  return { trainer: sanitizeTrainer(created) };
}

export function toggleTrainerStatusByAdmin(trainerId: string): PublicTrainerProfile | null {
  const db = ensureDbFile();
  const trainers = db.trainers || [];
  const target = trainers.find((t) => t.id === trainerId);
  if (!target) return null;
  target.status = target.status === 'active' ? 'suspended' : 'active';
  db.trainers = trainers;
  writeDb(db);
  return sanitizeTrainer(target);
}

export function updateTrainerAssignmentsByAdmin(
  trainerId: string,
  accessScope: TrainerAccessScope,
  assignedMemberIds: string[],
): PublicTrainerProfile | null {
  const db = ensureDbFile();
  const trainers = db.trainers || [];
  const target = trainers.find((t) => t.id === trainerId);
  if (!target) return null;

  const validMemberIds = new Set(db.members.map((m) => m.id));
  target.accessScope = accessScope;
  target.assignedMemberIds = Array.from(
    new Set(assignedMemberIds.filter((id) => validMemberIds.has(id))),
  );
  db.trainers = trainers;
  writeDb(db);
  return sanitizeTrainer(target);
}

export function resetTrainerPasswordByAdmin(
  trainerId: string,
  newPassword: string,
): PublicTrainerProfile | null {
  const db = ensureDbFile();
  const trainers = db.trainers || [];
  const target = trainers.find((t) => t.id === trainerId);
  if (!target) return null;

  const { hash, salt } = hashSecret(newPassword);
  target.passwordHash = hash;
  target.passwordSalt = salt;
  db.trainers = trainers;
  writeDb(db);
  return sanitizeTrainer(target);
}

export function getOrCreateDemoTrainer(): StoredTrainer {
  const demoMember = getOrCreateDemoMember();
  const demoEmail = 'pelatih.demo@kinetacoach.id';
  const existing = getTrainerByEmail(demoEmail);
  if (existing) {
    if (!existing.assignedMemberIds.includes(demoMember.id) && existing.accessScope !== 'all') {
      existing.assignedMemberIds = [demoMember.id, ...existing.assignedMemberIds];
      const db = ensureDbFile();
      const idx = (db.trainers || []).findIndex((t) => t.id === existing.id);
      if (idx >= 0 && db.trainers) {
        db.trainers[idx] = existing;
        writeDb(db);
      }
    }
    return existing;
  }

  const db = ensureDbFile();
  const now = new Date().toISOString();
  const demoTrainer: StoredTrainer = {
    id: 'trn_demo_01',
    name: 'Coach Bagas Pratama (Pelatih Demo)',
    email: demoEmail,
    phone: '0812-8800-2026',
    specialty: 'Hipertrofi & Koreksi Form Latihan Beban',
    certification: 'CSCS · Spesialis Latihan Beban',
    bio: 'Pelatih khusus pendampingan latihan beban, audit foto intervensi bagian tubuh, dan progresi tonase mingguan member.',
    status: 'active',
    accessScope: 'assigned',
    assignedMemberIds: [demoMember.id],
    isDemo: true,
    createdAt: now,
    passwordHash: '',
    passwordSalt: '',
  };

  db.trainers = [...(db.trainers || []), demoTrainer];
  writeDb(db);
  return demoTrainer;
}

export function getTrainerOverview(trainerId: string): TrainerOverviewData | null {
  const db = ensureDbFile();
  const trainer = (db.trainers || []).find((t) => t.id === trainerId);
  if (!trainer) return null;

  const allowedMembers = db.members
    .filter((m) => isMemberAllowedForTrainer(trainer, m.id))
    .map(sanitizeMember);

  return {
    trainer: sanitizeTrainer(trainer),
    members: allowedMembers,
    videoRecommendations: db.videoRecommendations || DEFAULT_VIDEO_RECOMMENDATIONS,
  };
}
