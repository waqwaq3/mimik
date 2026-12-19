import { i18n } from '@mimik/core/env';
import type { APP_LANGUAGES } from '@mimik/core/i18n/app-languages';

export function LanguageLabel({ language }: { language: (typeof APP_LANGUAGES)[number] }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {language.label}
      {'beta' in language && (
        <span className="rounded-full bg-secondary px-1.5 py-px text-[9px] font-semibold uppercase leading-tight text-muted-foreground">
          {i18n.t('settings.languageBeta')}
        </span>
      )}
    </span>
  );
}
