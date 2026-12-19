import { describe, expect, it } from 'vitest';
import { localeKeys, localeMessage } from './read-locale';

describe('Japanese locale', () => {
  it('has messages with well-formed placeholders', () => {
    const keys = localeKeys('ja');
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) {
      const message = localeMessage('ja', key);
      expect(message.length).toBeGreaterThan(0);
      for (const placeholder of message.match(/\$\d/g) ?? []) {
        expect(Number(placeholder.slice(1))).toBeGreaterThan(0);
      }
    }
  });

  it('declares itself as Japanese', () => {
    expect(localeMessage('ja', 'meta.locale')).toBe('ja');
  });
});
