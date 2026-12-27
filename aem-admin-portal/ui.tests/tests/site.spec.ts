import { expect, test } from '@playwright/test';
import { siteTests } from '../../../aem-market/ui.tests/shared/site-tests';

siteTests(test, expect, {
  path: '/content/birdnest-admin-portal',
  enTitle: 'Birdnest Market admin',
  viTitle: 'Trang quản trị Chợ Yến Sào',
});
