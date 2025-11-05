import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('button:has-text("Create"):has(svg.lucide-plus) >> nth=0');

    // Use more specific selectors that target the opened modal content
    await page.click('button[role="combobox"]:has(svg.lucide-square) >> nth=1');
    await page.click('div[role="option"]:has-text("Bug"):has(svg.lucide-bug)');
    await page.fill('input[placeholder="Enter summary"]>> nth=1', 'Update Database Port in Deployment Scripts');
    await page.fill('input[type="text"][placeholder="Start typing to search..."][value="Automatic"]>> nth=1', 'John Doe');
    await page.click('div:has-text("John Doe"):has(span:has-text("JD"))');
    await page.click('[role="dialog"] button:has-text("Create")>>nth=1');

    await page.click("//h4[normalize-space(.)='Update Database Port in Deployment Scripts']");
    const divs = await page.locator('div.text-text-secondary:has-text("Add linked work item"):has(svg.lucide-square-pen)').all();
    await divs[0].click();
    await page.click('button:has-text("relates to"):has(svg.lucide-chevron-down)');
    await page.click('div[role="menuitem"]:has-text("blocks")');
    await page.fill('input[placeholder="Type, search or paste URL"]', 'Internal Server Error in Vendor Pages');
    await page.click('div.flex.items-center.p-2:has(input[type="checkbox"]):has-text("TICKET-18 Internal Server Error in Vendor Pages")');
    await page.click('button#link-btn');

    await page.keyboard.press('Escape');
}
