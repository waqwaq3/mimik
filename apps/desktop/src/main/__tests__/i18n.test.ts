import { describe, expect, it, vi } from 'vitest';

vi.mock('@mimik/locales/ja.yml', () => ({
  default: { desktop: { trayQuit: 'Mimikを終了', version: 'Mimik $1' } },
}));

import { mainI18n } from '../i18n';

describe('mainI18n', () => {
  it('translates from the Japanese messages with substitutions', () => {
    expect(mainI18n.t('desktop.trayQuit')).toBe('Mimikを終了');
    expect(mainI18n.t('desktop.version', ['1.2.0'])).toBe('Mimik 1.2.0');
    expect(mainI18n.t('desktop.missing')).toBe('desktop.missing');
  });
});
