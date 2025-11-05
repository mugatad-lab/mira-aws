import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('a[href*="/backlog"] button:has-text("Backlog")');
    const draggableElement = page.locator('#ticket-TICKET-12');
    const dropTargetElement = page.locator('#SPR-1 > div');

    await draggableElement.hover();
    await page.mouse.down();
    await page.mouse.move(400, 200);
    await dropTargetElement.waitFor({ state: 'visible', timeout: 5000 });
    await dropTargetElement.hover();
    await page.mouse.up();

    await page.click('a[href*="/board"] button:has-text("Board")');
    await page.click("//h4[normalize-space(.)='Startup screen design']");
    await page.click('h1:has-text("Startup screen design")');
    await page.fill('input[value="Startup screen design"]', 'User Profile Page – UI & UX Overhaul');
    await page.click('button:has-text("Save")');
    await page.click('h3:has-text("Description") + div:has(p:has-text("Design and implement the startup screen UI/UX")) ');
    await page.fill('textarea[placeholder="Add a description..."]', 'Revamp the user profile layout for better visual hierarchy, enhance interaction patterns, and ensure accessibility compliance');
    await page.click('button:has-text("Save")');
    await page.click('div.flex.items-center.space-x-2:has(span:has-text("3")):has(svg.lucide-square-pen) ');
    await page.fill('input[value="3"]', '8');
    await page.click('button[title="Confirm"]:has-text("✓")');

    await page.click('[role="dialog"] button:has(svg.lucide-plus) ');
    await page.waitForTimeout(200);
    const fileInput = page.locator('input[type="file"] ');
    await fileInput.setInputFiles('test/files/profile_mockup.png');
    await page.keyboard.press('Escape');
    const buttons = await page.locator('button:has-text("To Do")').all();
    await buttons[0].click();
    await page.getByRole('menuitem', { name: 'IN PROGRESS' }).click();
    await page.fill('textarea[placeholder="Add a comment..."] ', '@Emily Carter - Please review the updated scope and attached mockup');
    await page.click('button.bg-primary:has-text("Comment") ');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');



}