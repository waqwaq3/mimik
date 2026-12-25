import { beforeEach, describe, expect, it } from 'vitest';
import { browser } from '#imports';
import { LETTER_NOTICE_KEY } from '../letter-notice/constants';
import { dismissLetterNotice } from '../letter-notice/dismiss-letter-notice';
import { isLetterUnread } from '../letter-notice/is-letter-unread';
import { recordInstall } from '../letter-notice/record-install';

describe('letter notice', () => {
  beforeEach(async () => {
    await browser.storage.local.remove(LETTER_NOTICE_KEY);
  });

  it('stays shut on a fresh install, which reads the letter in onboarding', async () => {
    await recordInstall('install');
    expect(await isLetterUnread()).toBe(false);
  });

  it('does not come back once dismissed', async () => {
    await dismissLetterNotice();
    expect(await isLetterUnread()).toBe(false);
  });
});
