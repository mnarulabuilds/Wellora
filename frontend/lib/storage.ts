import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChatMessage, OfflineAction, UnitSystem, UserProfile } from './types';

const KEYS = {
  userId: 'wellora_user_id',
  authToken: 'wellora_auth_token',
  userName: 'userName',
  userAge: 'userAge',
  userWeight: 'userWeight',
  userHeight: 'userHeight',
  userGender: 'userGender',
  activityLevel: 'activityLevel',
  dietaryPreferences: 'dietaryPreferences',
  healthGoals: 'healthGoals',
  targetCalories: 'targetCalories',
  targetSteps: 'targetSteps',
  targetWater: 'targetWater',
  targetWorkoutMinutes: 'targetWorkoutMinutes',
  onboardingComplete: 'onboardingComplete',
  chatHistory: 'chatHistory',
  unitSystem: 'unitSystem',
  offlineQueue: 'offlineQueue',
};

export function generateUUID(): string {
  const webCrypto = globalThis.crypto;
  if (webCrypto && typeof webCrypto.randomUUID === 'function') {
    return webCrypto.randomUUID();
  }
  if (webCrypto && typeof webCrypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    webCrypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  throw new Error('A Web Crypto API is required to create local identifiers');
}

export async function getAuthToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEYS.authToken);
  } catch {
    return null;
  }
}

export async function setAuthSession(userId: string, token: string): Promise<void> {
  await AsyncStorage.multiSet([
    [KEYS.userId, userId],
    [KEYS.authToken, token],
  ]);
}

export async function getUserId(): Promise<string> {
  const userId = await AsyncStorage.getItem(KEYS.userId);
  if (userId) return userId;
  throw new Error('No authenticated Wellora session. Call ensureSession() first.');
}

export async function loadProfile(): Promise<UserProfile> {
  const [
    userId,
    name,
    age,
    weight,
    height,
    gender,
    activityLevel,
    dietaryPreferences,
    healthGoals,
    targetCalories,
    targetSteps,
    targetWater,
    targetWorkoutMinutes,
  ] = await Promise.all([
    AsyncStorage.getItem(KEYS.userId),
    AsyncStorage.getItem(KEYS.userName),
    AsyncStorage.getItem(KEYS.userAge),
    AsyncStorage.getItem(KEYS.userWeight),
    AsyncStorage.getItem(KEYS.userHeight),
    AsyncStorage.getItem(KEYS.userGender),
    AsyncStorage.getItem(KEYS.activityLevel),
    AsyncStorage.getItem(KEYS.dietaryPreferences),
    AsyncStorage.getItem(KEYS.healthGoals),
    AsyncStorage.getItem(KEYS.targetCalories),
    AsyncStorage.getItem(KEYS.targetSteps),
    AsyncStorage.getItem(KEYS.targetWater),
    AsyncStorage.getItem(KEYS.targetWorkoutMinutes),
  ]);

  let parsedDiet: string[] = [];
  try {
    if (dietaryPreferences) parsedDiet = JSON.parse(dietaryPreferences);
  } catch {
    parsedDiet = [];
  }

  let parsedGoals: string[] = ['maintenance'];
  try {
    if (healthGoals) parsedGoals = JSON.parse(healthGoals);
  } catch {
    parsedGoals = ['maintenance'];
  }

  return {
    userId: userId || '',
    name: name || '',
    age: age || '',
    weight: weight || '',
    height: height || '',
    gender: gender || 'male',
    activityLevel: activityLevel || 'light',
    dietaryPreferences: parsedDiet,
    healthGoals: parsedGoals.length > 0 ? parsedGoals : ['maintenance'],
    targetCalories: targetCalories || '2000',
    targetSteps: targetSteps || '10000',
    targetWater: targetWater || '2.5',
    targetWorkoutMinutes: targetWorkoutMinutes || '30',
  };
}

