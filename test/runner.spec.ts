import { expect, test } from '@playwright/test';
import { globSync } from 'glob';
import path from 'path';

// Find all trajectory modules
const files = globSync('test/trajectories/trajectory_[0-9]*.ts', {
    absolute: true,
    nodir: true,
});

for (const file of files) {
    test(testName(file), async ({page}) => {
        
        const mod = await import(file);
        const fn = mod.default ?? mod.run;
        await page.goto('/');

        await fn(page);
        
        const localStorageData = await extractLocalStorage(page);
        const verifierResult = await callVerifier(file, localStorageData);

        expect(verifierResult, `Verifier did not pass.`).toBe('passed');
      });
}

function extractTestId(filename: string): string {
    const match = filename.match(/trajectory_(\d+)\.ts$/);
    return match ? match[1] : '';
}

async function extractLocalStorage(page: any): Promise<string> {
    const localStorageData = await page.evaluate(() => {
        const data: Record<string, any> = {};
        for (let i = 0; i < window.localStorage.length; i++) {
            const key = window.localStorage.key(i);
            if (key) {
                const value = window.localStorage.getItem(key) || '';
                // Try to parse nested JSON strings
                try {
                    data[key] = JSON.parse(value);
                } catch {
                    // If parsing fails, keep as string
                    data[key] = value;
                }
            }
        }
        return data['appState'];
    });
    
    // Return the full data for the verifier API
    return JSON.stringify(localStorageData, null, 2);
}

/**
 * Calls the verifier API with the test results
 * @param file - The trajectory file path
 * @param localStorageData - The localStorage data as JSON string
 * @returns The verifier result object
 */
async function callVerifier(file: string, localStorageData: string): Promise<string> {
    try {
        const testId = extractTestId(path.basename(file));
        const taskId = `VERIFIER-${testId}`;
        
        // Create FormData for the API call
        const formData = new FormData();
        formData.append('taskId', taskId);
        
        // Create a Blob from the localStorage data
        const blob = new Blob([localStorageData], { type: 'application/json' });
        formData.append('localStorageData', blob, 'localStorage.json');
        console.log(formData);
        
        // Make the API call
        const response = await fetch('http://localhost:3000/api/verify', {
            method: 'POST',
            body: formData,
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error(`Verifier API error for ${taskId}:`, errorData);
            throw new Error(`Verifier API call failed: ${errorData.error || 'Unknown error'}`);
        }
        
        const result = await response.json();
        console.log(`\n=== VERIFIER RESULT ===`);
        console.log(`Task ID: ${result['task-id']}`);
        console.log(`Result: ${result.result}`);
        console.log(`Full Response:`, JSON.stringify(result, null, 2));
        console.log(`=======================\n`);
        
        return result['result'];
        
    } catch (error) {
        console.error('Failed to call verifier API:', error);
        throw error; // Re-throw to fail the test
    }
}

function testName(file: string) {
    const base = path.basename(file);           // e.g. "trajectory_1.ts"
    const noExt = base.replace(/\.(t|j)sx?$/, ''); // → "trajectory_1"
    return noExt
      .replace(/_/g, ' ')                  // "trajectory 1"
      .replace(/\b\w/g, c => c.toUpperCase()); // "Trajectory 1"
}  
