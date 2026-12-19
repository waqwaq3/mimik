import { RecordingCard } from '@mimik/ui';
import { ModeBadge } from './ModeBadge';
import { ModePicker } from './ModePicker';
import { useOverlayView } from './use-overlay-view';

export function ControlsCard() {
  const view = useOverlayView();
  return (
    <RecordingCard
      view={view}
      onCommand={(command) => window.mimikOverlay.command(command)}
      badge={view && <ModeBadge mode={view.mode} />}
      pausedExtra={view && <ModePicker hidden={false} mode={view.mode} />}
      onLayout={() => window.mimikOverlay.size(document.body.scrollWidth, document.body.scrollHeight)}
    />
  );
}
