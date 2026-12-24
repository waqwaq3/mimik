import { i18n, localStorage } from '@mimik/core/env';
import { Fragment, type ReactNode, useEffect, useState } from 'react';
import { MascotIcon } from '../../common/components/MascotIcon';
import type { StepProps } from '../types';
import { MakeItYoursStep } from './MakeItYoursStep';
import { WelcomeStep } from './WelcomeStep';

interface OnboardingFlowProps {
  extraRows?: ReactNode;
  extraStep?: (nav: StepProps) => ReactNode;
  aside?: ReactNode;
  onFinish: () => void;
}

export function OnboardingFlow({ extraRows, extraStep, aside, onFinish }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const last = extraStep ? 2 : 1;
  const next = () => setStep((s) => Math.min(s + 1, last));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  useEffect(() => {
    if (step === last) void localStorage.set({ onboardingCompleted: true });
  }, [step, last]);

  const steps = [
    <WelcomeStep key="welcome" onNext={next} />,
    ...(extraStep ? [<Fragment key="extra">{extraStep({ onNext: next, onBack: back })}</Fragment>] : []),
    <Fragment key="make">
      <MakeItYoursStep
        onNext={onFinish}
        onBack={back}
        extraRows={extraRows}
        aside={aside}
        nextLabel={i18n.t('onboarding.openApp')}
      />
    </Fragment>,
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex items-center gap-2 px-6 pt-5 text-[17px] font-bold">
        <MascotIcon size={32} />
        手順書作成支援アプリ
      </header>
      <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center gap-3.5 px-4 py-6">
        {steps[step]}
      </main>
    </div>
  );
}
