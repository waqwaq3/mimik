import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getGuideDomainMock, updateGuideTitleMock } = vi.hoisted(() => ({
  getGuideDomainMock: vi.fn(),
  updateGuideTitleMock: vi.fn(),
}));

vi.mock('@/core/guides/service', () => ({
  getGuideDomain: getGuideDomainMock,
  updateGuideTitle: updateGuideTitleMock,
}));

import { generateGuideMetaOnStop } from '../guide-meta';

describe('background guide-meta', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updateGuideTitleMock.mockResolvedValue(undefined);
  });

  it('applies the domain fallback title', async () => {
    getGuideDomainMock.mockResolvedValue('example.com');
    await generateGuideMetaOnStop('guide-1');
    expect(updateGuideTitleMock).toHaveBeenCalledWith('guide-1', 'guide.onDomain[example.com]');
  });

  it('falls back to the new-guide title without a domain', async () => {
    getGuideDomainMock.mockResolvedValue(null);
    await generateGuideMetaOnStop('guide-1');
    expect(updateGuideTitleMock).toHaveBeenCalledWith('guide-1', 'guide.newGuide');
  });
});
