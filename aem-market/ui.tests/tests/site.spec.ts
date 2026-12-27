import { expect, test } from '@playwright/test';
import { siteTests } from '../shared/site-tests';

siteTests(test, expect, {
  path: '/content/birdnest-market',
  enTitle: 'Birdnest Market',
  viTitle: 'Chợ Yến Sào',
});
