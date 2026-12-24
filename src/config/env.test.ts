import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

describe('parseEnv', () => {
  it('starts in demo mode without any configuration', () => {
    expect(parseEnv({})).toMatchObject({ dataProvider: 'demo', authProvider: 'demo', authMode: 'cookie' });
  });

  it('treats empty strings as not set', () => {
    expect(parseEnv({ VITE_DATA_PROVIDER: '', VITE_API_URL: '' })).toEqual(parseEnv({}));
  });

  it('uses real authentication with the REST provider', () => {
    expect(parseEnv({ VITE_DATA_PROVIDER: 'rest' }).authProvider).toBe('rest');
  });

  it('refuses to combine demo sign-in with a real API', () => {
    expect(() => parseEnv({ VITE_DATA_PROVIDER: 'rest', VITE_AUTH_PROVIDER: 'demo' })).toThrow(
      /cannot be combined/,
    );
  });

  it('expects the backend at the origin of the API unless told otherwise', () => {
    const VITE_API_URL = 'https://api.example.com/api/v1';
    expect(parseEnv({ VITE_API_URL }).backendUrl).toBe('https://api.example.com');
    expect(parseEnv({ VITE_API_URL, VITE_BACKEND_URL: 'https://cdn.example.com/' }).backendUrl).toBe(
      'https://cdn.example.com',
    );
  });

  it('removes trailing slashes and rejects URLs that are not http(s)', () => {
    expect(parseEnv({ VITE_API_URL: 'https://api.example.com/v1/' }).apiUrl).toBe('https://api.example.com/v1');
    expect(() => parseEnv({ VITE_API_URL: 'javascript:alert(1)' })).toThrow(/VITE_API_URL/);
  });
});
