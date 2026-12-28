import type { SupabaseClient, Session as SupaSession } from '@supabase/supabase-js';
import type {
  AuthRepository,
  Session,
  SignInInput,
  SignUpInput,
  UpdateProfilePreferencesInput,
  UserProfile,
} from '../../core';
import { mapProfile, type ProfileRow } from './mappers';

export class SupabaseAuthRepository implements AuthRepository {
  constructor(private readonly client: SupabaseClient) {}

  private async toSession(supaSession: SupaSession): Promise<Session> {
    const { user } = supaSession;
    const { data: row } = await this.client
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle<ProfileRow>();

    const fallbackDisplayName =
      (typeof user.user_metadata?.display_name === 'string' &&
        user.user_metadata.display_name.trim()) ||
      (user.email?.split('@')[0] ?? 'Jogador');

    const profile: UserProfile = row
      ? mapProfile(row)
      : {
          id: user.id,
          email: user.email ?? '',
          displayName: fallbackDisplayName,
          isDemo: false,
          dayCutoffHour: 0,
          runningMinKm: 3.0,
          createdAt: user.created_at,
          updatedAt: user.created_at,
        };

    return {
      userId: user.id,
      accessToken: supaSession.access_token,
      profile,
      mode: 'supabase',
    };
  }

  async getSession(): Promise<Session | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error || !data.session) return null;
    return this.toSession(data.session);
  }

  async signUp(input: SignUpInput): Promise<Session> {
    const { data, error } = await this.client.auth.signUp({
      email: input.email.trim().toLowerCase(),
      password: input.password,
      options: {
        data: {
          display_name: input.displayName.trim(),
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.session) {
      throw new Error(
        'Conta criada! Verifique seu e-mail para confirmar o cadastro antes de entrar.',
      );
    }
    return this.toSession(data.session);
  }

  async signIn(input: SignInInput): Promise<Session> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });
    if (error || !data.session) {
      throw new Error(error?.message ?? 'Não foi possível entrar.');
    }
    return this.toSession(data.session);
  }

  async signInDemo(): Promise<Session> {
    throw new Error(
      'A Conta Demo rápida está disponível apenas no Modo Local (sem variáveis Supabase configuradas).',
    );
  }

  async updateProfilePreferences(
    userId: string,
    input: UpdateProfilePreferencesInput,
  ): Promise<UserProfile> {
    const patch: Record<string, unknown> = {};
    if (input.displayName !== undefined) patch.display_name = input.displayName.trim();
    if (input.dayCutoffHour !== undefined) patch.day_cutoff_hour = input.dayCutoffHour;
    if (input.runningMinKm !== undefined) patch.running_min_km = input.runningMinKm;

    const { data, error } = await this.client
      .from('profiles')
      .update(patch)
      .eq('user_id', userId)
      .select('*')
      .single<ProfileRow>();
    if (error) throw new Error(error.message);
    return mapProfile(data);
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut();
    if (error) throw new Error(error.message);
  }

  onAuthStateChange(listener: (session: Session | null) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((_event, supaSession) => {
      if (!supaSession) {
        listener(null);
        return;
      }
      void this.toSession(supaSession).then(listener);
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }
}
