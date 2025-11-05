import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('a[href="/teams"] button:has-text("Teams")');
    await page.click('button:has-text("Create team")');
    await page.fill('input[id="team-name"]', 'Data Integrators');
    await page.fill('input[placeholder="Enter name or email address"]', 'Emily Carter');
    await page.click('button:has-text("Emily Carter")');
    await page.fill('input[placeholder="Enter more"]', 'Liam Johnson');
    await page.click('button:has-text("Liam Johnson")');
    await page.click('[role="dialog"]:has(h2:has-text("Create team"))');
    await page.click('button[type="submit"]:has-text("Create")');
    await page.click('button:has-text("Back to board"):has(svg.lucide-chevron-left)');
    
    await page.click("//h4[normalize-space(.)='Implement user authentication']");
    await page.waitForTimeout(200);
    await page.click('span:has-text("John Doe") >> nth=1');
    await page.click('div[role="menuitem"]:has-text("Emily Carter")');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');
    await page.click("//h4[normalize-space(.)='Login page design']");
    await page.waitForTimeout(200);    
    await page.click('span:has-text("Jack Watson")');
    await page.click('div[role="menuitem"]:has-text("Emily Carter")');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');
    await page.click("//h4[normalize-space(.)='Design OTP Screen']");
    await page.waitForTimeout(200);
    await page.click('span:has-text("John Doe") >> nth=1');
    await page.click('div[role="menuitem"]:has-text("Liam Johnson")');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');
    await page.click("//h4[normalize-space(.)='Implement user authentication']");    
    await page.fill('textarea[placeholder="Add a comment..."]', '@Data Integrators');
    await page.click('button.bg-primary:has-text("Comment") ');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');
    await page.click("//h4[normalize-space(.)='Login page design']");
    await page.fill('textarea[placeholder="Add a comment..."]', '@Data Integrators');
    await page.click('button.bg-primary:has-text("Comment") ');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');
    await page.click("//h4[normalize-space(.)='Design OTP Screen']");
    await page.fill('textarea[placeholder="Add a comment..."]', '@Data Integrators');
    await page.click('button.bg-primary:has-text("Comment") ');
    await page.click('[role="dialog"] button:has(svg.lucide-x)');


    try {
        await page.waitForSelector('li[role="status"]', { timeout: 200 });
        const toast = page.locator('li[role="status"]');
        await toast.hover();
        await page.click('li[role="status"] svg.lucide-x');
    } catch {
        
    }

}