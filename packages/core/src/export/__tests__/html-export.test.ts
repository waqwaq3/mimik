// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportGuideAsHTML } from '@/core/export/html-export';
import { DEFAULT_EXPORT_OPTIONS } from '@/core/export/options';
import type { Guide, Screenshot, Step } from '@/core/guides/types';

const rendered = vi.hoisted(() => vi.fn());

vi.mock('@/core/screenshot/render', () => ({ renderScreenshot: rendered }));

const guide: Guide = {
  id: 'guide-1',
  title: 'Test Guide',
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
    description: `Click the button ${index}`,
    action: 'click',
    url: 'https://example.com/page',
    timestamp: guide.createdAt,
  };
}

function makeScreenshot(stepId: string, edits?: Screenshot['edits']): Screenshot {
  return {
    id: `shot-${stepId}`,
    stepId,
    blob: new Blob(['raw'], { type: 'image/png' }),
    mimeType: 'image/png',
    width: 1280,
    height: 800,
    edits,
  };
}

function render(steps: Step[], screenshots: Map<string, Screenshot>) {
  return exportGuideAsHTML(guide, steps, screenshots, DEFAULT_EXPORT_OPTIONS);
}

describe('exportGuideAsHTML screenshot embedding', () => {
  beforeEach(() => {
    rendered.mockReset();
    rendered.mockImplementation(async () => new Blob(['rendered'], { type: 'image/webp' }));
  });

  it('renders every step, with no cap', async () => {
    const steps = Array.from({ length: 50 }, (_, i) => makeStep(i));
    const screenshots = new Map(steps.map((s) => [s.id, makeScreenshot(s.id)]));

    const html = await render(steps, screenshots);

    expect(rendered).toHaveBeenCalledTimes(50);
    expect(html.match(/data-step="/g)).toHaveLength(50);
    expect(html).toContain('data-step="50"');
  });

  it('reuses the rendered image when the same screenshot is exported again', async () => {
    const steps = [makeStep(0)];
    const screenshots = new Map([[steps[0]!.id, makeScreenshot(steps[0]!.id)]]);

    await render(steps, screenshots);
    await render(steps, screenshots);

    expect(rendered).toHaveBeenCalledTimes(1);
  });

  it('re-renders when the screenshot edits change', async () => {
    const steps = [makeStep(0)];
    const shot = makeScreenshot(steps[0]!.id, { annotations: [] } as unknown as Screenshot['edits']);
    const screenshots = new Map([[steps[0]!.id, shot]]);

    await render(steps, screenshots);
    shot.edits = { annotations: [{ id: 'a' }] } as unknown as Screenshot['edits'];
    await render(steps, screenshots);

    expect(rendered).toHaveBeenCalledTimes(2);
  });

  it('does not cache a failed render', async () => {
    const steps = [makeStep(0)];
    const screenshots = new Map([[steps[0]!.id, makeScreenshot(steps[0]!.id)]]);

    rendered.mockRejectedValueOnce(new Error('decode failed'));
    await expect(render(steps, screenshots)).rejects.toThrow('decode failed');

    await render(steps, screenshots);
    expect(rendered).toHaveBeenCalledTimes(2);
  });
});

describe('exportGuideAsHTML full-width screenshots', () => {
  it('spans the screenshot across the full content width by default', async () => {
    const step = makeStep(0);
    const html = await render([step], new Map([[step.id, makeScreenshot(step.id)]]));
    expect(html).toContain('width:100%');
    expect(html).not.toContain('22mm');
  });
});

describe('exportGuideAsHTML font', () => {
  it('uses a Japanese system font stack and asks no one else for a font', async () => {
    const html = await render([makeStep(0)], new Map());
    expect(html).toContain("'Yu Gothic'");
    expect(html).toContain('<html lang="ja">');
    expect(html).not.toContain('@font-face');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('fonts.gstatic.com');
  });
});

describe('exportGuideAsHTML mixed browser and desktop steps', () => {
  beforeEach(() => {
    rendered.mockReset();
    rendered.mockImplementation(async () => new Blob(['rendered'], { type: 'image/webp' }));
  });

  it('links a browser step and renders a desktop step as plain text', async () => {
    const browserStep = makeStep(0);
    const desktopStep: Step = {
      ...makeStep(1),
      url: '',
      app: { name: 'Excel', id: 'com.microsoft.Excel' },
      window: { title: 'Budget.xlsx' },
    };
    const shots = new Map([
      [browserStep.id, makeScreenshot(browserStep.id)],
      [desktopStep.id, makeScreenshot(desktopStep.id)],
    ]);

    const html = await render([browserStep, desktopStep], shots);

    expect(html).toContain('<a href="https://example.com/page"');
    expect(html).toContain('example.com/page');
    expect(html).toContain('Excel — Budget.xlsx');
    expect(html).not.toContain('<a href="">');
    expect(html.match(/Excel — Budget\.xlsx<\/a>/)).toBeNull();
  });
});

describe('exportGuideAsHTML table of contents', () => {
  it('lists headings and steps with anchor links', async () => {
    const heading = { ...makeStep(0), blockType: 'heading', description: 'Section A' } as Step;
    const step = makeStep(1);
    const html = await render([heading, step], new Map());
    expect(html).toContain('data-toc="true"');
    expect(html).toContain('href="#heading-1"');
    expect(html).toContain('id="heading-1"');
    expect(html).toContain('href="#step-1"');
    expect(html).toContain('id="step-1"');
  });
});
