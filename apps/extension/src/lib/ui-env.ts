import { configureUi } from '@mimik/ui/env';
import { createTab } from '@/lib/browser-api/create-tab';

configureUi({
  tabs: {
    create: (url) => createTab({ url }) as never,
  },
});
