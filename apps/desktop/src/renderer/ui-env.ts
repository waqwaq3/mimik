import { configureUi } from '@mimik/ui/env';

configureUi({
  tabs: {
    create: async (url) => {
      window.open(url, '_blank');
      return null;
    },
  },
  appIconUrl: (id) => (/^([/\\]|[A-Za-z]:)/.test(id) ? `mimik-app-icon://icon/?path=${encodeURIComponent(id)}` : null),
});
