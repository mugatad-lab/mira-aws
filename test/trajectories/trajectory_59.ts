import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.dblclick('h3:has-text("FRONTEND REVIEW")');
    await page.keyboard.type('UI/UX Review');
    await page.keyboard.press('Enter');
    const obsoleteTestingSection = page.locator('div.group.bg-\\[\\#F8F8F8\\]:has(h3:has-text("OBSOLETE TESTING"))');
    await obsoleteTestingSection.hover();
    await page.click('div.group.bg-\\[\\#F8F8F8\\]:has(h3:has-text("OBSOLETE TESTING")) button[aria-haspopup="menu"]:has(svg.lucide-ellipsis-vertical)');
    await page.click('div[role="menuitem"]:has-text("Delete")');
    await page.click('button:has-text("Delete").bg-red-600');
    await page.click('button[class*="w-full"][class*="h-8"][class*="bg-neutral-100"]:has(svg.lucide-plus)');
    await page.fill('input[placeholder="Enter list name..."]', 'Ready For Deployment');
    await page.click('div:has(input[placeholder="Enter list name..."]):has(div.flex.gap-2) button:has-text("Add")');

    await page.click("//h4[normalize-space(.)='Search Functionality Upgrade']");
    await page.click('button:has-text("In Progress")');
    await page.getByRole('menuitem', { name: 'UI/UX Review' }).click();
    await page.focus('[role="dialog"]');
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape');

    await page.click("//h4[normalize-space(.)='Profile Picture Upload Failure']");
    await page.click('div[aria-haspopup="menu"]:has-text("Medium"):has(svg.lucide-equal)');
    await page.click('div[role="menuitem"]:has-text("High"):has(svg.lucide-chevron-up)');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');

    await page.click("//h4[normalize-space(.)='User Onboarding Flow Redesign']");
    await page.click('div:has(svg.lucide-calendar):has(span:has-text("Jan 25, 2024")) >> nth=2');

    const today = new Date();
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + 5);
    const month = futureDate.getMonth() + 1; 
    const day = futureDate.getDate();
    const year = futureDate.getFullYear();
    const dateString = `${month}/${day}/${year}`;
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();
    if (month > currentMonth || year > currentYear) {
        await page.click('button[aria-label="Go to the Next Month"]');
    }
    await page.click(`button[data-day="${dateString}"]`);
    
    await page.click('button:has-text("To Do")');
    await page.getByRole('menuitem', { name: 'IN PROGRESS' }).click();
    await page.focus('[role="dialog"]');
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape');

    await page.click("//h4[normalize-space(.)='Search Functionality Upgrade']");
    await page.click('div[aria-haspopup="menu"]:has-text("High"):has(svg.lucide-chevron-up)');
    await page.click('div[role="menuitem"]:has-text("Highest"):has(svg.lucide-chevrons-up)');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');

}