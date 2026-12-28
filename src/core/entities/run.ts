import type { DateKey } from './user';

export interface RunLog {
  id: string;
  userId: string;
  runDate: DateKey;
  distanceKm: number;
  durationMinutes: number;
  paceSecPerKm: number;
  minTargetKmSnapshot: number;
  metMinTarget: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
