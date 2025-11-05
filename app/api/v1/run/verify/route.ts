import { NextRequest, NextResponse } from 'next/server';
import { dbPOC } from '@/lib/database-poc';
import { runVerifier, VerifierResult } from '@/verifiers/serverDriver';
import { AppState } from '@/hooks/types';
import { initialState } from '@/hooks/use-app-state';


interface VerificationResult extends VerifierResult {
  prompt_id: string;
  result: string | undefined;
  executionTime?: number;
  consoleOutput?: string[];
}

// GET /api/v1/run/verify
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const runId = searchParams.get('run_id');
    const prompt_id = searchParams.get('prompt_id');

    if (!runId) {
      return NextResponse.json({ error: 'run_id is required' }, { status: 400 });
    }

    if (!prompt_id) {
      return NextResponse.json({ error: 'prompt_id is required' }, { status: 400 });
    }

    // Get current state from database for this run
    const storedData = await dbPOC.bulkGet(runId, ['app-state']);

    if (!storedData.items || storedData.items.length === 0) {
      return NextResponse.json({ error: 'No data found for this run' }, { status: 404 });
    }

    // Find the current state in stored items
    const currentStateData = storedData.items.find(
      (item: { key: string; value: any }) => item.key === 'app-state'
    );

    if (!currentStateData) {
      return NextResponse.json({ error: 'Current state data not found for this run' }, { status: 404 });
    }

    const startTime = performance.now();

    // Parse the stored state data, ini-jira state
    let currentAppState: AppState;
    const initialAppState: AppState = initialState;
    
    try {
      // Handle different possible data structures
      const parsedCurrentData = typeof currentStateData.value === 'string' 
        ? JSON.parse(currentStateData.value) 
        : currentStateData.value;

      // Ensure we have the correct AppState structure
      currentAppState = parsedCurrentData.state || parsedCurrentData;

      // Validate that we have the expected structure
      if (!currentAppState.jiraState || !currentAppState.uiState) {
        throw new Error('Invalid current state structure - missing jiraState or uiState');
      }

    } catch (e) {
      console.error('Error parsing current state data:', e);
      return NextResponse.json({ 
        error: 'Failed to parse current state data',
        details: e instanceof Error ? e.message : 'Unknown parsing error'
      }, { status: 400 });
    }

    // Create a mock console for capturing output
    const consoleOutput: string[] = [];
    const originalConsole = {
      log: console.log,
      error: console.error,
      warn: console.warn,
      info: console.info
    };

    // Override console methods to capture output
    console.log = (...args: any[]) => {
      consoleOutput.push(`[LOG] ${args.join(' ')}`);
      originalConsole.log(...args);
    };
    console.error = (...args: any[]) => {
      consoleOutput.push(`[ERROR] ${args.join(' ')}`);
      originalConsole.error(...args);
    };
    console.warn = (...args: any[]) => {
      consoleOutput.push(`[WARN] ${args.join(' ')}`);
      originalConsole.warn(...args);
    };
    console.info = (...args: any[]) => {
      consoleOutput.push(`[INFO] ${args.join(' ')}`);
      originalConsole.info(...args);
    };

    // Execute the verifier using the server driver
    let verificationResult: VerifierResult;
    
    try {
      // Extract verifier number from prompt_id (assuming format like "MIRA-XXX-YYY-ZZZ" or just a number)
      let verifierNumber: number;
      
      // Try to extract number from the end of the prompt_id or use it directly if it's a number
      const numberMatch = prompt_id.match(/(\d+)$/);
      if (numberMatch) {
        verifierNumber = parseInt(numberMatch[1], 10);
      } else if (!isNaN(parseInt(prompt_id, 10))) {
        verifierNumber = parseInt(prompt_id, 10);
      } else {
        throw new Error(`Cannot extract verifier number from prompt_id: ${prompt_id}`);
      }

      console.log(`Running verifier ${verifierNumber} for prompt_id: ${prompt_id}`);
      
      verificationResult = await runVerifier(verifierNumber, initialAppState, currentAppState);

    } catch (execError) {
      console.error('Verifier execution error:', execError);
      const errorMessage = execError instanceof Error ? execError.message : 'Unknown error';

      verificationResult = {
        success: false,
        verifierFound: false,
        error: `Verifier execution failed: ${errorMessage}`
      };
    } finally {
      // Restore original console methods
      console.log = originalConsole.log;
      console.error = originalConsole.error;
      console.warn = originalConsole.warn;
      console.info = originalConsole.info;
    }

    const endTime = performance.now();
    const executionTime = endTime - startTime;

    const result: VerificationResult = {
      ...verificationResult,
      prompt_id,
      result: verificationResult.success ? 'passed' : 'failed',
      executionTime: Math.round(executionTime * 100) / 100,
      consoleOutput: consoleOutput
    };

    console.log(`✅ Verification completed for ${prompt_id}: ${result.result} (${executionTime.toFixed(2)}ms)`);

    return NextResponse.json(result);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    console.error('API request failed:', error);
    
    return NextResponse.json(
      {
        error: `API request failed: ${errorMessage}`,
        prompt_id: request.nextUrl.searchParams.get('prompt_id') || 'unknown'
      },
      { status: 500 }
    );
  }
}

