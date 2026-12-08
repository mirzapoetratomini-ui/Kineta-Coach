export type FitnessGoal =
  | 'Turun Berat Badan'
  | 'Tambah Massa Otot'
  | 'Body Recomposition'
  | 'Kebugaran & Stamina';

export type ExperienceLevel = 'Pemula' | 'Menengah' | 'Lanjutan';

export type MembershipPlanId = 'starter' | 'pro' | 'elite';

export type PaymentMethod =
  | 'Akses Gratis Instan'
  | 'QRIS Instan'
  | 'Virtual Account BCA'
  | 'Virtual Account Mandiri'
  | 'GoPay / OVO';

export type PhotoAnalysisMode = 'posture' | 'form' | 'meal';

export type BodyInterventionArea =
  | 'Dada / Pektoral'
  | 'Punggung / Lats'
  | 'Bahu'
  | 'Lengan & Siku'
  | 'Core & Perut'
  | 'Punggung Bawah'
  | 'Pinggul'
  | 'Paha / Quad & Hamstring'
  | 'Lutut'
  | 'Kaki & Pergelangan'
  | 'Leher & Postur Atas'
  | 'Komposisi Tubuh Umum'
  | 'Bagian Lainnya';

export type BodyInterventionAngle = 'Tampak Depan' | 'Tampak Samping' | 'Tampak Belakang';

export type ActivityType =
  | 'Lari'
  | 'Bersepeda'
  | 'Latihan Beban'
  | 'HIIT'
  | 'Jalan Cepat'
  | 'Mobilitas';

export interface ActivityLog {
  id: string;
  type: ActivityType;
  title: string;
  durationMinutes: number;
  distanceKm: number;
  caloriesBurned: number;
  avgHeartRate?: number;
  rpe: number;
  totalVolumeKg?: number;
  totalSets?: number;
  topExercise?: string;
  elevationGainM?: number;
  routePoints?: { x: number; y: number }[];
  kudosCount: number;
  notes?: string;
  recordedAt: string;
  source: 'live' | 'manual' | 'gpx' | 'video';
}

export interface MealCalorieLog {
  id: string;
  title: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  loggedAt: string;
}

export interface BodyInterventionRecord {
  id: string;
  createdAt: string;
  bodyPart: BodyInterventionArea;
  customBodyPart?: string;
  angle: BodyInterventionAngle;
  painLevel: number;
  focusGoal: string;
  userNote: string;
  imagePreviewDataUrl?: string;
  title: string;
  summary: string;
  assessmentLabel: string;
  strengths: string[];
  corrections: string[];
  actionDrills: string[];
  nutritionTip: string;
  metrics: PhotoAnalysisMetric[];
}

export type VideoCategory =
  | 'Mobilitas & Intervensi'
  | 'Hipertrofi'
  | 'Kardio & Fat Loss'
  | 'Core & Stabilitas'
  | 'Rehabilitasi Sendi';

export interface VideoRecommendation {
  id: string;
  title: string;
  category: VideoCategory;
  targetBodyPart: BodyInterventionArea | 'Seluruh Tubuh';
  level: ExperienceLevel;
  durationMinutes: number;
  estimatedCalories: number;
  videoUrl: string;
  coachCue: string;
  featured: boolean;
  createdAt: string;
}

export interface JoomlaModuleConfig {
  id: string;
  position: string;
  title: string;
  description: string;
  enabled: boolean;
}

export interface ClubLeaderboardEntry {
  rank: number;
  memberName: string;
  goal: FitnessGoal;
  weeklyCalories: number;
  weeklyMinutes: number;
  streakDays: number;
  isCurrentUser?: boolean;
}

export interface MembershipPlan {
  id: MembershipPlanId;
  name: string;
  tagline: string;
  priceIdr: number;
  minPriceIdr?: number;
  billingCycle: string;
  recommended?: boolean;
  features: string[];
}

export interface CoachProfile {
  name: string;
  title: string;
  experienceYears: number;
  activeClients: number;
  completionRate: string;
  location: string;
  bio: string;
}

export interface PortalProgram {
  id: string;
  category: 'Fat Loss' | 'Hipertrofi' | 'Mobilitas' | 'Nutrisi';
  title: string;
  subtitle: string;
  durationWeeks: number;
  sessionsPerWeek: number;
  level: ExperienceLevel;
  imageUrl?: string;
  highlights: string[];
  recommendedPlanId: MembershipPlanId;
}

