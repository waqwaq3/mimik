import { i18n } from '@mimik/core/env';
import { getMostCommonApp } from '@mimik/core/guides/most-common-app';
import {
  allScreenshotIds,
  createSnapshot,
  deleteStep,
  getStepsForGuide,
  mergeGuideInto,
  permanentlyDeleteGuide,
  softDeleteGuide,
  updateGuideTitle,
} from '@mimik/core/guides/service';
import { DesktopCaptureSink } from './capture-sink';

const sink = new DesktopCaptureSink();

allScreenshotIds().then((ids) => window.mimik.screenshots.sweep(ids));

window.mimik.onRequest('mimik:capture:createGuide', (payload) => sink.createGuide(payload));
window.mimik.onRequest('mimik:capture:captureStep', (payload) => sink.captureStep(payload));

window.mimik.onRequest('mimik:capture:deleteStep', async (payload) => {
  const { guideId, stepId } = payload;
  await deleteStep(guideId, stepId);
  return true;
});

async function appTitle(guideId: string): Promise<string> {
  const app = getMostCommonApp(await getStepsForGuide(guideId))?.name;
  return app ? i18n.t('desktop.guideInApp', [app]) : i18n.t('guide.newGuide');
}

window.mimik.onRequest('mimik:capture:finishGuide', async (payload) => {
  await updateGuideTitle(payload, await appTitle(payload));
  return true;
});

window.mimik.onRequest('mimik:capture:discardRecording', async (payload) => {
  const { guideId, staging } = payload;
  if (staging) await permanentlyDeleteGuide(guideId);
  else await softDeleteGuide(guideId);
  return true;
});

window.mimik.onRequest('mimik:capture:mergeGuideInto', async (payload) => {
  const { guideId, insertTargetGuideId, insertAtIndex } = payload;
  await createSnapshot(insertTargetGuideId);
  await mergeGuideInto(guideId, insertTargetGuideId, insertAtIndex);
  return true;
});

window.mimik.onRequest('mimik:check:cleanup', async (payload) => {
  for (const id of payload) await permanentlyDeleteGuide(id);
  return true;
});
