import { describe, expect, it } from 'vitest';
import { isSafeLink, resolveImageUrl, safeInternalPath } from './safe-url';

describe('safeInternalPath', () => {
  it.each(['/users', '/users?page=2&q=a%20b', '/users/edit/1#top'])('keeps %s', (path) => {
    expect(safeInternalPath(path)).toBe(path);
  });

  it.each([
    null,
    '',
    'users',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/.//evil.example',
    '/x/..//evil.example',
    'javascript:alert(1)',
  ])('rejects %j', (path) => {
    expect(safeInternalPath(path)).toBeNull();
  });
});

describe('isSafeLink', () => {
  it.each(['https://example.com', 'http://example.com', 'mailto:a@example.com', 'tel:+62', '/users'])(
    'accepts %s',
    (url) => expect(isSafeLink(url)).toBe(true),
  );

  it.each(['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x'])(
    'rejects %j',
    (url) => expect(isSafeLink(url)).toBe(false),
  );
});

describe('resolveImageUrl', () => {
  it('serves relative paths from the backend', () => {
    expect(resolveImageUrl('/storage/logo.png')).toBe('http://localhost:8000/storage/logo.png');
  });

  it('keeps web URLs and raster data URLs', () => {
    expect(resolveImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(resolveImageUrl('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
  });

  it.each([null, undefined, '', 'javascript:alert(1)', 'data:image/svg+xml;base64,AAAA', 'data:text/html,x'])(
    'returns an empty string for %j',
    (value) => expect(resolveImageUrl(value)).toBe(''),
  );
});
