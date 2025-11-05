import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click("//h4[normalize-space(.)='Login Screen Design']");
    await page.click('[role="dialog"] button:has(svg.lucide-plus)');
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles('test/files/login.png');
    await page.keyboard.press('Escape');
    await page.fill('textarea[placeholder*="comment"]', 'Reference image for the intended UI layout and branding guidelines');
    await page.click('button.bg-primary:has-text("Comment")');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');


}
