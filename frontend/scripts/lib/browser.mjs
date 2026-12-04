// Playwright のブラウザを起動する。同梱の Chromium が無ければ、入っている Chrome / Edge を使う。
import { chromium } from 'playwright';

export async function launchBrowser() {
  const attempts = [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  let lastError;
  for (const options of attempts) {
    try {
      return await chromium.launch({ headless: true, ...options });
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(
    `ブラウザを起動できませんでした。\`npx playwright install chromium\` を実行してください。\n${lastError?.message ?? ''}`,
  );
}
