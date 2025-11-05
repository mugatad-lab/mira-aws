import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('a[href="/projects/templates"] button:has(svg.lucide-plus)');
    await page.click('img[alt="Kanban"] >> xpath=ancestor::div[contains(@class, "bg-card")]');
    await page.fill('input[id="name"][placeholder="My discovery project"]', 'Turing Jira');
    await page.fill('textarea[id="description"][placeholder="What is this project about?"]', 'A jira clone project');
    await page.waitForTimeout(200);
    await page.click('button[type="submit"]:has-text("Create project")');

    await page.click('a[href*="/backlog"] button:has-text("Backlog")');
    await page.focus('div:has(#backlog-drop-area)');
    await page.keyboard.press('e');
    await page.click('button:has-text("Create epic"):has(svg.lucide-plus)');
    await page.keyboard.type('Main features');
    await page.keyboard.press('Enter');
    await page.click('#backlog-drop-area + button:has-text("Create"):has(svg.lucide-plus)');
    await page.keyboard.type('Signin');
    await page.keyboard.press('Enter');
    await page.click('#backlog-drop-area + button:has-text("Create"):has(svg.lucide-plus)');
    await page.keyboard.type('Signout');
    await page.keyboard.press('Enter');
    await page.click('div:has(p:has-text("Signin"))');
    await page.click('button[role="combobox"]:has(span:has-text("Medium"))');
    await page.click('div[role="option"]:has-text("High")');
    await page.click('button:has(svg.lucide-x):not(:has(span)) >> nth=1');

    await page.click('div:has(p:has-text("Signout")) >> nth=1');
    await page.click('button[role="combobox"]:has(span:has-text("Medium"))');
    await page.click('div[role="option"]:has-text("Low")');
    await page.click('button:has(svg.lucide-x):not(:has(span)) >> nth=1');

    await page.hover('div:has(p:has-text("Signin"))');
    await page.click('button:has-text("Epic"):has(svg.lucide-plus) >> nth=1');
    await page.click('div[role="menuitem"]:has-text("Main features")');
    await page.hover('div:has(p:has-text("Signout")) >> nth=1');
    await page.click('button:has-text("Epic"):has(svg.lucide-plus) >> nth=2');
    await page.click('div[role="menuitem"]:has-text("Main features")');
    await page.click('button:has-text("Create sprint")');

}