export async function saveProfileLocal(profile: Partial<UserProfile>): Promise<void> {
  const ops: [string, string][] = [];
  if (profile.userId) ops.push([KEYS.userId, profile.userId]);
  if (profile.name !== undefined) ops.push([KEYS.userName, profile.name]);
  if (profile.age !== undefined) ops.push([KEYS.userAge, String(profile.age)]);
  if (profile.weight !== undefined) ops.push([KEYS.userWeight, String(profile.weight)]);
  if (profile.height !== undefined) ops.push([KEYS.userHeight, String(profile.height)]);
  if (profile.gender !== undefined) ops.push([KEYS.userGender, profile.gender]);
  if (profile.activityLevel !== undefined) ops.push([KEYS.activityLevel, profile.activityLevel]);
  if (profile.dietaryPreferences !== undefined) {
    ops.push([KEYS.dietaryPreferences, JSON.stringify(profile.dietaryPreferences)]);
  }
  if (profile.healthGoals !== undefined) {
    ops.push([KEYS.healthGoals, JSON.stringify(profile.healthGoals)]);
  }
  if (profile.targetCalories !== undefined) ops.push([KEYS.targetCalories, String(profile.targetCalories)]);
  if (profile.targetSteps !== undefined) ops.push([KEYS.targetSteps, String(profile.targetSteps)]);
  if (profile.targetWater !== undefined) ops.push([KEYS.targetWater, String(profile.targetWater)]);
  if (profile.targetWorkoutMinutes !== undefined) {
    ops.push([KEYS.targetWorkoutMinutes, String(profile.targetWorkoutMinutes)]);
  }
  await AsyncStorage.multiSet(ops);
}

export async function isProfileComplete(): Promise<boolean> {
  const profile = await loadProfile();
  return !!(profile.name && profile.age && profile.weight && profile.height);
}

export async function isOnboardingComplete(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(KEYS.onboardingComplete);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function setOnboardingComplete(): Promise<void> {
  await AsyncStorage.setItem(KEYS.onboardingComplete, 'true');
}

export async function getChatHistory(userId: string): Promise<ChatMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(`${KEYS.chatHistory}_${userId}`);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function saveChatHistory(userId: string, messages: ChatMessage[]): Promise<void> {
  try {
    await AsyncStorage.setItem(`${KEYS.chatHistory}_${userId}`, JSON.stringify(messages));
  } catch (err) {
    console.error('Failed to save chat history', err);
  }
}

export async function clearChatHistory(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(`${KEYS.chatHistory}_${userId}`);
  } catch (err) {
    console.error('Failed to clear chat history', err);
  }
}

export async function getUnitSystem(): Promise<UnitSystem> {
  try {
    const val = await AsyncStorage.getItem(KEYS.unitSystem);
    return val === 'imperial' ? 'imperial' : 'metric';
  } catch {
    return 'metric';
  }
}

export async function setUnitSystem(system: UnitSystem): Promise<void> {
  await AsyncStorage.setItem(KEYS.unitSystem, system);
}

// AsyncStorage has no atomic read-modify-write operation. Serialize mutations
// so a concurrent replay cannot discard a newly queued activity.
let pending = Promise.resolve();
function mutateQueue(operation: () => Promise<void>): Promise<void> {
  const result = pending.then(operation);
  pending = result.catch(() => undefined);
  return result;
}

async function readQueue(): Promise<OfflineAction[]> {
  const raw = await AsyncStorage.getItem(KEYS.offlineQueue);
  const queue: unknown = raw === null ? [] : JSON.parse(raw);
  if (!Array.isArray(queue)) throw new Error('Invalid offline queue');
  return queue;
}

export function queueOfflineAction(type: OfflineAction['type'], payload: Record<string, unknown>): Promise<void> {
  return mutateQueue(async () => {
    const queue = await readQueue();
    queue.push({ id: generateUUID(), type, payload, queuedAt: new Date().toISOString() });
    await AsyncStorage.setItem(KEYS.offlineQueue, JSON.stringify(queue));
  });
}

export async function getOfflineQueue(): Promise<OfflineAction[]> {
  await pending;
  return readQueue();
}

export function removeOfflineAction(actionId: string): Promise<void> {
  return mutateQueue(async () => {
    const queue = await readQueue();
    const filtered = queue.filter((a) => a.id !== actionId);
    await AsyncStorage.setItem(KEYS.offlineQueue, JSON.stringify(filtered));
  });
}

export function clearOfflineQueue(): Promise<void> {
  return mutateQueue(() => AsyncStorage.removeItem(KEYS.offlineQueue));
}

export function clearLocalData(): Promise<void> {
  return mutateQueue(() => AsyncStorage.clear());
}

// Unit helpers live in ./format; re-exported here for backwards compatibility.
export { cmToInches, inchesToCm, kgToLbs, lbsToKg } from './format';

export { KEYS };
