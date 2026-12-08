import {
  ActivityLog,
  ActivityType,
  AdminOverviewData,
  BodyInterventionAngle,
  BodyInterventionArea,
  BodyInterventionRecord,
  CheckoutReceipt,
  ClubLeaderboardEntry,
  CoachMessage,
  CoachProfile,
  EmailDispatch,
  ExperienceLevel,
  FitnessGoal,
  JoomlaModuleConfig,
  MembershipPlan,
  MembershipPlanId,
  PaymentMethod,
  PhotoAnalysisMode,
  PhotoAnalysisRecord,
  PortalArticle,
  PortalProgram,
  PublicMemberProfile,
  PublicTrainerProfile,
  Testimonial,
  TrainerAccessScope,
  TrainerOverviewData,
  VideoCategory,
  VideoRecommendation,
} from '../types/gym';

export interface PublicPortalData {
  coach: CoachProfile;
  plans: MembershipPlan[];
  programs: PortalProgram[];
  articles: PortalArticle[];
  testimonials: Testimonial[];
  faqs: { q: string; a: string }[];
  videoRecommendations: VideoRecommendation[];
  joomlaModules: JoomlaModuleConfig[];
}

async function requestJson<T>(url: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export const api = {
  getPortal: () => requestJson<PublicPortalData>('/api/public/portal'),

  checkout: (payload: {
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
    amountIdr: number;
  }) =>
    requestJson<{ receipt: CheckoutReceipt; memberEmail: string }>('/api/auth/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (email: string, accessCode: string) =>
    requestJson<{ token: string; member: PublicMemberProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, accessCode }),
    }),

  demoLogin: () =>
    requestJson<{ token: string; member: PublicMemberProfile }>('/api/auth/demo-login', {
      method: 'POST',
    }),

  getMemberMe: (token: string) =>
    requestJson<{ member: PublicMemberProfile }>('/api/member/me', {}, token),

  getEmailInbox: (token: string) =>
    requestJson<{ emails: EmailDispatch[] }>('/api/member/email-inbox', {}, token),

  logWeight: (token: string, weightKg: number, note?: string) =>
    requestJson<{ member: PublicMemberProfile }>(
      '/api/member/weight',
      { method: 'POST', body: JSON.stringify({ weightKg, note }) },
      token,
    ),

  updateWellness: (token: string, payload: { hydrationMl?: number; stepsToday?: number }) =>
    requestJson<{ member: PublicMemberProfile }>(
      '/api/member/wellness',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  toggleExercise: (token: string, exerciseId: string) =>
    requestJson<{ member: PublicMemberProfile }>(
      '/api/member/workout/toggle',
      { method: 'POST', body: JSON.stringify({ exerciseId }) },
      token,
    ),

  regenerateProgram: (token: string, equipment: string, focusNote: string) =>
    requestJson<{ member: PublicMemberProfile }>(
      '/api/member/program/regenerate',
      { method: 'POST', body: JSON.stringify({ equipment, focusNote }) },
      token,
    ),

  analyzePhoto: (
    token: string,
    payload: {
      imageBase64: string;
      mimeType: string;
      mode: PhotoAnalysisMode;
      userNote: string;
      thumbnailDataUrl?: string;
    },
  ) =>
    requestJson<{ analysis: PhotoAnalysisRecord; member: PublicMemberProfile }>(
      '/api/member/analyze-photo',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  sendCoachChat: (token: string, message: string) =>
    requestJson<{ reply: CoachMessage; member: PublicMemberProfile }>(
      '/api/member/coach-chat',
      { method: 'POST', body: JSON.stringify({ message }) },
      token,
    ),

  analyzeBodyIntervention: (
    token: string,
    payload: {
      imageBase64: string;
      mimeType: string;
      bodyPart: BodyInterventionArea;
      customBodyPart?: string;
      angle: BodyInterventionAngle;
      painLevel: number;
      focusGoal: string;
      userNote: string;
      thumbnailDataUrl?: string;
    },
  ) =>
    requestJson<{ intervention: BodyInterventionRecord; member: PublicMemberProfile }>(
      '/api/member/interventions',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  logActivity: (
    token: string,
    payload: {
      type: ActivityType;
      title: string;
      durationMinutes: number;
      distanceKm?: number;
      caloriesBurned?: number;
      avgHeartRate?: number;
      rpe?: number;
      totalVolumeKg?: number;
      totalSets?: number;
      topExercise?: string;
      elevationGainM?: number;
      routePoints?: { x: number; y: number }[];
      notes?: string;
      source?: ActivityLog['source'];
    },
  ) =>
    requestJson<{ activity: ActivityLog; member: PublicMemberProfile }>(
      '/api/member/activities',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  giveActivityKudos: (token: string, activityId: string) =>
    requestJson<{ member: PublicMemberProfile }>(
      `/api/member/activities/${encodeURIComponent(activityId)}/kudos`,
      { method: 'POST' },
      token,
    ),

  deleteActivity: (token: string, activityId: string) =>
    requestJson<{ member: PublicMemberProfile }>(
      `/api/member/activities/${encodeURIComponent(activityId)}`,
      { method: 'DELETE' },
      token,
    ),

  logCalorieIntake: (
    token: string,
    payload: {
      title: string;
      calories: number;
      proteinG?: number;
      carbsG?: number;
      fatG?: number;
    },
  ) =>
    requestJson<{ member: PublicMemberProfile }>(
      '/api/member/calories/intake',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    ),

  deleteCalorieIntake: (token: string, id: string) =>
    requestJson<{ member: PublicMemberProfile }>(
      `/api/member/calories/intake/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      token,
    ),

  getClubLeaderboard: (token: string) =>
    requestJson<{ leaderboard: ClubLeaderboardEntry[] }>('/api/member/club-leaderboard', {}, token),

  // Admin API
  getAdminStatus: () =>
    requestJson<{ configured: boolean; envManaged: boolean }>('/api/admin/status'),

  bootstrapAdmin: (passcode: string) =>
    requestJson<{ token: string }>('/api/admin/bootstrap', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  loginAdmin: (passcode: string) =>
    requestJson<{ token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),

  getAdminOverview: (adminToken: string) =>
    requestJson<AdminOverviewData>('/api/admin/overview', {}, adminToken),

  toggleMemberStatus: (adminToken: string, memberId: string) =>
    requestJson<{ member: PublicMemberProfile; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/status`,
      { method: 'PATCH' },
      adminToken,
    ),

  extendMember: (adminToken: string, memberId: string, days = 30) =>
    requestJson<{ member: PublicMemberProfile; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/extend`,
      { method: 'POST', body: JSON.stringify({ days }) },
      adminToken,
    ),

  reissueMemberCode: (adminToken: string, memberId: string) =>
    requestJson<{ emailDispatch: EmailDispatch; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/reissue-code`,
      { method: 'POST' },
      adminToken,
    ),

  addCmsProgram: (
    adminToken: string,
    payload: {
      category: PortalProgram['category'];
      title: string;
      subtitle: string;
      durationWeeks: number;
      sessionsPerWeek: number;
      level: ExperienceLevel;
      highlights: string[];
    },
  ) =>
    requestJson<{ program: PortalProgram; overview: AdminOverviewData }>(
      '/api/admin/cms/programs',
      { method: 'POST', body: JSON.stringify(payload) },
      adminToken,
    ),

  deleteCmsProgram: (adminToken: string, programId: string) =>
    requestJson<{ overview: AdminOverviewData }>(
      `/api/admin/cms/programs/${encodeURIComponent(programId)}`,
      { method: 'DELETE' },
      adminToken,
    ),

  updateAdminSettings: (
    adminToken: string,
    payload: {
      coachBio?: string;
      coachLocation?: string;
      planPriceIdr?: number;
      planTagline?: string;
    },
  ) =>
    requestJson<{ overview: AdminOverviewData }>(
      '/api/admin/cms/settings',
      { method: 'PUT', body: JSON.stringify(payload) },
      adminToken,
    ),

  addAdminVideo: (
    adminToken: string,
    payload: {
      title: string;
      category: VideoCategory;
      targetBodyPart: BodyInterventionArea | 'Seluruh Tubuh';
      level: ExperienceLevel;
      durationMinutes: number;
      estimatedCalories: number;
      videoUrl: string;
      coachCue: string;
      featured: boolean;
    },
  ) =>
    requestJson<{ video: VideoRecommendation; overview: AdminOverviewData }>(
      '/api/admin/videos',
      { method: 'POST', body: JSON.stringify(payload) },
      adminToken,
    ),

  toggleAdminVideoFeatured: (adminToken: string, videoId: string) =>
    requestJson<{ overview: AdminOverviewData }>(
      `/api/admin/videos/${encodeURIComponent(videoId)}/featured`,
      { method: 'PATCH' },
      adminToken,
    ),

  deleteAdminVideo: (adminToken: string, videoId: string) =>
    requestJson<{ overview: AdminOverviewData }>(
      `/api/admin/videos/${encodeURIComponent(videoId)}`,
      { method: 'DELETE' },
      adminToken,
    ),

  toggleJoomlaModule: (adminToken: string, moduleId: string) =>
    requestJson<{ joomlaModules: JoomlaModuleConfig[]; overview: AdminOverviewData }>(
      `/api/admin/cms/modules/${encodeURIComponent(moduleId)}`,
      { method: 'PATCH' },
      adminToken,
    ),

  sendAdminCoachMessage: (adminToken: string, memberId: string, text: string) =>
    requestJson<{ member: PublicMemberProfile; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/coach-message`,
      { method: 'POST', body: JSON.stringify({ text }) },
      adminToken,
    ),

  updateMemberCoachingTargets: (
    adminToken: string,
    memberId: string,
    payload: {
      adminCoachNote?: string;
      dailyCalories?: number;
      proteinTargetG?: number;
      carbsTargetG?: number;
      fatTargetG?: number;
    },
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/coaching-targets`,
      { method: 'PUT', body: JSON.stringify(payload) },
      adminToken,
    ),

  addMemberExercise: (
    adminToken: string,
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
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/workout-exercise`,
      { method: 'POST', body: JSON.stringify(payload) },
      adminToken,
    ),

  removeMemberExercise: (
    adminToken: string,
    memberId: string,
    dayIndex: number,
    exerciseId: string,
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/workout-exercise`,
      { method: 'DELETE', body: JSON.stringify({ dayIndex, exerciseId }) },
      adminToken,
    ),

  assignVideoToMember: (
    adminToken: string,
    memberId: string,
    videoId: string,
    coachNote: string,
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: AdminOverviewData }>(
      `/api/admin/members/${encodeURIComponent(memberId)}/assign-video`,
      { method: 'POST', body: JSON.stringify({ videoId, coachNote }) },
      adminToken,
    ),

  downloadJoomlaArtifact: async (
    adminToken: string,
    kind: 'package' | 'module' | 'sql',
    baseUrl: string,
  ): Promise<string> => {
    const qs = new URLSearchParams({ baseUrl }).toString();
    const res = await fetch(`/api/admin/joomla/download/${kind}?${qs}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error((errData as { error?: string }).error || 'Gagal mengunduh paket Joomla.');
    }
    const blob = await res.blob();
    const filename =
      kind === 'package'
        ? 'pkg_kinetacoach.zip'
        : kind === 'module'
          ? 'mod_kinetacoach.zip'
          : 'kinetacoach_mysql_schema.sql';
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return filename;
  },

  // Admin Trainer Account Management
  createTrainer: (
    adminToken: string,
    payload: {
      name: string;
      email: string;
      phone: string;
      specialty: string;
      certification: string;
      bio: string;
      password: string;
      accessScope: TrainerAccessScope;
      assignedMemberIds: string[];
    },
  ) =>
    requestJson<{ trainer: PublicTrainerProfile; overview: AdminOverviewData }>(
      '/api/admin/trainers',
      { method: 'POST', body: JSON.stringify(payload) },
      adminToken,
    ),

  toggleTrainerStatus: (adminToken: string, trainerId: string) =>
    requestJson<{ trainer: PublicTrainerProfile; overview: AdminOverviewData }>(
      `/api/admin/trainers/${encodeURIComponent(trainerId)}/status`,
      { method: 'PATCH' },
      adminToken,
    ),

  updateTrainerAssignments: (
    adminToken: string,
    trainerId: string,
    payload: { accessScope: TrainerAccessScope; assignedMemberIds: string[] },
  ) =>
    requestJson<{ trainer: PublicTrainerProfile; overview: AdminOverviewData }>(
      `/api/admin/trainers/${encodeURIComponent(trainerId)}/assignments`,
      { method: 'PUT', body: JSON.stringify(payload) },
      adminToken,
    ),

  resetTrainerPassword: (adminToken: string, trainerId: string, newPassword: string) =>
    requestJson<{ trainer: PublicTrainerProfile; overview: AdminOverviewData }>(
      `/api/admin/trainers/${encodeURIComponent(trainerId)}/reset-password`,
      { method: 'POST', body: JSON.stringify({ newPassword }) },
      adminToken,
    ),

  // Dedicated Trainer Role (Training Delivery) API
  loginTrainer: (email: string, password: string) =>
    requestJson<{ token: string; overview: TrainerOverviewData }>('/api/auth/trainer-login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  demoLoginTrainer: () =>
    requestJson<{ token: string; overview: TrainerOverviewData }>('/api/auth/trainer-demo-login', {
      method: 'POST',
    }),

  getTrainerOverview: (trainerToken: string) =>
    requestJson<TrainerOverviewData>('/api/trainer/overview', {}, trainerToken),

  sendTrainerCoachMessage: (trainerToken: string, memberId: string, text: string) =>
    requestJson<{ member: PublicMemberProfile; overview: TrainerOverviewData }>(
      `/api/trainer/members/${encodeURIComponent(memberId)}/coach-message`,
      { method: 'POST', body: JSON.stringify({ text }) },
      trainerToken,
    ),

  updateTrainerMemberTargets: (
    trainerToken: string,
    memberId: string,
    payload: {
      adminCoachNote?: string;
      dailyCalories?: number;
      proteinTargetG?: number;
      carbsTargetG?: number;
      fatTargetG?: number;
    },
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: TrainerOverviewData }>(
      `/api/trainer/members/${encodeURIComponent(memberId)}/coaching-targets`,
      { method: 'PUT', body: JSON.stringify(payload) },
      trainerToken,
    ),

  addTrainerMemberExercise: (
    trainerToken: string,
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
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: TrainerOverviewData }>(
      `/api/trainer/members/${encodeURIComponent(memberId)}/workout-exercise`,
      { method: 'POST', body: JSON.stringify(payload) },
      trainerToken,
    ),

  removeTrainerMemberExercise: (
    trainerToken: string,
    memberId: string,
    dayIndex: number,
    exerciseId: string,
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: TrainerOverviewData }>(
      `/api/trainer/members/${encodeURIComponent(memberId)}/workout-exercise`,
      { method: 'DELETE', body: JSON.stringify({ dayIndex, exerciseId }) },
      trainerToken,
    ),

  assignTrainerVideoToMember: (
    trainerToken: string,
    memberId: string,
    videoId: string,
    coachNote: string,
  ) =>
    requestJson<{ member: PublicMemberProfile; overview: TrainerOverviewData }>(
      `/api/trainer/members/${encodeURIComponent(memberId)}/assign-video`,
      { method: 'POST', body: JSON.stringify({ videoId, coachNote }) },
      trainerToken,
    ),

  addTrainerVideo: (
    trainerToken: string,
    payload: {
      title: string;
      category: VideoCategory;
      targetBodyPart: BodyInterventionArea | 'Seluruh Tubuh';
      level: ExperienceLevel;
      durationMinutes: number;
      estimatedCalories: number;
      videoUrl: string;
      coachCue: string;
      featured: boolean;
    },
  ) =>
    requestJson<{ video: VideoRecommendation; overview: TrainerOverviewData }>(
      '/api/trainer/videos',
      { method: 'POST', body: JSON.stringify(payload) },
      trainerToken,
    ),
};
