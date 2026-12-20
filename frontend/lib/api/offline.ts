import { getOfflineQueue, removeOfflineAction } from '../storage';
import { isAxiosError } from 'axios';
import { apiClient } from './client';
import { profileToApi } from './mappers';

let replay: Promise<number> | undefined;

export function drainOfflineQueue(): Promise<number> {
  replay ??= replayPending().finally(() => {
    replay = undefined;
  });
  return replay;
}

async function replayPending(): Promise<number> {
  const queue = await getOfflineQueue();
  let synced = 0;
  for (const item of queue) {
    try {
      if (item.type === 'log_activity') {
        await apiClient.post('/log_activity', item.payload);
      } else if (item.type === 'save_profile') {
        await apiClient.post('/users/profile', profileToApi((item.payload as any).profile));
      } else {
        break;
      }
      synced++;
    } catch (err) {
      // Preserve work during outages, rate limits and expired sessions.
      const status = isAxiosError(err) ? err.response?.status : undefined;
      if (status !== 400 && status !== 422) break;
    }
    await removeOfflineAction(item.id);
  }
  return synced;
}
