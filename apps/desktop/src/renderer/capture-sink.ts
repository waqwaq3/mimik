import { writeStep } from '@mimik/core/capture/write-step';
import { localStorage } from '@mimik/core/env';
import { createGuide, saveScreenshot } from '@mimik/core/guides/service';
import { screenshotForElement } from '@mimik/core/screenshot/record';
import type { DesktopCaptureStepData } from '../main/ipc';

export class DesktopCaptureSink {
  async createGuide({
    guideId,
    staging = false,
  }: {
    guideId?: string | null;
    staging?: boolean;
  } = {}): Promise<string> {
    const guide = await createGuide(guideId ?? crypto.randomUUID(), staging);
    return guide.id;
  }

  async captureStep(data: DesktopCaptureStepData): Promise<{ stepId: string; title: string; pending: boolean }> {
    const stepId = crypto.randomUUID();
    const meta = data.elementMeta;

    let screenshotId: string | undefined;
    if (data.image) {
      const { targetColor } = await localStorage.get(['targetColor']);
      const screenshot = screenshotForElement(
        {
          id: data.image.screenshotId,
          src: data.image.src,
          stepId,
          mimeType: 'image/png',
          width: data.image.width,
          height: data.image.height,
          targetColor,
          zoom: 'click',
          zoomLevel: data.zoomLevel,
          action: data.action,
        },
        meta,
      );
      await saveScreenshot(screenshot);
      screenshotId = screenshot.id;
    }

    const written = await writeStep({
      stepId,
      guideId: data.guideId,
      action: data.action,
      elementMeta: meta,
      screenshotId,
      place: { url: '', app: meta.app, window: meta.window },
      inputValue: data.inputValue,
    });

    return { stepId, title: written.description, pending: written.pending };
  }
}
