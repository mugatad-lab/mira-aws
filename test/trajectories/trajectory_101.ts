import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('a[href*="/calendar"] button:has-text("Calendar")');
    for (let i = 0; i < 6; i++) {
        const currentText = await page.textContent('h2.text-lg.font-medium');
        if (currentText === 'Aug 2025') {
            break;
        }
        await page.click('button:has(svg.lucide-chevron-left)');
    }

    await page.hover('div:has-text("22")');
    await page.click('button[title="Create work item"]');
    await page.fill('[role="dialog"] input[placeholder="Enter summary"] >> nth=1', 'Designing');

    await page.fill('input[placeholder="Start typing to search..."][type="text"] >> nth=2', 'John Doe');
    await page.click('[role="dialog"] div:has-text("John Doe"):has(span:has-text("JD"))');
    await page.click('[role="dialog"] button:has-text("Create") >> nth=1');
    await page.click('a[href*="/board"] button:has-text("Board")');
    await page.click("//h4[normalize-space(.)='Designing']");
    await page.fill('textarea[placeholder="Add a comment..."] ', '@John Doe');
    await page.click('button.bg-primary:has-text("Comment") ');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');
}