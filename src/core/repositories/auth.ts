import type { DayCutoffHour, Session, UserProfile } from '../entities/user';

export interface SignUpInput {
  email: string;
  password: string;
  displayName: string;
}

export interface SignInInput {
  email: string;
  password: string;
}

export interface UpdateProfilePreferencesInput {
  displayName?: string;
  dayCutoffHour?: DayCutoffHour;
  runningMinKm?: number;
}

export interface AuthRepository {
  getSession(): Promise<Session | null>;
  signUp(input: SignUpInput): Promise<Session>;
  signIn(input: SignInInput): Promise<Session>;
  signInDemo(): Promise<Session>;
  signOut(): Promise<void>;
  updateProfilePreferences(
    userId: string,
    input: UpdateProfilePreferencesInput,
  ): Promise<UserProfile>;
  resetDemoAccount?(): Promise<Session>;
  onAuthStateChange(listener: (session: Session | null) => void): () => void;
}
