import { defineExtensionMessaging } from '@webext-core/messaging';
import type { CaptureStateUpdate } from '@/core/capture/capture-state-update';
import type {
  CaptureStepData,
  CaptureStepResponse,
  FinalizeInputStepData,
  FinalizeInputStepResponse,
  UpdateInputStepData,
  UpdateInputStepResponse,
} from '@/core/capture/sink';

interface StartRecordingData {
  url: string;
  insertTargetGuideId?: string;
  insertAtIndex?: number;
}

interface StartRecordingResponse {
  guideId: string;
}

interface StopRecordingData {
  openGuide?: boolean;
}

interface StopRecordingResponse {
  success: boolean;
  guideId?: string;
  inserted?: boolean;
}

interface DiscardRecordingResponse {
  discarded: boolean;
}

interface StartGuideMeData {
  guideId: string;
}

interface StartGuideMeResponse {
  started: boolean;
  error?: string;
}

interface GuideMeStepCompletedData {
  stepIndex: number;
}

interface GuideMeStepCompletedResponse {
  advanced: boolean;
  completed?: boolean;
}

interface GuideMe_CancelResponse {
  cancelled: boolean;
}

interface GuideMe_GoToData {
  stepIndex: number;
}

interface GuideMe_GoToResponse {
  moved: boolean;
}

interface EnterBlurModeResponse {
  entered: boolean;
}

interface ExitBlurModeResponse {
  exited: boolean;
}

interface PauseCaptureResponse {
  paused: boolean;
}

interface ResumeCaptureResponse {
  resumed: boolean;
}

interface MimikProtocol {
  getState(): CaptureStateUpdate;
  toggleCardInPage(tabId: number): void;
  removeStep(stepId: string): void;
  startRecording(data: StartRecordingData): StartRecordingResponse;
  stopRecording(data: StopRecordingData | undefined): StopRecordingResponse;
  discardRecording(): DiscardRecordingResponse;
  captureStep(data: CaptureStepData): CaptureStepResponse;
  updateInputStep(data: UpdateInputStepData): UpdateInputStepResponse;
  finalizeInputStep(data: FinalizeInputStepData): FinalizeInputStepResponse;
  markReplayUnconfirmed(stepId: string): void;
  startGuideMe(data: StartGuideMeData): StartGuideMeResponse;
  guideMeStepCompleted(data: GuideMeStepCompletedData): GuideMeStepCompletedResponse;
  guideMeCancel(): GuideMe_CancelResponse;
  guideMeGoTo(data: GuideMe_GoToData): GuideMe_GoToResponse;
  enterBlurMode(): EnterBlurModeResponse;
  exitBlurMode(): ExitBlurModeResponse;
  pauseCapture(): PauseCaptureResponse;
  resumeCapture(): ResumeCaptureResponse;
}

export type { CaptureStepData, CaptureStepResponse };

export const { sendMessage, onMessage } = defineExtensionMessaging<MimikProtocol>();
