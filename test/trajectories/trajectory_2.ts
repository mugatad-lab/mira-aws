import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
  await page.click("//h4[normalize-space(.)='Login throws IP Banned Error']");
  const buttons = await page.locator('button:has-text("To Do")').all();
  await buttons[0].click();
  await page.getByRole('menuitem', { name: 'IN PROGRESS' }).click();
}
