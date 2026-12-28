export type DateKey = string;

export type IsoWeekKey = string;

export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DayCutoffHour = 0 | 1 | 2 | 3 | 4;

export type DataMode = 'supabase' | 'local';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  isDemo: boolean;
  dayCutoffHour: DayCutoffHour;
  runningMinKm: number;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  userId: string;
  accessToken: string;
  profile: UserProfile;
  mode: DataMode;
}
