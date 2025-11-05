import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click("//h4[normalize-space(.)='Clone – Update API for v2']");
    await page.click('[role="dialog"] button:has(svg.lucide-ellipsis)');
    await page.waitForTimeout(200);
    await page.click('div[role="menuitem"] span:has-text("Clone")');
    await page.fill('input[id="summary"][placeholder="Enter summary"]', 'Clone – Update API Endpoint for v2');
    await page.click('button[role="combobox"]:has-text("Unassigned")');
    await page.click('div[role="option"]:has-text("Jane Smith")');
    await page.click('button:has-text("Clone")');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');

}