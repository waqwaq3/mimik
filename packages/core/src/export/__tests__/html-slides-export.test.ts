// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportGuideAsHTMLSlides } from '@/core/export/html-slides-export';
import { DEFAULT_EXPORT_OPTIONS } from '@/core/export/options';
import type { Guide, Screenshot, Step } from '@/core/guides/types';

const rendered = vi.hoisted(() => vi.fn());

vi.mock('@/core/screenshot/render', () => ({ renderScreenshot: rendered }));

const guide: Guide = {
  id: 'guide-1',
  title: 'テスト手順書',
  createdAt: new Date('2025-06-01T00:00:00Z').getTime(),
  updatedAt: new Date('2025-06-01T00:00:00Z').getTime(),
  stepIds: [],
  starred: false,
  deletedAt: null,
};

function makeStep(index: number): Step {
  return {
    id: `step-${index}`,
    guideId: 'guide-1',
    index,
    description: `ボタンをクリック ${index}`,
    action: 'click',
    url: 'https://example.com/page',
    timestamp: guide.createdAt,
  };
}

describe('exportGuideAsHTMLSlides', () => {
  beforeEach(() => {
    rendered.mockReset();
    rendered.mockImplementation(async () => new Blob(['rendered'], { type: 'image/webp' }));
  });

  it('builds a cover plus one slide per step, with navigation and no external references', async () => {
    const steps = [makeStep(0), makeStep(1)];
    const screenshots = new Map<string, Screenshot>(
      steps.map((s) => [
        s.id,
        {
          id: `shot-${s.id}`,
          stepId: s.id,
          blob: new Blob(['raw'], { type: 'image/png' }),
          mimeType: 'image/png',
          width: 1280,
          height: 800,
        },
      ]),
    );

    const html = await exportGuideAsHTMLSlides(guide, steps, screenshots, DEFAULT_EXPORT_OPTIONS);

    expect(html.match(/class="slide/g)).toHaveLength(3);
    expect(html).toContain('テスト手順書');
    expect(html).toContain('ボタンをクリック 0');
    expect(html).toContain('data:image/webp;base64,');
    expect(html).toContain('id="next"');
    expect(html).toContain('id="prev"');
    expect(html).toContain('data-goto="2"');
    expect(html).toContain('Yu Gothic');
    expect(html).toContain('id="progressBar"');
    expect(html).toContain('id="progressFill"');
    expect(html).toContain('role="progressbar"');
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toContain('<link');
  });

  it('marks input steps with a keyboard icon', async () => {
    const step = { ...makeStep(0), action: 'input', description: '名前を入力' };
    const html = await exportGuideAsHTMLSlides(guide, [step], new Map(), DEFAULT_EXPORT_OPTIONS);
    expect(html).toContain('aria-label="キー入力"');
  });
});
