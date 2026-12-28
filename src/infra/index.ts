import type { AppDataProvider, DataMode } from '../core';
import { createLocalDataProvider } from './local/provider';
import { createSupabaseDataProvider } from './supabase/provider';

export function detectDataMode(env: {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
}): DataMode {
  const url = env.VITE_SUPABASE_URL?.trim();
  const key = env.VITE_SUPABASE_ANON_KEY?.trim();
  return url && key ? 'supabase' : 'local';
}

export function isTimeSimulatorFlagEnabled(): boolean {
  return import.meta.env.VITE_ENABLE_TIME_SIMULATOR === 'true';
}

export function createAppDataProvider(): AppDataProvider {
  const mode = detectDataMode(import.meta.env);
  if (mode === 'supabase') {
    return createSupabaseDataProvider(
      import.meta.env.VITE_SUPABASE_URL as string,
      import.meta.env.VITE_SUPABASE_ANON_KEY as string,
    );
  }
  return createLocalDataProvider();
}
