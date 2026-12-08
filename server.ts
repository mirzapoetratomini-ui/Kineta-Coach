import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  analyzeBodyPartIntervention,
  analyzeMemberPhoto,
  chatWithVirtualCoach,
  generatePersonalizedProgram,
} from './server/gemini.ts';
import {
  buildJoomlaPackageZip,
  buildModKinetaCoachZip,
  buildMysqlSchemaSql,
} from './server/joomlaPackager.ts';
import {
  addCmsProgramByAdmin,
  addExerciseToMemberDayByAdmin,
  addVideoRecommendationByAdmin,
  assignVideoToMemberByAdmin,
  calculateNutritionTargets,
  claimAdminPasscode,
  createMemberAndPayment,
  createTrainerByAdmin,
  deleteCmsProgramByAdmin,
  deleteVideoRecommendationByAdmin,
  extendMemberByAdmin,
  getAdminOverview,
  getClubLeaderboard,
  getEmailDispatchesForRecipient,
  getMemberByEmail,
  getMemberById,
  getOrCreateDemoMember,
  getOrCreateDemoTrainer,
  getPublicPortalCatalog,
  getTrainerByEmail,
  getTrainerById,
  getTrainerOverview,
  isAdminConfigured,
  isMemberAllowedForTrainer,
  MIN_REGISTRATION_PRICE_IDR,
  reissueMemberAccessCodeByAdmin,
  removeExerciseFromMemberDayByAdmin,
  resetTrainerPasswordByAdmin,
  sanitizeMember,
  saveMember,
  sendAdminCoachMessageToMember,
  StoredMember,
  StoredTrainer,
  toggleJoomlaModuleByAdmin,
  toggleMemberStatusByAdmin,
  toggleTrainerStatusByAdmin,
  toggleVideoFeaturedByAdmin,
  updateMemberCoachingTargetsByAdmin,
  updatePortalSettingsByAdmin,
  updateTrainerAssignmentsByAdmin,
  verifyAccessCode,
  verifyAdminPasscode,
  verifySecret,
} from './server/store.ts';
import {
  ActivityLog,
  ActivityType,
  BodyInterventionAngle,
  BodyInterventionArea,
  BodyInterventionRecord,
  ExperienceLevel,
  FitnessGoal,
  MembershipPlanId,
  PaymentMethod,
  PhotoAnalysisMode,
  PhotoAnalysisRecord,
  PortalProgram,
  TrainerAccessScope,
  VideoCategory,
} from './src/types/gym.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

interface AuthRequest extends Request {
  member?: StoredMember;
}

interface TrainerAuthRequest extends Request {
  trainer?: StoredTrainer;
}

interface SessionPayload {
  sub: string;
  role: 'member' | 'admin' | 'trainer';
  exp: number;
}

function signSessionToken(sub: string, role: 'member' | 'admin' | 'trainer' = 'member'): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub,
      role,
      exp: Date.now() + SESSION_TTL_MS,
    } satisfies SessionPayload),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as SessionPayload;
    if (!parsed.sub || !parsed.role || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireMemberAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi login diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session || session.role !== 'member') {
    res.status(401).json({ error: 'Sesi Anda telah berakhir atau tidak valid. Silakan login ulang.' });
    return;
  }
  const member = getMemberById(session.sub);
  if (!member) {
    res.status(401).json({ error: 'Akun member tidak ditemukan.' });
    return;
  }
  if (member.status !== 'active') {
    res.status(403).json({ error: 'Akun member Anda sedang dinonaktifkan oleh Admin.' });
    return;
  }
  req.member = member;
  next();
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autentikasi admin diperlukan.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session || session.role !== 'admin') {
    res.status(401).json({ error: 'Sesi admin tidak valid atau sudah berakhir.' });
    return;
  }
  next();
}

function requireTrainerAuth(req: TrainerAuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Autentikasi akun pelatih diperlukan.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session || session.role !== 'trainer') {
    res.status(401).json({ error: 'Sesi pelatih tidak valid atau sudah berakhir.' });
    return;
  }
  const trainer = getTrainerById(session.sub);
  if (!trainer) {
    res.status(401).json({ error: 'Akun pelatih tidak ditemukan.' });
    return;
  }
  if (trainer.status !== 'active') {
    res.status(403).json({ error: 'Akun pelatih Anda sedang dinonaktifkan oleh Admin.' });
    return;
  }
  req.trainer = trainer;
  next();
}

