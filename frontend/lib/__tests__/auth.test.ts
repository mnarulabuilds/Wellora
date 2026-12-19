import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

import { ensureSession } from '../auth';
import { getAuthToken, getUserId } from '../storage';

jest.mock('axios');

const mockedAxios = axios as jest.Mocked<typeof axios>;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('ensureSession', () => {
  it('bootstraps a device token and reuses it', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: { user_id: 'user-1', token: 'secret-token', token_type: 'bearer' },
    });

    expect(await ensureSession()).toBe('user-1');
    expect(await getUserId()).toBe('user-1');
    expect(await getAuthToken()).toBe('secret-token');
    expect(await ensureSession()).toBe('user-1');
    expect(mockedAxios.post).toHaveBeenCalledTimes(1);
  });
});
