import { expect, test } from '@playwright/test';
import { siteTests } from '../../../aem-market/ui.tests/shared/site-tests';

siteTests(test, expect, {
  path: '/content/birdnest-seller-portal',
  enTitle: 'Birdnest Market for sellers',
  viTitle: 'Kênh người bán Chợ Yến Sào',
});
