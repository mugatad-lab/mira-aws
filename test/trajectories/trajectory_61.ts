import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('button[class*="w-full"][class*="h-8"][class*="bg-neutral-100"]:has(svg.lucide-plus)');
    await page.fill('input[placeholder="Enter list name..."]', 'UAT Ready');
    await page.click('div:has(input[placeholder="Enter list name..."]):has(div.flex.gap-2) button:has-text("Add")');
    await page.click('button[class*="w-full"][class*="h-8"][class*="bg-neutral-100"]:has(svg.lucide-plus)');
    await page.fill('input[placeholder="Enter list name..."]', 'Blocked');
    await page.click('div:has(input[placeholder="Enter list name..."]):has(div.flex.gap-2) button:has-text("Add")');

    await page.click("//h4[normalize-space(.)='Profile Picture Upload Failure']");
    await page.click('div[aria-haspopup="menu"]:has-text("Medium"):has(svg.lucide-equal) ');
    await page.click('div[role="menuitem"]:has-text("High"):has(svg.lucide-chevron-up)');
    const buttons = await page.locator('button:has-text("Bugs")').all();
    await buttons[0].click();
    await page.getByRole('menuitem', { name: 'Blocked' }).click();
    await page.click('[role="dialog"] button:has(svg.lucide-x)');

    await page.click("//h4[normalize-space(.)='Login Page Not Loading']");
    const buttons2 = await page.locator('button:has-text("Bugs")').all();
    await buttons2[0].click();
    await page.getByRole('menuitem', { name: 'UAT Ready' }).click();
    await page.click('[role="dialog"] button:has(svg.lucide-x)');

}