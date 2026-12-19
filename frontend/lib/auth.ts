import axios from 'axios';

import { getAuthToken, getUserId, setAuthSession } from './storage';

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');

/**
 * Register this install with the API if needed.
 * The server issues a user id and a secret token; the token is stored locally
 * and sent as Authorization Bearer (and as an httpOnly cookie on web).
 */
export async function ensureSession(): Promise<string> {
  const token = await getAuthToken();
  if (token) {
    try {
      return await getUserId();
    } catch {
      // Token without a user id: fall through and bootstrap a fresh device.
    }
  }
  const res = await axios.post(
    `${API_BASE_URL}/auth/bootstrap`,
    {},
    { timeout: 10000, withCredentials: true, headers: { 'Content-Type': 'application/json' } }
  );
  const userId = res.data?.user_id as string | undefined;
  const issued = res.data?.token as string | undefined;
  if (!userId || !issued) {
    throw new Error('Wellora could not create a device session.');
  }
  await setAuthSession(userId, issued);
  return userId;
}
