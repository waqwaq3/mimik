import { addStepToGuide, createStep, getStepsForGuide } from '@/core/guides/service';
import type { ElementMeta, Step } from '@/core/guides/types';
import type { StepAction } from './step-action';
import { buildFallbackDescription } from './step-description';

export interface StepWrite {
  stepId: string;
  guideId: string;
  action: StepAction;
  elementMeta: ElementMeta;
  screenshotId?: string;
  place: Pick<Step, 'url'> & Partial<Pick<Step, 'app' | 'window'>>;
  inputValue?: string;
}

export interface WrittenStep {
  stepId: string;
  description: string;
  pending: boolean;
}

let writes: Promise<unknown> = Promise.resolve();

function inOrder(write: () => Promise<void>): Promise<void> {
  const next = writes.then(write, write);
  writes = next.catch(() => undefined);
  return next;
}

export async function writeStep(step: StepWrite): Promise<WrittenStep> {
  const description = buildFallbackDescription(step.action, step.elementMeta, step.inputValue);
  const timestamp = Date.now();

  await inOrder(async () => {
    await createStep({
      id: step.stepId,
      guideId: step.guideId,
      index: (await getStepsForGuide(step.guideId)).length,
      description,
      action: step.action,
      ...step.place,
      timestamp,
      screenshotId: step.screenshotId,
      elementMeta: step.elementMeta,
      descriptionSource: 'heuristic',
      aiPending: false,
      ...(step.inputValue === undefined ? {} : { inputValue: step.inputValue }),
    });
    await addStepToGuide(step.guideId, step.stepId);
  });

  return { stepId: step.stepId, description, pending: false };
}
