import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ElementMeta } from '@/core/guides/types';

const created: Array<Record<string, unknown>> = [];

vi.mock('@/core/guides/service', () => ({
  createStep: vi.fn(async (step: Record<string, unknown>) => {
    created.push(step);
  }),
  addStepToGuide: vi.fn(async () => undefined),
  getStepsForGuide: vi.fn(async () => created),
}));

import { buildFallbackDescription } from '../step-description';
import { type StepWrite, writeStep } from '../write-step';

const meta = { role: 'button', ariaLabel: 'Save', rect: { x: 0, y: 0, width: 1, height: 1 } } as ElementMeta;

function step(overrides: Partial<StepWrite> = {}): StepWrite {
  return {
    stepId: `s${created.length}`,
    guideId: 'g',
    action: 'click',
    elementMeta: meta,
    place: { url: '' },
    ...overrides,
  };
}

beforeEach(() => {
  created.length = 0;
});

describe('writeStep', () => {
  it('writes the fallback description, numbers steps, and marks nothing pending', async () => {
    const first = await writeStep(step());
    await writeStep(step());

    expect(first).toMatchObject({ description: buildFallbackDescription('click', meta), pending: false });
    expect(created.map((row) => row.index)).toEqual([0, 1]);
    expect(created.every((row) => row.aiPending === false && row.descriptionSource === 'heuristic')).toBe(true);
  });
});
