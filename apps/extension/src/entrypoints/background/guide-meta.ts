import { i18n } from '#imports';
import { getGuideDomain, updateGuideTitle } from '@/core/guides/service';

async function domainTitle(guideId: string): Promise<string> {
  const domain = await getGuideDomain(guideId);
  return domain ? i18n.t('guide.onDomain', [domain]) : i18n.t('guide.newGuide');
}

export async function generateGuideMetaOnStop(guideId: string): Promise<void> {
  await updateGuideTitle(guideId, await domainTitle(guideId));
}
