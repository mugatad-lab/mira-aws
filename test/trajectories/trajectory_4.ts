import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click("//h4[normalize-space(.)='Login Screen Design']");
    const subtaskButtons = await page.locator('div >> text=Add subtask').all();
    await subtaskButtons[0].click();
    const inputField = await page.locator('#subtask-title-input');
    await inputField.fill('Code Review for Login Screen Design');
    const createButton = await page.locator('button:has-text("Create").bg-blue-600');
    await createButton.click();
    const assigneeButton = await page.locator('button:has-text("Unassigned")').all();
    await assigneeButton[0].click();
    await assigneeButton[0].click();
    const johnDoe = await page.locator('div[role="option"]:has-text("John Doe")');
    await johnDoe.click();    
}
