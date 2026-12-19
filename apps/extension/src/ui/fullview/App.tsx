import type { CaptureInsert } from '@mimik/core/capture/capture-insert';
import { AppFrame, GuidePage, LibraryContent, SearchModal, TooltipProvider, useRoute } from '@mimik/ui';
import { useState } from 'react';
import { browser } from '#imports';
import { startRecordingInTab } from '@/capture/start-recording-in-tab';
import { openSidebar } from '@/lib/browser-api/open-sidebar';
import { sendMessage } from '@/lib/messaging';
import { CaptureTabDialog } from '@/ui/shared/CaptureTabDialog';
import { useCardOnIcon } from '@/ui/shared/hooks/use-card-on-icon';
import { useLetterNotice } from '@/ui/shared/hooks/use-letter-notice';
import { useRecordingCard } from '@/ui/shared/hooks/use-recording-card';
import { LetterDialog } from '@/ui/shared/LetterDialog';

export function FullViewApp() {
  const card = useRecordingCard();
  useCardOnIcon();
  const route = useRoute();
  const [pendingCapture, setPendingCapture] = useState<{ insert?: CaptureInsert } | null>(null);
  const letterNotice = useLetterNotice();

  return (
    <TooltipProvider>
      <AppFrame
        route={route}
        onStartCapture={() => setPendingCapture({})}
        onSettings={() => browser.runtime.openOptionsPage()}
        settingsExternal
      >
        <SearchModal />
        <LetterDialog {...letterNotice} />

        {route.page === 'library' && (
          <main className="flex-1 flex flex-col p-8">
            <LibraryContent category={route.category} />
          </main>
        )}

        {route.page === 'guide' && (
          <GuidePage
            guideId={route.guideId}
            initialStepId={route.stepId}
            initialTool={route.tool}
            copied={route.copied}
            onCaptureMore={(insert) => setPendingCapture({ insert })}
            onGuideMe={(guideId) => {
              openSidebar();
              void sendMessage('startGuideMe', { guideId });
            }}
          />
        )}

        <CaptureTabDialog
          open={pendingCapture !== null}
          inserting={pendingCapture?.insert !== undefined}
          onCancel={() => setPendingCapture(null)}
          onStart={(tabId) => {
            const target = pendingCapture;
            setPendingCapture(null);
            if (!target) return;
            if (!card) openSidebar();
            void startRecordingInTab(tabId, target.insert);
          }}
        />
      </AppFrame>
    </TooltipProvider>
  );
}
