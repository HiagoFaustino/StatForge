import type { AppDataProvider } from '../../core';
import { LocalAuthRepository } from './authRepository';
import { LocalDisciplineRepository } from './disciplineRepository';
import { LocalGoalRepository } from './goalRepository';
import { LocalHistoryRepository } from './historyRepository';
import { LocalRunRepository } from './runRepository';
import { LocalStatsRepository } from './statsRepository';
import { exportLocalUserBackup, importLocalUserBackup } from './storage';
import { LocalWorkoutRepository } from './workoutRepository';

export function createLocalDataProvider(): AppDataProvider {
  return {
    mode: 'local',
    auth: new LocalAuthRepository(),
    stats: new LocalStatsRepository(),
    goals: new LocalGoalRepository(),
    discipline: new LocalDisciplineRepository(),
    history: new LocalHistoryRepository(),
    workout: new LocalWorkoutRepository(),
    run: new LocalRunRepository(),
    backup: {
      exportUserBackup: async (userId) => exportLocalUserBackup(userId),
      importUserBackup: async (userId, payload) => importLocalUserBackup(userId, payload),
    },
  };
}
