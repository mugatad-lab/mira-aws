import { Page } from '@playwright/test';

export default async function trajectory1(page: Page) {
    await page.click('a[href="/projects/templates"] button:has(svg.lucide-plus)');
    await page.click('img[alt="Kanban"] >> xpath=ancestor::div[contains(@class, "bg-card")]');
    await page.fill('input[id="name"][placeholder="My discovery project"]', 'Customer Analytics Portal');
    await page.click('button[type="submit"]:has-text("Create project")');
    await page.click('a[href="/teams"] button:has-text("Teams")');
    await page.click('button:has-text("Create team")');
    await page.fill('input[id="team-name"]', 'Data Engineering');
    await page.fill('input[placeholder="Enter name or email address"]', 'Emily Carter');
    await page.click('button:has-text("Emily Carter")');
    await page.fill('input[placeholder="Enter more"]', 'Liam Johnson');
    await page.click('button:has-text("Liam Johnson")');
    await page.fill('input[placeholder="Enter more"]', 'Sophia Patel');
    await page.click('button:has-text("Sophia Patel")');
    await page.fill('input[placeholder="Enter more"]', 'Michael Brown');
    await page.click('button:has-text("Michael Brown")');
    await page.click('[role="dialog"]:has(h2:has-text("Create team"))');
    await page.click('button[type="submit"]:has-text("Create")');
    await page.click('button:has-text("Back to board"):has(svg.lucide-chevron-left)');
    await page.click('button:has-text("Create"):has(svg.lucide-plus) >> nth=0');
    await page.fill('input[placeholder="Enter summary"]>>nth=1  ', 'Set up data ingestion pipeline');
    await page.fill('input[type="text"][placeholder="Start typing to search..."][value="Automatic"]>> nth=1', 'Emily Carter');
    await page.click('div:has-text("Emily Carter"):has(span:has-text("EC"))');
    await page.click('[role="dialog"] button:has-text("Create")>>nth=1');
    await page.waitForTimeout(500);
    await page.click('button:has-text("Create"):has(svg.lucide-plus) >> nth=0');
    await page.fill('input[placeholder="Enter summary"]>>nth=1', 'Design database schema');
    await page.fill('input[type="text"][placeholder="Start typing to search..."][value="Automatic"]>> nth=1', 'Liam Johnson');
    await page.click('div:has-text("Liam Johnson"):has(span:has-text("LJ"))');
    await page.click('[role="dialog"] button:has-text("Create")>>nth=1');
    await page.waitForTimeout(500);
    await page.click('button:has-text("Create"):has(svg.lucide-plus) >> nth=0');
    await page.fill('input[placeholder="Enter summary"]>>nth=1', 'Implement authentication module');
    await page.fill('input[type="text"][placeholder="Start typing to search..."][value="Automatic"]>> nth=1', 'Sophia Patel');
    await page.click('div:has-text("Sophia Patel"):has(span:has-text("SP"))');  
    await page.click('[role="dialog"] button:has-text("Create")>>nth=1');
    await page.waitForTimeout(500);
    await page.click('button:has-text("Create"):has(svg.lucide-plus) >> nth=0');
    await page.fill('input[placeholder="Enter summary"]>>nth=1', 'Create dashboard wireframes');
    await page.fill('input[type="text"][placeholder="Start typing to search..."][value="Automatic"]>> nth=1', 'Michael Brown');
    await page.click('div:has-text("Michael Brown"):has(span:has-text("MB"))');  
    await page.click('[role="dialog"] button:has-text("Create")>>nth=1');
    await page.waitForTimeout(500);
    await page.click('button:has-text("Create"):has(svg.lucide-plus) >> nth=0');
    await page.fill('input[placeholder="Enter summary"]>>nth=1', 'Integrate third-party analytics API');
    await page.fill('input[type="text"][placeholder="Start typing to search..."][value="Automatic"]>> nth=1', 'Emily Carter');
    await page.click('div:has-text("Emily Carter"):has(span:has-text("EC"))');  
    await page.click('[role="dialog"] button:has-text("Create")>>nth=1');
    await page.waitForTimeout(500);
    await page.click('button:has-text("Create"):has(svg.lucide-plus) >> nth=0');
    await page.fill('input[placeholder="Enter summary"]>>nth=1', 'Write unit tests for ETL jobs');
    await page.fill('input[type="text"][placeholder="Start typing to search..."][value="Automatic"]>> nth=1', 'Liam Johnson');
    await page.click('div:has-text("Liam Johnson"):has(span:has-text("LJ"))');
    await page.click('[role="dialog"] button:has-text("Create")>>nth=1');
    try {
        await page.waitForSelector('li[role="status"]', { timeout: 200 });
        const toast = page.locator('li[role="status"]');
        await toast.hover();
        await page.click('li[role="status"] svg.lucide-x');
    } catch {
        
    }

}