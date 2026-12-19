import type { browser } from '#imports';
import type { CaptureStateUpdate } from '@/core/capture/capture-state-update';
import type { CardPrint, CardProgress, CardStep } from '@/core/capture/card-view';

export interface PanelStateUpdate extends CaptureStateUpdate {
  type: 'STATE_UPDATE';
}

export interface PanelCardUpdate {
  type: 'CARD_UPDATE';
  step: CardStep | null;
  busy: boolean;
  progress: CardProgress;
  print: CardPrint;
}

export type PortMessage = PanelStateUpdate | PanelCardUpdate;

export type Port = ReturnType<typeof browser.runtime.connect>;
