import type {
  AuthRepository,
  Session,
  SignInInput,
  SignUpInput,
  UpdateProfilePreferencesInput,
  UserProfile,
} from '../../core';
import {
  createDemoUserRecord,
  DEMO_USER_ID,
  ensureDemoSeeded,
  resetDemoSeed,
} from './seedDemo';
import {
  generateId,
  hashLocalPassword,
  readLocalSession,
  readLocalUserData,
  readLocalUsers,
  writeLocalSession,
  writeLocalUsers,
  type LocalUserRecord,
} from './storage';

function toProfile(record: LocalUserRecord): UserProfile {
  return {
    id: record.id,
    email: record.email,
    displayName: record.displayName,
    isDemo: record.isDemo,
    dayCutoffHour: record.dayCutoffHour,
    runningMinKm: record.runningMinKm,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function toSession(record: LocalUserRecord, accessToken: string): Session {
  return {
    userId: record.id,
    accessToken,
    profile: toProfile(record),
    mode: 'local',
  };
}

export class LocalAuthRepository implements AuthRepository {
  private readonly listeners = new Set<(session: Session | null) => void>();

  private emit(session: Session | null): void {
    for (const listener of this.listeners) {
      listener(session);
    }
  }

  async getSession(): Promise<Session | null> {
    const rawSession = readLocalSession();
    if (!rawSession) return null;

    const users = readLocalUsers();
    let user = users.find((u) => u.id === rawSession.userId);
    if (!user && rawSession.userId === DEMO_USER_ID) {
      user = createDemoUserRecord();
      writeLocalUsers([...users, user]);
      ensureDemoSeeded();
    }
    if (!user) {
      writeLocalSession(null);
      return null;
    }
    return toSession(user, rawSession.accessToken);
  }

  async signUp(input: SignUpInput): Promise<Session> {
    const email = input.email.trim().toLowerCase();
    const displayName = input.displayName.trim();
    if (!email || !email.includes('@')) {
      throw new Error('Informe um e-mail válido.');
    }
    if (input.password.length < 6) {
      throw new Error('A senha deve ter pelo menos 6 caracteres.');
    }
    if (displayName.length < 2) {
      throw new Error('Informe um nome ou apelido com pelo menos 2 caracteres.');
    }

    const users = readLocalUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const nowIso = new Date().toISOString();
    const record: LocalUserRecord = {
      id: generateId(),
      email,
      displayName,
      isDemo: false,
      dayCutoffHour: 0,
      runningMinKm: 3.0,
      passwordHash: hashLocalPassword(input.password),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeLocalUsers([...users, record]);
    readLocalUserData(record.id);

    const token = `local-token-${generateId()}`;
    writeLocalSession({ userId: record.id, accessToken: token });
    const session = toSession(record, token);
    this.emit(session);
    return session;
  }

  async signIn(input: SignInInput): Promise<Session> {
    const email = input.email.trim().toLowerCase();
    if (!email || !input.password) {
      throw new Error('Preencha e-mail e senha.');
    }

    const users = readLocalUsers();
    const user = users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.passwordHash !== hashLocalPassword(input.password)) {
      throw new Error('E-mail ou senha inválidos.');
    }

    readLocalUserData(user.id);

    const token = `local-token-${generateId()}`;
    writeLocalSession({ userId: user.id, accessToken: token });
    const session = toSession(user, token);
    this.emit(session);
    return session;
  }

  async signInDemo(): Promise<Session> {
    const users = readLocalUsers();
    let demoUser = users.find((u) => u.id === DEMO_USER_ID);
    if (!demoUser) {
      demoUser = createDemoUserRecord();
      writeLocalUsers([...users, demoUser]);
    }
    ensureDemoSeeded();

    const token = `local-demo-${generateId()}`;
    writeLocalSession({ userId: demoUser.id, accessToken: token });
    const session = toSession(demoUser, token);
    this.emit(session);
    return session;
  }

  async updateProfilePreferences(
    userId: string,
    input: UpdateProfilePreferencesInput,
  ): Promise<UserProfile> {
    const users = readLocalUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      throw new Error('Usuário não encontrado.');
    }
    const existing = users[idx];
    const updated: LocalUserRecord = {
      ...existing,
      displayName:
        input.displayName !== undefined && input.displayName.trim().length >= 2
          ? input.displayName.trim()
          : existing.displayName,
      dayCutoffHour: input.dayCutoffHour ?? existing.dayCutoffHour,
      runningMinKm:
        input.runningMinKm !== undefined && input.runningMinKm > 0
          ? Math.round(input.runningMinKm * 100) / 100
          : existing.runningMinKm,
      updatedAt: new Date().toISOString(),
    };
    const nextUsers = [...users];
    nextUsers[idx] = updated;
    writeLocalUsers(nextUsers);

    const currentSession = readLocalSession();
    if (currentSession?.userId === userId) {
      this.emit(toSession(updated, currentSession.accessToken));
    }
    return toProfile(updated);
  }

  async resetDemoAccount(): Promise<Session> {
    const users = readLocalUsers();
    const demoUser = createDemoUserRecord();
    const others = users.filter((u) => u.id !== DEMO_USER_ID);
    writeLocalUsers([...others, demoUser]);
    resetDemoSeed();

    const token = `local-demo-${generateId()}`;
    writeLocalSession({ userId: DEMO_USER_ID, accessToken: token });
    const session = toSession(demoUser, token);
    this.emit(session);
    return session;
  }

  async signOut(): Promise<void> {
    writeLocalSession(null);
    this.emit(null);
  }

  onAuthStateChange(listener: (session: Session | null) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
