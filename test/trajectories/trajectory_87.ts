import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click("//h4[normalize-space(.)='Login Screen Design']");
    const subtaskButtons = await page.locator('div >> text=Add subtask').all();
    await subtaskButtons[0].click();
    await page.waitForTimeout(100);
    const inputField = await page.locator('#subtask-title-input');
    await inputField.fill('Code Review for Login Screen Design');
    await page.waitForTimeout(100);
    const createButton = await page.locator('button:has-text("Create").bg-blue-600');
    await createButton.click();
    const assigneeButton = await page.locator('button:has-text("Unassigned")').all();
    await assigneeButton[0].click();
    await page.waitForTimeout(100);
    await assigneeButton[0].click();
    const johnDoe = await page.locator('div[role="option"]:has-text("John Doe")');
    await johnDoe.click();
    await page.waitForTimeout(200);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    await page.click('a[href*="/backlog"] button:has-text("Backlog")');
    await page.waitForTimeout(200);
    const draggableElement = page.locator('#ticket-TICKET-6');
    const dropTargetElement = page.locator('#SPR-2 div:has-text("Drag and drop work items here")');

    await draggableElement.hover();
    await page.mouse.down();
    const viewport = page.viewportSize();
    await page.mouse.move(0, (viewport?.height || 800) - 50);
    await dropTargetElement.waitFor({ state: 'visible', timeout: 5000 });
    await dropTargetElement.hover();
    await page.mouse.up();
    await page.waitForTimeout(200);
}
