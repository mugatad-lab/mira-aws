import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click("//h4[normalize-space(.)='Login page design']");
    await page.click('span:has-text("Jack Watson")');
    await page.waitForTimeout(200);
    await page.click('div[role="menuitem"]:has-text("John Doe")');
    await page.click('[role="dialog"] button:has(svg.lucide-plus)');
    await page.waitForTimeout(200);
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles('test/files/login_screen.png');
    await page.keyboard.press('Escape');
    const buttons = await page.locator('button:has-text("To Do")').all();
    await buttons[0].click();
    await page.getByRole('menuitem', { name: 'IN PROGRESS' }).click();
    await page.fill('textarea[placeholder="Add a comment..."]', '@John Doe');
    await page.click('button.bg-primary:has-text("Comment") ');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');
}