const VALID_GOALS: FitnessGoal[] = [
  'Turun Berat Badan',
  'Tambah Massa Otot',
  'Body Recomposition',
  'Kebugaran & Stamina',
];
const VALID_LEVELS: ExperienceLevel[] = ['Pemula', 'Menengah', 'Lanjutan'];
const VALID_PLANS: MembershipPlanId[] = ['elite'];
const VALID_PAYMENTS: PaymentMethod[] = [
  'Akses Gratis Instan',
  'QRIS Instan',
  'Virtual Account BCA',
  'Virtual Account Mandiri',
  'GoPay / OVO',
];
const VALID_PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const VALID_MODES: PhotoAnalysisMode[] = ['posture', 'form', 'meal'];
const VALID_PROGRAM_CATEGORIES: PortalProgram['category'][] = [
  'Fat Loss',
  'Hipertrofi',
  'Mobilitas',
  'Nutrisi',
];
const VALID_VIDEO_CATEGORIES: VideoCategory[] = [
  'Mobilitas & Intervensi',
  'Hipertrofi',
  'Kardio & Fat Loss',
  'Core & Stabilitas',
  'Rehabilitasi Sendi',
];
const VALID_BODY_AREAS: BodyInterventionArea[] = [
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
const VALID_ANGLES: BodyInterventionAngle[] = ['Tampak Depan', 'Tampak Samping', 'Tampak Belakang'];
const VALID_ACTIVITY_TYPES: ActivityType[] = [
  'Lari',
  'Bersepeda',
  'Latihan Beban',
  'HIIT',
  'Jalan Cepat',
  'Mobilitas',
];

function sanitizeSafeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Allow cross-origin reads from external Joomla 4/5 installations on public endpoints
  app.use('/api/public', (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (_req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Public portal modules (Joomla-style modular content)
  app.get('/api/public/portal', (_req, res) => {
    res.json(getPublicPortalCatalog());
  });

  app.get('/api/public/joomla-manifest', (req, res) => {
    const catalog = getPublicPortalCatalog();
    const detectedBaseUrl =
      process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res.json({
      extension: 'com_kinetacoach',
      package: 'pkg_kinetacoach',
      version: '2.1.0',
      joomlaCompatibility: 'Joomla 4.x / 5.x REST & Package Bridge',
      backendUrl: detectedBaseUrl,
      activeModules: catalog.joomlaModules.filter((m) => m.enabled),
      featuredVideosCount: catalog.videoRecommendations.filter((v) => v.featured).length,
      programsCount: catalog.programs.length,
    });
  });

  // Registration & payment checkout -> creates member & sends email access credentials
  app.post('/api/auth/checkout', (req, res) => {
    try {
      const body = req.body || {};
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const phone = String(body.phone || '').trim();
      const age = Number(body.age);
      const heightCm = Number(body.heightCm);
      const weightKg = Number(body.weightKg);
      const targetWeightKg = Number(body.targetWeightKg);
      const goal = body.goal as FitnessGoal;
      const level = body.level as ExperienceLevel;
      const planId = (body.planId || 'elite') as MembershipPlanId;
      const method = (body.method || 'Akses Gratis Instan') as PaymentMethod;
      const amountIdr =
        body.amountIdr !== undefined ? Number(body.amountIdr) : MIN_REGISTRATION_PRICE_IDR;

      if (name.length < 2 || name.length > 80) {
        res.status(400).json({ error: 'Nama lengkap wajib diisi (2–80 karakter).' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Format email tidak valid.' });
        return;
      }
      if (phone.length < 8 || phone.length > 24) {
        res.status(400).json({ error: 'Nomor WhatsApp / telepon wajib diisi dengan benar.' });
        return;
      }
      if (!Number.isFinite(age) || age < 14 || age > 85) {
        res.status(400).json({ error: 'Usia harus berada di antara 14 hingga 85 tahun.' });
        return;
      }
      if (!Number.isFinite(heightCm) || heightCm < 120 || heightCm > 230) {
        res.status(400).json({ error: 'Tinggi badan harus berada di antara 120 hingga 230 cm.' });
        return;
      }
      if (!Number.isFinite(weightKg) || weightKg < 35 || weightKg > 250) {
        res.status(400).json({ error: 'Berat badan harus berada di antara 35 hingga 250 kg.' });
        return;
      }
      if (!Number.isFinite(targetWeightKg) || targetWeightKg < 35 || targetWeightKg > 250) {
        res.status(400).json({ error: 'Target berat badan tidak valid.' });
        return;
      }
      if (!VALID_GOALS.includes(goal) || !VALID_LEVELS.includes(level)) {
        res.status(400).json({ error: 'Tujuan atau tingkat pengalaman tidak valid.' });
        return;
      }
      if (!VALID_PLANS.includes(planId) || !VALID_PAYMENTS.includes(method)) {
        res.status(400).json({ error: 'Paket membership atau metode pembayaran tidak valid.' });
        return;
      }
      if (!Number.isFinite(amountIdr) || amountIdr < MIN_REGISTRATION_PRICE_IDR) {
        res.status(400).json({
          error: `Minimal nominal pendaftaran adalah Rp ${MIN_REGISTRATION_PRICE_IDR.toLocaleString('id-ID')}/bulan.`,
        });
        return;
      }

      const result = createMemberAndPayment({
        name,
        email,
        phone,
        age,
        heightCm,
        weightKg,
        targetWeightKg,
        goal,
        level,
        planId,
        method,
        amountIdr,
      });

      res.status(201).json({
        receipt: {
          invoiceNumber: result.payment.invoiceNumber,
          amountIdr: result.payment.amountIdr,
          method: result.payment.method,
          paidAt: result.payment.paidAt,
          planName: result.payment.planName,
          emailDispatch: result.emailDispatch,
        },
        memberEmail: result.member.email,
      });
    } catch (err) {
      console.error('Checkout failed:', err);
      res.status(500).json({ error: 'Terjadi kendala saat memproses pendaftaran dan pembayaran.' });
    }
  });

  // Member login with email + access code received via email
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const accessCode = String(req.body?.accessCode || '').trim();

    if (!email || !accessCode) {
      res.status(400).json({ error: 'Masukkan email terdaftar dan kode akses dari email Anda.' });
      return;
    }

    const member = getMemberByEmail(email);
    if (!member || !verifyAccessCode(accessCode, member.accessCodeHash, member.accessCodeSalt)) {
      res.status(401).json({ error: 'Email atau kode akses tidak sesuai. Periksa kembali email konfirmasi Anda.' });
      return;
    }
    if (member.status !== 'active') {
      res.status(403).json({ error: 'Akses member ini sedang dinonaktifkan sementara oleh Admin.' });
      return;
    }

    const token = signSessionToken(member.id, 'member');
    res.json({
      token,
      member: sanitizeMember(member),
    });
  });

  // One-tap Demo Member access
  app.post('/api/auth/demo-login', (_req, res) => {
    const demoMember = getOrCreateDemoMember();
    const token = signSessionToken(demoMember.id, 'member');
    res.json({
      token,
      member: sanitizeMember(demoMember),
    });
  });

  // ==================== ADMIN AUTH & MANAGEMENT ROUTES ====================
  app.get('/api/admin/status', (_req, res) => {
    res.json({
      configured: isAdminConfigured(),
      envManaged: Boolean(process.env.ADMIN_PASSCODE?.trim()),
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    const passcode = String(req.body?.passcode || '').trim();
    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Password admin minimal 6 karakter.' });
      return;
    }
    const claimed = claimAdminPasscode(passcode);
    if (!claimed) {
      res.status(409).json({ error: 'Password admin sudah ditetapkan. Silakan login.' });
      return;
    }
    const token = signSessionToken('admin', 'admin');
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const passcode = String(req.body?.passcode || '').trim();
    if (!isAdminConfigured()) {
      res.status(400).json({ error: 'Password admin belum diatur. Silakan buat password admin terlebih dahulu.' });
      return;
    }
    if (!passcode || !verifyAdminPasscode(passcode)) {
      res.status(401).json({ error: 'Password admin tidak sesuai.' });
      return;
    }
    const token = signSessionToken('admin', 'admin');
    res.json({ token });
  });

  app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
    res.json(getAdminOverview());
  });

  app.patch('/api/admin/members/:id/status', requireAdminAuth, (req, res) => {
    const updated = toggleMemberStatusByAdmin(String(req.params.id));
    if (!updated) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getAdminOverview() });
  });

  app.post('/api/admin/members/:id/extend', requireAdminAuth, (req, res) => {
    const days = Number(req.body?.days || 30);
    const updated = extendMemberByAdmin(String(req.params.id), Number.isFinite(days) && days > 0 ? days : 30);
    if (!updated) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getAdminOverview() });
  });

  app.post('/api/admin/members/:id/reissue-code', requireAdminAuth, (req, res) => {
    const dispatch = reissueMemberAccessCodeByAdmin(String(req.params.id));
    if (!dispatch) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    res.json({ emailDispatch: dispatch, overview: getAdminOverview() });
  });

  // Admin 1-on-1 coaching routes per individual member
  app.post('/api/admin/members/:id/coach-message', requireAdminAuth, (req, res) => {
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (text.length < 2) {
      res.status(400).json({ error: 'Pesan pendampingan minimal 2 karakter.' });
      return;
    }
    const updated = sendAdminCoachMessageToMember(String(req.params.id), text);
    if (!updated) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getAdminOverview() });
  });

  app.put('/api/admin/members/:id/coaching-targets', requireAdminAuth, (req, res) => {
    const body = req.body || {};
    const updated = updateMemberCoachingTargetsByAdmin(String(req.params.id), {
      adminCoachNote:
        body.adminCoachNote !== undefined ? String(body.adminCoachNote).slice(0, 600) : undefined,
      dailyCalories:
        body.dailyCalories !== undefined ? Number(body.dailyCalories) : undefined,
      proteinTargetG:
        body.proteinTargetG !== undefined ? Number(body.proteinTargetG) : undefined,
      carbsTargetG:
        body.carbsTargetG !== undefined ? Number(body.carbsTargetG) : undefined,
      fatTargetG:
        body.fatTargetG !== undefined ? Number(body.fatTargetG) : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getAdminOverview() });
  });

  app.post('/api/admin/members/:id/workout-exercise', requireAdminAuth, (req, res) => {
    const body = req.body || {};
    const dayIndex = Number(body.dayIndex);
    const name = String(body.name || '').trim().slice(0, 120);
    const sets = String(body.sets || '3 set').trim().slice(0, 30);
    const reps = String(body.reps || '8-12').trim().slice(0, 30);
    const restSeconds = Math.max(0, Math.min(300, Math.round(Number(body.restSeconds ?? 90))));
    const rpe = String(body.rpe || 'RPE 8').trim().slice(0, 20);
    const cue = String(body.cue || '').trim().slice(0, 240);

    if (!Number.isInteger(dayIndex) || dayIndex < 0 || dayIndex > 6) {
      res.status(400).json({ error: 'Hari latihan tidak valid (0–6).' });
      return;
    }
    if (name.length < 2) {
      res.status(400).json({ error: 'Nama gerakan latihan beban wajib diisi.' });
      return;
    }

    const updated = addExerciseToMemberDayByAdmin(String(req.params.id), dayIndex, {
      name,
      sets,
      reps,
      restSeconds,
      rpe,
      cue: cue || 'Kontrol fase eksentrik 2 detik dengan teknik yang stabil.',
    });
    if (!updated) {
      res.status(404).json({ error: 'Member atau hari latihan tidak ditemukan.' });
      return;
    }
    res.status(201).json({ member: updated, overview: getAdminOverview() });
  });

  app.delete('/api/admin/members/:id/workout-exercise', requireAdminAuth, (req, res) => {
    const dayIndex = Number(req.body?.dayIndex);
    const exerciseId = String(req.body?.exerciseId || '').trim();
    if (!Number.isInteger(dayIndex) || !exerciseId) {
      res.status(400).json({ error: 'Parameter hari dan ID gerakan wajib disertakan.' });
      return;
    }
    const updated = removeExerciseFromMemberDayByAdmin(String(req.params.id), dayIndex, exerciseId);
    if (!updated) {
      res.status(404).json({ error: 'Gerakan latihan member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getAdminOverview() });
  });

  app.post('/api/admin/members/:id/assign-video', requireAdminAuth, (req, res) => {
    const videoId = String(req.body?.videoId || '').trim();
    const coachNote = String(req.body?.coachNote || '').trim().slice(0, 300);
    if (!videoId) {
      res.status(400).json({ error: 'Pilih video latihan yang akan direkomendasikan.' });
      return;
    }
    const updated = assignVideoToMemberByAdmin(String(req.params.id), videoId, coachNote);
    if (!updated) {
      res.status(404).json({ error: 'Member atau video latihan tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getAdminOverview() });
  });

  app.post('/api/admin/cms/programs', requireAdminAuth, (req, res) => {
    const body = req.body || {};
    const category = body.category as PortalProgram['category'];
    const title = String(body.title || '').trim();
    const subtitle = String(body.subtitle || '').trim();
    const durationWeeks = Number(body.durationWeeks || 8);
    const sessionsPerWeek = Number(body.sessionsPerWeek || 4);
    const level = (body.level || 'Menengah') as ExperienceLevel;
    const highlightsRaw = Array.isArray(body.highlights)
      ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
      : String(body.highlights || '')
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

    if (!VALID_PROGRAM_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Kategori program tidak valid.' });
      return;
    }
    if (title.length < 3 || subtitle.length < 5) {
      res.status(400).json({ error: 'Judul dan deskripsi singkat program wajib diisi.' });
      return;
    }
    if (!VALID_LEVELS.includes(level)) {
      res.status(400).json({ error: 'Level program tidak valid.' });
      return;
    }

    const program = addCmsProgramByAdmin({
      category,
      title,
      subtitle,
      durationWeeks: Math.max(1, Math.min(52, Math.round(durationWeeks))),
      sessionsPerWeek: Math.max(1, Math.min(7, Math.round(sessionsPerWeek))),
      level,
      highlights: highlightsRaw,
    });
    res.status(201).json({ program, overview: getAdminOverview() });
  });

  app.delete('/api/admin/cms/programs/:id', requireAdminAuth, (req, res) => {
    const ok = deleteCmsProgramByAdmin(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Program tidak ditemukan.' });
      return;
    }
    res.json({ overview: getAdminOverview() });
  });

  app.put('/api/admin/cms/settings', requireAdminAuth, (req, res) => {
    const body = req.body || {};
    const planPriceIdr = body.planPriceIdr !== undefined ? Number(body.planPriceIdr) : undefined;
    if (planPriceIdr !== undefined && (!Number.isFinite(planPriceIdr) || planPriceIdr < MIN_REGISTRATION_PRICE_IDR)) {
      res.status(400).json({
        error: `Harga paket tidak boleh negatif (Rp ${MIN_REGISTRATION_PRICE_IDR.toLocaleString('id-ID')} = Gratis).`,
      });
      return;
    }

    updatePortalSettingsByAdmin({
      coachBio: body.coachBio ? String(body.coachBio) : undefined,
      coachLocation: body.coachLocation ? String(body.coachLocation) : undefined,
      planPriceIdr,
      planTagline: body.planTagline ? String(body.planTagline) : undefined,
    });

    res.json({ overview: getAdminOverview() });
  });

  app.post('/api/admin/videos', requireAdminAuth, (req, res) => {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const category = body.category as VideoCategory;
    const targetBodyPart = (body.targetBodyPart || 'Seluruh Tubuh') as BodyInterventionArea | 'Seluruh Tubuh';
    const level = (body.level || 'Pemula') as ExperienceLevel;
    const durationMinutes = Number(body.durationMinutes || 12);
    const estimatedCalories = Number(body.estimatedCalories || 90);
    const safeUrl = sanitizeSafeExternalUrl(String(body.videoUrl || ''));
    const coachCue = String(body.coachCue || '').trim();
    const featured = Boolean(body.featured);

    if (title.length < 3 || title.length > 140) {
      res.status(400).json({ error: 'Judul video latihan wajib diisi (3–140 karakter).' });
      return;
    }
    if (!VALID_VIDEO_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Kategori video latihan tidak valid.' });
      return;
    }
    if (targetBodyPart !== 'Seluruh Tubuh' && !VALID_BODY_AREAS.includes(targetBodyPart)) {
      res.status(400).json({ error: 'Target bagian tubuh tidak valid.' });
      return;
    }
    if (!VALID_LEVELS.includes(level)) {
      res.status(400).json({ error: 'Level latihan tidak valid.' });
      return;
    }
    if (!safeUrl) {
      res.status(400).json({ error: 'URL video harus diawali https:// atau http:// yang valid (misal YouTube/Vimeo).' });
      return;
    }
    if (coachCue.length < 5) {
      res.status(400).json({ error: 'Catatan instruksi pelatih wajib diisi.' });
      return;
    }

    const video = addVideoRecommendationByAdmin({
      title,
      category,
      targetBodyPart,
      level,
      durationMinutes: Math.max(1, Math.min(180, Math.round(durationMinutes))),
      estimatedCalories: Math.max(10, Math.min(2000, Math.round(estimatedCalories))),
      videoUrl: safeUrl,
      coachCue,
      featured,
    });
    res.status(201).json({ video, overview: getAdminOverview() });
  });

  app.patch('/api/admin/videos/:id/featured', requireAdminAuth, (req, res) => {
    const ok = toggleVideoFeaturedByAdmin(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Video latihan tidak ditemukan.' });
      return;
    }
    res.json({ overview: getAdminOverview() });
  });

  app.delete('/api/admin/videos/:id', requireAdminAuth, (req, res) => {
    const ok = deleteVideoRecommendationByAdmin(String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Video latihan tidak ditemukan.' });
      return;
    }
    res.json({ overview: getAdminOverview() });
  });

  app.patch('/api/admin/cms/modules/:id', requireAdminAuth, (req, res) => {
    const mods = toggleJoomlaModuleByAdmin(String(req.params.id));
    if (!mods) {
      res.status(404).json({ error: 'Modul Joomla tidak ditemukan.' });
      return;
    }
    res.json({ joomlaModules: mods, overview: getAdminOverview() });
  });

  // Download installable Joomla 4/5 ZIP packages & MySQL schema
  app.get('/api/admin/joomla/download/:kind', requireAdminAuth, (req, res) => {
    const kind = String(req.params.kind || '').trim();
    const fallbackUrl =
      process.env.APP_URL || `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const rawBaseUrl = String(req.query.baseUrl || '').trim();
    const resolvedBaseUrl =
      (rawBaseUrl ? sanitizeSafeExternalUrl(rawBaseUrl) : null) || fallbackUrl;

    if (kind === 'package') {
      const zipBuf = buildJoomlaPackageZip(resolvedBaseUrl);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="pkg_kinetacoach.zip"');
      res.send(zipBuf);
      return;
    }
    if (kind === 'module') {
      const zipBuf = buildModKinetaCoachZip(resolvedBaseUrl);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="mod_kinetacoach.zip"');
      res.send(zipBuf);
      return;
    }
    if (kind === 'sql') {
      const sql = buildMysqlSchemaSql('#__');
      res.setHeader('Content-Type', 'application/sql; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="kinetacoach_mysql_schema.sql"');
      res.send(sql);
      return;
    }
    res.status(400).json({ error: 'Jenis paket ekspor Joomla tidak dikenal.' });
  });

  // ==================== ADMIN TRAINER ACCOUNT MANAGEMENT ====================
  app.post('/api/admin/trainers', requireAdminAuth, (req, res) => {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const phone = String(body.phone || '').trim();
    const specialty = String(body.specialty || '').trim();
    const certification = String(body.certification || '').trim();
    const bio = String(body.bio || '').trim();
    const password = String(body.password || '').trim();
    const accessScope: TrainerAccessScope = body.accessScope === 'all' ? 'all' : 'assigned';
    const assignedMemberIds = Array.isArray(body.assignedMemberIds)
      ? body.assignedMemberIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Nama pelatih wajib diisi (2–80 karakter).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Format email pelatih tidak valid.' });
      return;
    }
    if (phone.length < 6 || phone.length > 24) {
      res.status(400).json({ error: 'Nomor WhatsApp/kontak pelatih wajib diisi.' });
      return;
    }
    if (specialty.length < 2 || specialty.length > 100) {
      res.status(400).json({ error: 'Spesialisasi latihan pelatih wajib diisi.' });
      return;
    }
    if (password.length < 6 || password.length > 64) {
      res.status(400).json({ error: 'Password login pelatih minimal 6 karakter.' });
      return;
    }

    const result = createTrainerByAdmin({
      name,
      email,
      phone,
      specialty,
      certification: certification || 'Pelatih Latihan Beban Terverifikasi',
      bio: bio.slice(0, 500) || `Pelatih khusus training (${specialty}).`,
      password,
      accessScope,
      assignedMemberIds,
    });

    if (result.error || !result.trainer) {
      res.status(409).json({ error: result.error || 'Gagal membuat akun pelatih.' });
      return;
    }

    res.status(201).json({ trainer: result.trainer, overview: getAdminOverview() });
  });

  app.patch('/api/admin/trainers/:id/status', requireAdminAuth, (req, res) => {
    const updated = toggleTrainerStatusByAdmin(String(req.params.id));
    if (!updated) {
      res.status(404).json({ error: 'Akun pelatih tidak ditemukan.' });
      return;
    }
    res.json({ trainer: updated, overview: getAdminOverview() });
  });

  app.put('/api/admin/trainers/:id/assignments', requireAdminAuth, (req, res) => {
    const body = req.body || {};
    const accessScope: TrainerAccessScope = body.accessScope === 'all' ? 'all' : 'assigned';
    const assignedMemberIds = Array.isArray(body.assignedMemberIds)
      ? body.assignedMemberIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];

    const updated = updateTrainerAssignmentsByAdmin(
      String(req.params.id),
      accessScope,
      assignedMemberIds,
    );
    if (!updated) {
      res.status(404).json({ error: 'Akun pelatih tidak ditemukan.' });
      return;
    }
    res.json({ trainer: updated, overview: getAdminOverview() });
  });

  app.post('/api/admin/trainers/:id/reset-password', requireAdminAuth, (req, res) => {
    const newPassword = String(req.body?.newPassword || '').trim();
    if (newPassword.length < 6 || newPassword.length > 64) {
      res.status(400).json({ error: 'Password baru pelatih minimal 6 karakter.' });
      return;
    }
    const updated = resetTrainerPasswordByAdmin(String(req.params.id), newPassword);
    if (!updated) {
      res.status(404).json({ error: 'Akun pelatih tidak ditemukan.' });
      return;
    }
    res.json({ trainer: updated, overview: getAdminOverview() });
  });

  // ==================== TRAINER AUTH & TRAINING DELIVERY ROUTES ====================
  app.post('/api/auth/trainer-login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '').trim();

    if (!email || !password) {
      res.status(400).json({ error: 'Masukkan email pelatih dan password login.' });
      return;
    }

    const trainer = getTrainerByEmail(email);
    if (
      !trainer ||
      !trainer.passwordHash ||
      !trainer.passwordSalt ||
      !verifySecret(password, trainer.passwordHash, trainer.passwordSalt)
    ) {
      res.status(401).json({ error: 'Email atau password pelatih tidak sesuai.' });
      return;
    }
    if (trainer.status !== 'active') {
      res.status(403).json({ error: 'Akun pelatih ini sedang dinonaktifkan sementara oleh Admin.' });
      return;
    }

    const token = signSessionToken(trainer.id, 'trainer');
    const overview = getTrainerOverview(trainer.id);
    res.json({ token, overview });
  });

  app.post('/api/auth/trainer-demo-login', (_req, res) => {
    const demoTrainer = getOrCreateDemoTrainer();
    const token = signSessionToken(demoTrainer.id, 'trainer');
    const overview = getTrainerOverview(demoTrainer.id);
    res.json({ token, overview });
  });

  app.get('/api/trainer/overview', requireTrainerAuth, (req: TrainerAuthRequest, res) => {
    const overview = getTrainerOverview(req.trainer!.id);
    if (!overview) {
      res.status(404).json({ error: 'Profil pelatih tidak ditemukan.' });
      return;
    }
    res.json(overview);
  });

  app.post('/api/trainer/members/:id/coach-message', requireTrainerAuth, (req: TrainerAuthRequest, res) => {
    const memberId = String(req.params.id);
    const trainer = req.trainer!;
    if (!isMemberAllowedForTrainer(trainer, memberId)) {
      res.status(403).json({ error: 'Anda belum ditugaskan mendampingi member ini.' });
      return;
    }
    const text = String(req.body?.text || '').trim().slice(0, 1000);
    if (text.length < 2) {
      res.status(400).json({ error: 'Pesan training minimal 2 karakter.' });
      return;
    }
    const updated = sendAdminCoachMessageToMember(
      memberId,
      text,
      `${trainer.name} (Pelatih)`,
      trainer.id,
    );
    if (!updated) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getTrainerOverview(trainer.id) });
  });

  app.put('/api/trainer/members/:id/coaching-targets', requireTrainerAuth, (req: TrainerAuthRequest, res) => {
    const memberId = String(req.params.id);
    const trainer = req.trainer!;
    if (!isMemberAllowedForTrainer(trainer, memberId)) {
      res.status(403).json({ error: 'Anda belum ditugaskan mendampingi member ini.' });
      return;
    }
    const body = req.body || {};
    const updated = updateMemberCoachingTargetsByAdmin(memberId, {
      adminCoachNote:
        body.adminCoachNote !== undefined ? String(body.adminCoachNote).slice(0, 600) : undefined,
      dailyCalories:
        body.dailyCalories !== undefined ? Number(body.dailyCalories) : undefined,
      proteinTargetG:
        body.proteinTargetG !== undefined ? Number(body.proteinTargetG) : undefined,
      carbsTargetG:
        body.carbsTargetG !== undefined ? Number(body.carbsTargetG) : undefined,
      fatTargetG:
        body.fatTargetG !== undefined ? Number(body.fatTargetG) : undefined,
    });
    if (!updated) {
      res.status(404).json({ error: 'Member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getTrainerOverview(trainer.id) });
  });

  app.post('/api/trainer/members/:id/workout-exercise', requireTrainerAuth, (req: TrainerAuthRequest, res) => {
    const memberId = String(req.params.id);
    const trainer = req.trainer!;
    if (!isMemberAllowedForTrainer(trainer, memberId)) {
      res.status(403).json({ error: 'Anda belum ditugaskan mendampingi member ini.' });
      return;
    }
    const body = req.body || {};
    const dayIndex = Number(body.dayIndex);
    const name = String(body.name || '').trim().slice(0, 120);
    const sets = String(body.sets || '3 set').trim().slice(0, 30);
    const reps = String(body.reps || '8-12').trim().slice(0, 30);
    const restSeconds = Math.max(0, Math.min(300, Math.round(Number(body.restSeconds ?? 90))));
    const rpe = String(body.rpe || 'RPE 8').trim().slice(0, 20);
    const cue = String(body.cue || '').trim().slice(0, 240);

    if (!Number.isInteger(dayIndex) || dayIndex < 0 || dayIndex > 6) {
      res.status(400).json({ error: 'Hari latihan tidak valid (0–6).' });
      return;
    }
    if (name.length < 2) {
      res.status(400).json({ error: 'Nama gerakan latihan beban wajib diisi.' });
      return;
    }

    const updated = addExerciseToMemberDayByAdmin(memberId, dayIndex, {
      name,
      sets,
      reps,
      restSeconds,
      rpe,
      cue: cue || 'Kontrol fase eksentrik 2 detik dengan teknik yang stabil.',
    });
    if (!updated) {
      res.status(404).json({ error: 'Member atau hari latihan tidak ditemukan.' });
      return;
    }
    res.status(201).json({ member: updated, overview: getTrainerOverview(trainer.id) });
  });

  app.delete('/api/trainer/members/:id/workout-exercise', requireTrainerAuth, (req: TrainerAuthRequest, res) => {
    const memberId = String(req.params.id);
    const trainer = req.trainer!;
    if (!isMemberAllowedForTrainer(trainer, memberId)) {
      res.status(403).json({ error: 'Anda belum ditugaskan mendampingi member ini.' });
      return;
    }
    const dayIndex = Number(req.body?.dayIndex);
    const exerciseId = String(req.body?.exerciseId || '').trim();
    if (!Number.isInteger(dayIndex) || !exerciseId) {
      res.status(400).json({ error: 'Parameter hari dan ID gerakan wajib disertakan.' });
      return;
    }
    const updated = removeExerciseFromMemberDayByAdmin(memberId, dayIndex, exerciseId);
    if (!updated) {
      res.status(404).json({ error: 'Gerakan latihan member tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getTrainerOverview(trainer.id) });
  });

  app.post('/api/trainer/members/:id/assign-video', requireTrainerAuth, (req: TrainerAuthRequest, res) => {
    const memberId = String(req.params.id);
    const trainer = req.trainer!;
    if (!isMemberAllowedForTrainer(trainer, memberId)) {
      res.status(403).json({ error: 'Anda belum ditugaskan mendampingi member ini.' });
      return;
    }
    const videoId = String(req.body?.videoId || '').trim();
    const coachNote = String(req.body?.coachNote || '').trim().slice(0, 300);
    if (!videoId) {
      res.status(400).json({ error: 'Pilih video latihan yang akan direkomendasikan.' });
      return;
    }
    const updated = assignVideoToMemberByAdmin(memberId, videoId, coachNote, trainer.name);
    if (!updated) {
      res.status(404).json({ error: 'Member atau video latihan tidak ditemukan.' });
      return;
    }
    res.json({ member: updated, overview: getTrainerOverview(trainer.id) });
  });

  app.post('/api/trainer/videos', requireTrainerAuth, (req: TrainerAuthRequest, res) => {
    const trainer = req.trainer!;
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const category = body.category as VideoCategory;
    const targetBodyPart = (body.targetBodyPart || 'Seluruh Tubuh') as BodyInterventionArea | 'Seluruh Tubuh';
    const level = (body.level || 'Pemula') as ExperienceLevel;
    const durationMinutes = Number(body.durationMinutes || 12);
    const estimatedCalories = Number(body.estimatedCalories || 90);
    const safeUrl = sanitizeSafeExternalUrl(String(body.videoUrl || ''));
    const coachCue = String(body.coachCue || '').trim();
    const featured = Boolean(body.featured);

    if (title.length < 3 || title.length > 140) {
      res.status(400).json({ error: 'Judul video latihan wajib diisi (3–140 karakter).' });
      return;
    }
    if (!VALID_VIDEO_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Kategori video latihan tidak valid.' });
      return;
    }
    if (targetBodyPart !== 'Seluruh Tubuh' && !VALID_BODY_AREAS.includes(targetBodyPart)) {
      res.status(400).json({ error: 'Target bagian tubuh tidak valid.' });
      return;
    }
    if (!VALID_LEVELS.includes(level)) {
      res.status(400).json({ error: 'Level latihan tidak valid.' });
      return;
    }
    if (!safeUrl) {
      res.status(400).json({ error: 'URL video harus diawali https:// atau http:// yang valid (misal YouTube/Vimeo).' });
      return;
    }
    if (coachCue.length < 5) {
      res.status(400).json({ error: 'Catatan instruksi pelatih wajib diisi.' });
      return;
    }

    const video = addVideoRecommendationByAdmin({
      title,
      category,
      targetBodyPart,
      level,
      durationMinutes: Math.max(1, Math.min(180, Math.round(durationMinutes))),
      estimatedCalories: Math.max(10, Math.min(2000, Math.round(estimatedCalories))),
      videoUrl: safeUrl,
      coachCue,
      featured,
    });
    res.status(201).json({ video, overview: getTrainerOverview(trainer.id) });
  });

  // ==================== PROTECTED MEMBER ROUTES ====================
  app.get('/api/member/me', requireMemberAuth, (req: AuthRequest, res) => {
    res.json({
      member: sanitizeMember(req.member!),
    });
  });

  app.get('/api/member/email-inbox', requireMemberAuth, (req: AuthRequest, res) => {
    const emails = getEmailDispatchesForRecipient(req.member!.email);
    res.json({ emails });
  });

  app.post('/api/member/weight', requireMemberAuth, (req: AuthRequest, res) => {
    const weightKg = Number(req.body?.weightKg);
    const note = String(req.body?.note || '').trim().slice(0, 120);

    if (!Number.isFinite(weightKg) || weightKg < 35 || weightKg > 250) {
      res.status(400).json({ error: 'Berat badan harus di antara 35 hingga 250 kg.' });
      return;
    }

    const member = req.member!;
    const todayStr = new Date().toISOString().slice(0, 10);
    member.weightKg = Number(weightKg.toFixed(1));
    member.weightHistory = [
      ...member.weightHistory,
      {
        id: `w_${Date.now()}`,
        date: todayStr,
        weightKg: member.weightKg,
        note: note || 'Check-in berat badan',
      },
    ].slice(-30);

    const updatedNutrition = calculateNutritionTargets({
      weightKg: member.weightKg,
      heightCm: member.heightCm,
      age: member.age,
      goal: member.goal,
    });
    member.dailyCalories = updatedNutrition.dailyCalories;
    member.proteinTargetG = updatedNutrition.proteinTargetG;
    member.carbsTargetG = updatedNutrition.carbsTargetG;
    member.fatTargetG = updatedNutrition.fatTargetG;

    saveMember(member);
    res.json({ member: sanitizeMember(member) });
  });

  app.post('/api/member/wellness', requireMemberAuth, (req: AuthRequest, res) => {
    const member = req.member!;
    if (req.body?.hydrationMl !== undefined) {
      const h = Number(req.body.hydrationMl);
      if (Number.isFinite(h) && h >= 0 && h <= 10000) {
        member.hydrationMl = Math.round(h);
      }
    }
    if (req.body?.stepsToday !== undefined) {
      const s = Number(req.body.stepsToday);
      if (Number.isFinite(s) && s >= 0 && s <= 100000) {
        member.stepsToday = Math.round(s);
      }
    }
    saveMember(member);
    res.json({ member: sanitizeMember(member) });
  });

  app.post('/api/member/workout/toggle', requireMemberAuth, (req: AuthRequest, res) => {
    const exerciseId = String(req.body?.exerciseId || '').trim();
    if (!exerciseId || exerciseId.length > 64) {
      res.status(400).json({ error: 'ID latihan tidak valid.' });
      return;
    }
    const member = req.member!;
    const nextValue = !member.completedExercises[exerciseId];
    member.completedExercises = {
      ...member.completedExercises,
      [exerciseId]: nextValue,
    };
    saveMember(member);
    res.json({ member: sanitizeMember(member) });
  });

  app.post('/api/member/program/regenerate', requireMemberAuth, async (req: AuthRequest, res) => {
    try {
      const equipment = String(req.body?.equipment || 'Gym Lengkap').trim().slice(0, 80);
      const focusNote = String(req.body?.focusNote || '').trim().slice(0, 240);
      const member = req.member!;
      const publicMember = sanitizeMember(member);

      const generated = await generatePersonalizedProgram({
        member: publicMember,
        equipment,
        focusNote,
      });

      if (Array.isArray(generated.workoutPlan) && generated.workoutPlan.length > 0) {
        member.workoutPlan = generated.workoutPlan;
        member.completedExercises = {};
      }
      if (Array.isArray(generated.mealPlan) && generated.mealPlan.length > 0) {
        member.mealPlan = generated.mealPlan;
      }

      saveMember(member);
      res.json({ member: sanitizeMember(member) });
    } catch (err: any) {
      console.error('Program generation error:', err);
      res.status(502).json({
        error: err?.message || 'Gagal membuat program personal dengan AI Coach. Pastikan GEMINI_API_KEY aktif.',
      });
    }
  });

  app.post('/api/member/analyze-photo', requireMemberAuth, async (req: AuthRequest, res) => {
    try {
      const imageBase64 = String(req.body?.imageBase64 || '').trim();
      const mimeType = String(req.body?.mimeType || '').trim();
      const mode = req.body?.mode as PhotoAnalysisMode;
      const userNote = String(req.body?.userNote || '').trim().slice(0, 300);
      const thumbnailDataUrl = String(req.body?.thumbnailDataUrl || '').trim();

      if (!VALID_MODES.includes(mode)) {
        res.status(400).json({ error: 'Mode analisis foto tidak valid.' });
        return;
      }
      if (!VALID_PHOTO_MIMES.includes(mimeType)) {
        res.status(400).json({ error: 'Format foto harus JPG, PNG, atau WebP.' });
        return;
      }
      if (!imageBase64 || imageBase64.length > 10_000_000) {
        res.status(400).json({ error: 'Foto tidak ditemukan atau ukuran terlalu besar (maks 7 MB).' });
        return;
      }

      const member = req.member!;
      const analysis = await analyzeMemberPhoto({
        imageBase64,
        mimeType,
        mode,
        userNote,
        member: sanitizeMember(member),
      });

      const modeLabels: Record<PhotoAnalysisMode, string> = {
        posture: 'Analisis Postur & Proporsi',
        form: 'Analisis Teknik Gerakan',
        meal: 'Analisis Makanan & Makro',
      };

      const safeThumb =
        thumbnailDataUrl.startsWith('data:image/') && thumbnailDataUrl.length < 350_000
          ? thumbnailDataUrl
          : undefined;

      const record: PhotoAnalysisRecord = {
        id: `pa_${Date.now()}`,
        createdAt: new Date().toISOString(),
        mode,
        modeLabel: modeLabels[mode],
        userNote,
        imagePreviewDataUrl: safeThumb,
        ...analysis,
      };

      member.photoAnalyses = [record, ...member.photoAnalyses].slice(0, 20);
      saveMember(member);

      res.status(201).json({
        analysis: record,
        member: sanitizeMember(member),
      });
    } catch (err: any) {
      console.error('Photo analysis error:', err);
      res.status(502).json({
        error: err?.message || 'Gagal menganalisis foto. Periksa koneksi atau konfigurasi GEMINI_API_KEY.',
      });
    }
  });

  app.post('/api/member/coach-chat', requireMemberAuth, async (req: AuthRequest, res) => {
    try {
      const message = String(req.body?.message || '').trim().slice(0, 800);
      if (!message) {
        res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
        return;
      }

      const member = req.member!;
      const userMsg = {
        id: `msg_${Date.now()}_u`,
        sender: 'user' as const,
        text: message,
        createdAt: new Date().toISOString(),
      };

      const replyText = await chatWithVirtualCoach({
        member: sanitizeMember(member),
        history: member.coachMessages,
        userMessage: message,
      });

      const coachMsg = {
        id: `msg_${Date.now() + 1}_c`,
        sender: 'coach' as const,
        text: replyText,
        createdAt: new Date().toISOString(),
      };

      member.coachMessages = [...member.coachMessages, userMsg, coachMsg].slice(-40);
      saveMember(member);

      res.json({
        reply: coachMsg,
        member: sanitizeMember(member),
      });
    } catch (err: any) {
      console.error('Coach chat error:', err);
      res.status(502).json({
        error: err?.message || 'Virtual Coach sedang sibuk. Silakan coba beberapa saat lagi.',
      });
    }
  });

  // Body-part intervention photo upload & AI biomechanical evaluation
  app.post('/api/member/interventions', requireMemberAuth, async (req: AuthRequest, res) => {
    try {
      const imageBase64 = String(req.body?.imageBase64 || '').trim();
      const mimeType = String(req.body?.mimeType || '').trim();
      const bodyPart = req.body?.bodyPart as BodyInterventionArea;
      const customBodyPart = String(req.body?.customBodyPart || '').trim().slice(0, 80);
      const angle = (req.body?.angle || 'Tampak Depan') as BodyInterventionAngle;
      const painLevel = Math.max(1, Math.min(10, Math.round(Number(req.body?.painLevel || 3))));
      const focusGoal = String(req.body?.focusGoal || 'Koreksi Postur & Mobilitas').trim().slice(0, 120);
      const userNote = String(req.body?.userNote || '').trim().slice(0, 300);
      const thumbnailDataUrl = String(req.body?.thumbnailDataUrl || '').trim();

      if (!VALID_BODY_AREAS.includes(bodyPart)) {
        res.status(400).json({ error: 'Pilihan bagian tubuh intervensi tidak valid.' });
        return;
      }
      if (bodyPart === 'Bagian Lainnya' && customBodyPart.length < 2) {
        res.status(400).json({
          error: 'Sebutkan nama bagian tubuh lainnya yang ingin dievaluasi (minimal 2 karakter).',
        });
        return;
      }
      if (!VALID_ANGLES.includes(angle)) {
        res.status(400).json({ error: 'Sudut pengambilan foto tidak valid.' });
        return;
      }
      if (!VALID_PHOTO_MIMES.includes(mimeType)) {
        res.status(400).json({ error: 'Format foto harus JPG, PNG, atau WebP.' });
        return;
      }
      if (!imageBase64 || imageBase64.length > 10_000_000) {
        res.status(400).json({ error: 'Foto tidak ditemukan atau ukuran terlalu besar (maks 7 MB).' });
        return;
      }

      const member = req.member!;
      const resolvedCustomPart = bodyPart === 'Bagian Lainnya' ? customBodyPart : undefined;
      const evaluation = await analyzeBodyPartIntervention({
        imageBase64,
        mimeType,
        bodyPart,
        customBodyPart: resolvedCustomPart,
        angle,
        painLevel,
        focusGoal,
        userNote,
        member: sanitizeMember(member),
      });

      const safeThumb =
        thumbnailDataUrl.startsWith('data:image/') && thumbnailDataUrl.length < 350_000
          ? thumbnailDataUrl
          : undefined;

      const record: BodyInterventionRecord = {
        id: `bi_${Date.now()}`,
        createdAt: new Date().toISOString(),
        bodyPart,
        customBodyPart: resolvedCustomPart,
        angle,
        painLevel,
        focusGoal,
        userNote,
        imagePreviewDataUrl: safeThumb,
        ...evaluation,
      };

      member.bodyInterventions = [record, ...(member.bodyInterventions || [])].slice(0, 20);
      saveMember(member);

      res.status(201).json({
        intervention: record,
        member: sanitizeMember(member),
      });
    } catch (err: any) {
      console.error('Body intervention error:', err);
      res.status(502).json({
        error: err?.message || 'Gagal menganalisis foto bagian tubuh intervensi.',
      });
    }
  });

  // Strava-style activity & calorie burn tracker
  app.post('/api/member/activities', requireMemberAuth, (req: AuthRequest, res) => {
    const body = req.body || {};
    const type = body.type as ActivityType;
    const title = String(body.title || '').trim().slice(0, 120);
    const durationMinutes = Number(body.durationMinutes);
    const distanceKm = Math.max(0, Math.min(300, Number(body.distanceKm || 0)));
    const avgHeartRate = body.avgHeartRate ? Math.max(50, Math.min(220, Math.round(Number(body.avgHeartRate)))) : undefined;
    const rpe = Math.max(1, Math.min(10, Math.round(Number(body.rpe || 7))));
    const totalVolumeKg =
      body.totalVolumeKg !== undefined && Number(body.totalVolumeKg) > 0
        ? Math.max(0, Math.min(250000, Math.round(Number(body.totalVolumeKg))))
        : undefined;
    const totalSets =
      body.totalSets !== undefined && Number(body.totalSets) > 0
        ? Math.max(1, Math.min(100, Math.round(Number(body.totalSets))))
        : undefined;
    const topExercise = body.topExercise
      ? String(body.topExercise).trim().slice(0, 80) || undefined
      : undefined;
    const elevationGainM = body.elevationGainM !== undefined ? Math.max(0, Math.min(8000, Math.round(Number(body.elevationGainM)))) : undefined;
    const notes = String(body.notes || '').trim().slice(0, 240);
    const source = (['live', 'manual', 'gpx', 'video'].includes(body.source) ? body.source : 'manual') as ActivityLog['source'];

    if (!VALID_ACTIVITY_TYPES.includes(type)) {
      res.status(400).json({ error: 'Jenis aktivitas tidak valid.' });
      return;
    }
    if (title.length < 2) {
      res.status(400).json({ error: 'Judul sesi aktivitas wajib diisi.' });
      return;
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 600) {
      res.status(400).json({ error: 'Durasi harus antara 1 hingga 600 menit.' });
      return;
    }

    const member = req.member!;
    const metMap: Record<ActivityType, number> = {
      Lari: 9.8,
      Bersepeda: 7.5,
      'Latihan Beban': 6.2,
      HIIT: 8.8,
      'Jalan Cepat': 4.3,
      Mobilitas: 3.0,
    };
    const met = metMap[type] || 6.2;
    const computedKcal = Math.round((met * 3.5 * member.weightKg * durationMinutes) / 200);
    const providedKcal = Number(body.caloriesBurned);
    const caloriesBurned =
      Number.isFinite(providedKcal) && providedKcal >= 5 && providedKcal <= 5000
        ? Math.round(providedKcal)
        : computedKcal;

    const safeRoute = Array.isArray(body.routePoints)
      ? body.routePoints
          .slice(0, 60)
          .filter((p: any) => typeof p?.x === 'number' && typeof p?.y === 'number')
          .map((p: any) => ({
            x: Math.max(0, Math.min(100, Number(p.x.toFixed(1)))),
            y: Math.max(0, Math.min(100, Number(p.y.toFixed(1)))),
          }))
      : undefined;

    const entry: ActivityLog = {
      id: `act_${Date.now()}`,
      type,
      title,
      durationMinutes: Math.round(durationMinutes),
      distanceKm: Number(distanceKm.toFixed(2)),
      caloriesBurned,
      avgHeartRate,
      rpe,
      totalVolumeKg,
      totalSets,
      topExercise,
      elevationGainM,
      routePoints: safeRoute && safeRoute.length >= 2 ? safeRoute : undefined,
      kudosCount: 1,
      notes: notes || undefined,
      recordedAt: new Date().toISOString(),
      source,
    };

    member.activities = [entry, ...(member.activities || [])].slice(0, 50);
    member.currentStreakDays = Math.max(1, (member.currentStreakDays || 0) + (source === 'live' || source === 'gpx' ? 1 : 0));
    saveMember(member);

    res.status(201).json({
      activity: entry,
      member: sanitizeMember(member),
    });
  });

  app.post('/api/member/activities/:id/kudos', requireMemberAuth, (req: AuthRequest, res) => {
    const member = req.member!;
    const target = (member.activities || []).find((a) => a.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Aktivitas tidak ditemukan.' });
      return;
    }
    target.kudosCount = (target.kudosCount || 0) + 1;
    saveMember(member);
    res.json({ member: sanitizeMember(member) });
  });

  app.delete('/api/member/activities/:id', requireMemberAuth, (req: AuthRequest, res) => {
    const member = req.member!;
    const before = (member.activities || []).length;
    member.activities = (member.activities || []).filter((a) => a.id !== req.params.id);
    if (member.activities.length === before) {
      res.status(404).json({ error: 'Aktivitas tidak ditemukan.' });
      return;
    }
    saveMember(member);
    res.json({ member: sanitizeMember(member) });
  });

  app.post('/api/member/calories/intake', requireMemberAuth, (req: AuthRequest, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 100);
    const calories = Number(req.body?.calories);
    const proteinG = Math.max(0, Math.min(300, Math.round(Number(req.body?.proteinG || 0))));
    const carbsG = Math.max(0, Math.min(500, Math.round(Number(req.body?.carbsG || 0))));
    const fatG = Math.max(0, Math.min(250, Math.round(Number(req.body?.fatG || 0))));

    if (title.length < 2 || !Number.isFinite(calories) || calories < 10 || calories > 4000) {
      res.status(400).json({ error: 'Nama makanan dan jumlah kalori (10–4000 kkal) wajib diisi.' });
      return;
    }

    const member = req.member!;
    const log = {
      id: `cal_${Date.now()}`,
      title,
      calories: Math.round(calories),
      proteinG,
      carbsG,
      fatG,
      loggedAt: new Date().toISOString(),
    };
    member.calorieIntakeLogs = [log, ...(member.calorieIntakeLogs || [])].slice(0, 40);
    saveMember(member);
    res.status(201).json({ member: sanitizeMember(member) });
  });

  app.delete('/api/member/calories/intake/:id', requireMemberAuth, (req: AuthRequest, res) => {
    const member = req.member!;
    member.calorieIntakeLogs = (member.calorieIntakeLogs || []).filter((c) => c.id !== req.params.id);
    saveMember(member);
    res.json({ member: sanitizeMember(member) });
  });

  app.get('/api/member/club-leaderboard', requireMemberAuth, (req: AuthRequest, res) => {
    res.json({ leaderboard: getClubLeaderboard(req.member!.id) });
  });

  // Vite middleware in dev / static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kineta Coach server listening on http://localhost:${PORT}`);
  });
}

startServer();
