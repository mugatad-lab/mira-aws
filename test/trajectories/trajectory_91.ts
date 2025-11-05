import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('button:has-text("Filter"):has(svg.lucide-filter)');
    await page.waitForTimeout(200);
    await page.click('span:has-text("IN PROGRESS")');
    await page.waitForTimeout(1000);
    await page.click('span:has-text("Priority")');
    await page.click('xpath=//span[text()="High"]');
    await page.waitForTimeout(200);
    await page.click('button:has-text("Filter"):has(svg.lucide-filter)');
    const inProgressColumn = page.locator('div.w-80:has(h3:text("IN PROGRESS")):has(div:has-text("3"))');
    await inProgressColumn.hover();
    await page.waitForTimeout(500);
    const createButton = page.locator('div.w-80:has(h3:text("IN PROGRESS")) button:has-text("Create"):has(svg.lucide-plus)');
    await createButton.waitFor({ state: 'visible', timeout: 5000 });
    await createButton.click();
    await page.waitForTimeout(500);
    await page.fill('input[placeholder="What needs to be done?"]', 'Demo prep');
    await page.keyboard.press('Enter');
    const inProgressColumn4 = page.locator('div.w-80:has(h3:text("IN PROGRESS")):has(div:has-text("4"))');
    await inProgressColumn4.hover();
    await page.waitForTimeout(500);
    await createButton.click();
    await page.fill('input[placeholder="What needs to be done?"]', 'Big query setup');
    await page.keyboard.press('Enter');
    try {
        await page.waitForSelector('li[role="status"]', { timeout: 200 });
        const toast = page.locator('li[role="status"]');
        await toast.hover();
        await page.waitForTimeout(200);
        await page.click('li[role="status"] svg.lucide-x');
    } catch {
        
    }
    await page.waitForTimeout(200);
    await page.click("//h4[normalize-space(.)='Demo prep']");
    await page.waitForTimeout(200);
    await page.click('span:has-text("Unassigned")');
    await page.waitForTimeout(200);
    await page.click('div[role="menuitem"]:has-text("John Doe")');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');

    await page.click("//h4[normalize-space(.)='Big query setup']");
    await page.waitForTimeout(200);
    await page.click('span:has-text("Unassigned")');
    await page.waitForTimeout(200);
    await page.click('div[role="menuitem"]:has-text("John Doe")');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');

    await page.waitForTimeout(2000);
}