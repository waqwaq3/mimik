import { i18n } from '@mimik/core/env';
import { TARGET_COLORS } from '@mimik/core/screenshot/types';
import type { ReactNode } from 'react';
import { useBrandingSettings } from '../../branding/hooks/use-branding-settings';
import type { StepProps } from '../types';
import { ColorSwatches } from './ColorSwatches';
import { HighlightPicture } from './HighlightPicture';
import { OnboardingCard } from './OnboardingCard';
import { OnboardingRow } from './OnboardingRow';
import { StepNav } from './StepNav';

interface MakeItYoursStepProps extends StepProps {
  extraRows?: ReactNode;
  aside?: ReactNode;
  nextLabel?: string;
}

export function MakeItYoursStep({ onNext, onBack, extraRows, aside, nextLabel }: MakeItYoursStepProps) {
  const branding = useBrandingSettings();

  return (
    <>
      <OnboardingCard title={i18n.t('onboarding.makeTitle')} message={i18n.t('onboarding.makeMessage')}>
        <div className="flex w-full flex-col">
          <OnboardingRow
            picture={<HighlightPicture color={branding.targetColor} />}
            title={i18n.t('settings.targetColor')}
            hint={i18n.t('settings.targetColorHint')}
          >
            <ColorSwatches
              colors={TARGET_COLORS}
              value={branding.targetColor}
              label={i18n.t('settings.targetColor')}
              onChange={branding.setTargetColor}
            />
          </OnboardingRow>
          {extraRows}
        </div>
      </OnboardingCard>
      {aside}
      <StepNav onNext={onNext} onBack={onBack} nextLabel={nextLabel} />
    </>
  );
}
