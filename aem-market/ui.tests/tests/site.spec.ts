import { expect } from '@playwright/test';
import { siteTests } from '../shared/site-tests';
// The home page calls the backend, so the shared tests get the fixed answers too.
import { test } from './backend';

siteTests(test, expect, {
  path: '/content/birdnest-market',
  enTitle: 'Birdnest Market',
  viTitle: 'Chợ Yến Sào',
});
