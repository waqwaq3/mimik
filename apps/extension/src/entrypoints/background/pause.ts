import { CaptureState, type PauseReason } from '@/core/capture/machine';
import { getActiveTab } from '@/lib/browser-api/get-active-tab';
import { getActor } from './actor';
import {
  broadcastAttachCapture,
  broadcastDetachCaptureAndFlush,
  broadcastDismissBlur,
  injectContentScript,
  isInjectableTab,
} from './tab-manager';

let pauseInFlight: Promise<boolean> | null = null;

export async function whenPauseSettled(): Promise<void> {
  await pauseInFlight?.catch(() => false);
}

export function pauseCapture(reason: PauseReason): Promise<boolean> {
  if (pauseInFlight) return Promise.resolve(false);
  if (getActor().getSnapshot().value !== CaptureState.RECORDING) return Promise.resolve(false);
  const pausing = pauseRecording(reason);
  pauseInFlight = pausing;
  void pausing
    .catch(() => false)
    .finally(() => {
      if (pauseInFlight === pausing) pauseInFlight = null;
    });
  return pausing;
}

async function pauseRecording(reason: PauseReason): Promise<boolean> {
  const actor = getActor();
  if (actor.getSnapshot().value !== CaptureState.RECORDING) return false;

  await broadcastDetachCaptureAndFlush();
  if (actor.getSnapshot().value !== CaptureState.RECORDING) return false;
  actor.send({ type: 'PAUSE_CAPTURE', reason, narrationWasLive: false });
  return true;
}

export async function resumeCapture(): Promise<boolean> {
  await whenPauseSettled();
  const actor = getActor();
  if (actor.getSnapshot().value !== CaptureState.PAUSED) return false;

  actor.send({ type: 'RESUME_CAPTURE' });

  const guideId = actor.getSnapshot().context.currentGuideId;
  if (guideId) {
    const activeTab = await getActiveTab();
    if (activeTab?.id && isInjectableTab(activeTab)) await injectContentScript(activeTab.id);
    await broadcastAttachCapture(guideId);
  }
  return true;
}

export async function resumeFromPause(): Promise<boolean> {
  await whenPauseSettled();
  await broadcastDismissBlur();
  return resumeCapture();
}
