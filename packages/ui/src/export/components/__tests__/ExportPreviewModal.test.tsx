// @vitest-environment jsdom

import { DEFAULT_EXPORT_OPTIONS } from '@mimik/core/export/options';
import type { Guide, Screenshot, Step } from '@mimik/core/guides/types';
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const exportGuideAsVideo = vi.hoisted(() => vi.fn());
const exportGuideAsHTML = vi.hoisted(() => vi.fn());
const canExportVideo = vi.hoisted(() => vi.fn());
const stored = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
const downloadBlob = vi.hoisted(() => vi.fn());

vi.mock('@mimik/core/export/download', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@mimik/core/export/download')>()),
  downloadBlob,
}));

vi.mock('@mimik/core/env', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@mimik/core/env')>()),
  localStorage: { get: async () => stored.value, set: async () => {} },
}));

vi.mock('@mimik/core/export/video-export', () => ({ exportGuideAsVideo }));
vi.mock('../VideoStepPlayer', () => ({
  VideoStepPlayer: () => <div data-testid="video-player" />,
}));
vi.mock('@mimik/core/export/html-export', () => ({ exportGuideAsHTML }));
vi.mock('@mimik/core/export/video-support', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@mimik/core/export/video-support')>()),
  canExportVideo,
}));
vi.mock('@mimik/core/export/options', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@mimik/core/export/options')>()),
  loadExportOptions: async () => DEFAULT_EXPORT_OPTIONS,
  saveExportOptions: async () => {},
}));

import { ExportPreviewModal } from '../ExportPreviewModal';

configure({ asyncUtilTimeout: 5000 });

const guide: Guide = {
  id: 'guide-1',
  title: 'Test Guide',
  createdAt: 0,
  updatedAt: 0,
  stepIds: [],
  starred: false,
  deletedAt: null,
};

function makeGuideOf(stepCount: number) {
  const steps = Array.from(
    { length: stepCount },
    (_, i): Step => ({
      id: `step-${i}`,
      guideId: 'guide-1',
      index: i,
      description: `Step ${i}`,
      action: 'click',
      url: 'https://example.com',
      timestamp: 0,
    }),
  );
  const screenshots = new Map<string, Screenshot>(
    steps.map((s) => [
      s.id,
      {
        id: `shot-${s.id}`,
        stepId: s.id,
        blob: new Blob(['x']),
        mimeType: 'image/png',
        width: 1280,
        height: 800,
      },
    ]),
  );
  return { steps, screenshots };
}

function renderModal(stepCount: number) {
  const { steps, screenshots } = makeGuideOf(stepCount);
  render(<ExportPreviewModal open onOpenChange={() => {}} guide={guide} steps={steps} screenshots={screenshots} />);
  return steps;
}

const stepIdsPassedToVideo = () => (exportGuideAsVideo.mock.calls[0]![1] as Step[]).map((s) => s.id);

describe('ExportPreviewModal video preview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canExportVideo.mockResolvedValue(true);
    exportGuideAsHTML.mockResolvedValue('<html lang="en"><head></head><body></body></html>');
    exportGuideAsVideo.mockResolvedValue({ blob: new Blob(['video']), extension: 'mp4', chapters: [] });
    URL.createObjectURL = vi.fn(() => 'blob:video');
    URL.revokeObjectURL = vi.fn();
  });

  it('encodes every step, not a truncated sample', async () => {
    const steps = renderModal(8);

    fireEvent.click(await screen.findByRole('button', { name: 'exportPreview.modeVideo' }));

    await waitFor(() => expect(exportGuideAsVideo).toHaveBeenCalled());
    expect(stepIdsPassedToVideo()).toEqual(steps.map((s) => s.id));
  });

  it('waits for an explicit request before encoding a long guide', async () => {
    renderModal(30);

    fireEvent.click(await screen.findByRole('button', { name: 'exportPreview.modeVideo' }));

    expect(await screen.findByRole('button', { name: 'exportPreview.videoGenerate' })).toBeTruthy();
    await new Promise((r) => setTimeout(r, 400));
    expect(exportGuideAsVideo).not.toHaveBeenCalled();
  });

  it('encodes all steps of a long guide once requested', async () => {
    const steps = renderModal(30);

    fireEvent.click(await screen.findByRole('button', { name: 'exportPreview.modeVideo' }));
    fireEvent.click(await screen.findByRole('button', { name: 'exportPreview.videoGenerate' }));

    await waitFor(() => expect(exportGuideAsVideo).toHaveBeenCalled());
    expect(stepIdsPassedToVideo()).toHaveLength(30);
    expect(stepIdsPassedToVideo()).toEqual(steps.map((s) => s.id));
  });
});

describe('ExportPreviewModal document preview', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canExportVideo.mockResolvedValue(false);
    exportGuideAsHTML.mockResolvedValue('<html lang="en"><head></head><body></body></html>');
  });

  it('renders every step into the document preview', async () => {
    const steps = renderModal(40);

    await waitFor(() => expect(exportGuideAsHTML).toHaveBeenCalled());
    const passed = exportGuideAsHTML.mock.calls[0]![1] as Step[];
    expect(passed.map((s) => s.id)).toEqual(steps.map((s) => s.id));
  });
});

describe('ExportPreviewModal video progress', () => {
  const hooks = () =>
    exportGuideAsVideo.mock.calls.at(-1)?.[4] as {
      onProgress: (a: number, b: number) => void;
    };
  const percent = () => `${screen.getByRole('progressbar').getAttribute('aria-valuenow')}%`;

  beforeEach(() => {
    vi.clearAllMocks();
    stored.value = {};
    canExportVideo.mockResolvedValue(true);
    exportGuideAsHTML.mockResolvedValue('<html lang="en"><head></head><body></body></html>');
    URL.createObjectURL = vi.fn(() => 'blob:video');
    URL.revokeObjectURL = vi.fn();
    exportGuideAsVideo.mockImplementation(() => new Promise(() => {}));
  });

  it('offers no voice-over controls', async () => {
    renderModal(3);
    await waitFor(() => expect(exportGuideAsHTML).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /exportPreview\.audio/ })).toBeNull();
  });

  it('moves the bar with encoding progress and reaches the end', async () => {
    renderModal(3);
    fireEvent.click(await screen.findByRole('button', { name: 'exportPreview.modeVideo' }));
    await waitFor(() => expect(exportGuideAsVideo).toHaveBeenCalled());
    expect(screen.getByText('exportPreview.encodingVideo')).not.toBeNull();

    act(() => hooks().onProgress(150, 300));
    expect(percent()).toBe('50%');

    act(() => hooks().onProgress(300, 300));
    expect(percent()).toBe('100%');
  });

  it('saves nothing when the download is cancelled', async () => {
    renderModal(3);
    await screen.findByRole('button', { name: 'exportPreview.download[exportMenu.video]' });
    let finish!: (value: unknown) => void;
    exportGuideAsVideo.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));

    fireEvent.click(screen.getByRole('button', { name: 'exportPreview.download[exportMenu.video]' }));
    const cancel = await screen.findByRole('button', { name: /exportMenu\.cancelProgress/ });
    fireEvent.click(cancel);
    await act(async () => finish({ blob: new Blob(['video']), extension: 'mp4', chapters: [] }));

    expect(downloadBlob).not.toHaveBeenCalled();
  });
});