export interface PortalArticle {
  id: string;
  moduleTag: string;
  title: string;
  excerpt: string;
  readTime: string;
  publishedAt: string;
  body: string[];
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  beforeStat: string;
  afterStat: string;
  duration: string;
  quote: string;
}

export interface ExerciseItem {
  id: string;
  name: string;
  sets: string;
  reps: string;
  restSeconds: number;
  rpe: string;
  cue: string;
}

export interface WorkoutDay {
  dayIndex: number; // 0 = Senin .. 6 = Minggu
  dayLabel: string;
  focusTitle: string;
  estimatedMinutes: number;
  isRestDay?: boolean;
  exercises: ExerciseItem[];
}

export interface MealItem {
  id: string;
  slot: string;
  title: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  notes: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  note?: string;
}

export interface PhotoAnalysisMetric {
  label: string;
  value: string;
}

export interface PhotoAnalysisRecord {
  id: string;
  createdAt: string;
  mode: PhotoAnalysisMode;
  modeLabel: string;
  userNote: string;
  imagePreviewDataUrl?: string;
  title: string;
  summary: string;
  assessmentLabel: string;
  strengths: string[];
  corrections: string[];
  actionDrills: string[];
  nutritionTip: string;
  metrics: PhotoAnalysisMetric[];
}

export interface CoachMessage {
  id: string;
  sender: 'user' | 'coach';
  text: string;
  createdAt: string;
  isDirectAdmin?: boolean;
  authorLabel?: string;
  trainerId?: string;
}

export interface AdminAssignedVideo {
  id: string;
  videoId: string;
  title: string;
  category: VideoCategory;
  targetBodyPart: BodyInterventionArea | 'Seluruh Tubuh';
  coachNote: string;
  assignedAt: string;
  assignedBy?: string;
}

export type TrainerAccessScope = 'assigned' | 'all';

export interface PublicTrainerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  certification: string;
  bio: string;
  status: 'active' | 'suspended';
  accessScope: TrainerAccessScope;
  assignedMemberIds: string[];
  isDemo?: boolean;
  createdAt: string;
}

export interface EmailDispatch {
  id: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  invoiceNumber: string;
  accessCode: string;
  planName: string;
  sentAt: string;
  bodyLines: string[];
}

export interface PaymentRecord {
  id: string;
  memberId: string;
  email: string;
  planId: MembershipPlanId;
  planName: string;
  amountIdr: number;
  method: PaymentMethod;
  invoiceNumber: string;
  status: 'paid';
  paidAt: string;
}

export interface PublicMemberProfile {
  id: string;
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
  planName: string;
  isDemo?: boolean;
  status: 'active' | 'suspended';
  createdAt: string;
  expiresAt: string;
  dailyCalories: number;
  proteinTargetG: number;
  carbsTargetG: number;
  fatTargetG: number;
  currentStreakDays: number;
  hydrationMl: number;
  hydrationTargetMl: number;
  stepsToday: number;
  stepsTarget: number;
  weightHistory: WeightEntry[];
  workoutPlan: WorkoutDay[];
  mealPlan: MealItem[];
  completedExercises: Record<string, boolean>;
  photoAnalyses: PhotoAnalysisRecord[];
  bodyInterventions: BodyInterventionRecord[];
  activities: ActivityLog[];
  calorieIntakeLogs: MealCalorieLog[];
  coachMessages: CoachMessage[];
  adminCoachNote?: string;
  adminCoachNoteUpdatedAt?: string;
  assignedVideos?: AdminAssignedVideo[];
}

export interface CheckoutReceipt {
  invoiceNumber: string;
  amountIdr: number;
  method: PaymentMethod;
  paidAt: string;
  planName: string;
  emailDispatch: EmailDispatch;
}

export interface AdminOverviewData {
  stats: {
    totalMembers: number;
    activeMembers: number;
    totalTrainers: number;
    activeTrainers: number;
    totalRevenueIdr: number;
    totalPhotoAnalyses: number;
    totalEmailsSent: number;
    totalVideoRecommendations: number;
    totalActivitiesLogged: number;
  };
  members: PublicMemberProfile[];
  trainers: PublicTrainerProfile[];
  payments: PaymentRecord[];
  emailDispatches: EmailDispatch[];
  coach: CoachProfile;
  plans: MembershipPlan[];
  programs: PortalProgram[];
  videoRecommendations: VideoRecommendation[];
  joomlaModules: JoomlaModuleConfig[];
}

export interface TrainerOverviewData {
  trainer: PublicTrainerProfile;
  members: PublicMemberProfile[];
  videoRecommendations: VideoRecommendation[];
}
