import type { SyncStatusSnapshot } from '../../core';

export interface QueuedMutation {
  id: string;
  entity: string;
  action: string;
  payload: unknown;
  createdAt: string;
}

function getQueueKey(userId: string): string {
  return `statforge:v1:sync-queue:${userId}`;
}

export class SupabaseSyncQueue {
  private lastSyncedAt: string | null = null;
  private activeUserId: string | null = null;
  private flushing = false;

  setActiveUser(userId: string | null): void {
    this.activeUserId = userId;
  }

  private readQueue(userId: string): QueuedMutation[] {
    try {
      const raw = window.localStorage.getItem(getQueueKey(userId));
      return raw ? (JSON.parse(raw) as QueuedMutation[]) : [];
    } catch {
      return [];
    }
  }

  private writeQueue(userId: string, queue: QueuedMutation[]): void {
    try {
      window.localStorage.setItem(getQueueKey(userId), JSON.stringify(queue));
    } catch {
      // ignore storage quota errors
    }
  }

  enqueue(userId: string, mutation: Omit<QueuedMutation, 'id' | 'createdAt'>): void {
    const queue = this.readQueue(userId);
    queue.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      ...mutation,
      createdAt: new Date().toISOString(),
    });
    this.writeQueue(userId, queue);
  }

  getStatus(): SyncStatusSnapshot {
    const userId = this.activeUserId;
    const pendingCount = userId ? this.readQueue(userId).length : 0;
    const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
    return {
      pendingCount,
      isOnline,
      lastSyncedAt: this.lastSyncedAt,
    };
  }

  async flush(
    executor?: (item: QueuedMutation) => Promise<void>,
  ): Promise<void> {
    if (this.flushing || !this.activeUserId) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    this.flushing = true;
    try {
      const userId = this.activeUserId;
      const queue = this.readQueue(userId);
      if (queue.length === 0) {
        this.lastSyncedAt = new Date().toISOString();
        return;
      }
      if (!executor) return;

      const remaining: QueuedMutation[] = [];
      for (const item of queue) {
        try {
          await executor(item);
        } catch {
          remaining.push(item);
        }
      }
      this.writeQueue(userId, remaining);
      if (remaining.length === 0) {
        this.lastSyncedAt = new Date().toISOString();
      }
    } finally {
      this.flushing = false;
    }
  }
}
