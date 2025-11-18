import { NextRequest, NextResponse } from 'next/server';
import { deepParseJson, resolvePath } from '@/lib/utils/path-resolver';
import { matchingOperators, existenceOperators, RDT_OPERATORS } from '@/lib/utils/assertion-operators';
import assertions from '@/data/assertions.json';
import { dbPOC } from '@/lib/database-poc';
import judges from '@/data/judges.json';

// Type for assertions data
type AssertionsData = {
  [key: string]: {
    prompt: string;
    assertions: Array<{
      title?: string;
      operator: string;
      path?: string;
      paths?: Record<string, string>;
      expected: any;
      options?: any;
    }>;
  };
};

// Type for assertion result
type AssertionResult = {
  id?: string;
  title?: string;
  operator: string;
  path?: string;
  paths?: Record<string, string>;
  passed?: boolean;
  error: string | null;
  actual: any;
  expected: any;
  executionTime?: number;
  result?: string;
  score?: number;
  details?: {
    criteria: Record<string, number>;
    overall: number;
    hard_rules_triggered: string[];
    rationale: string;
  };
  options?: any;
};

async function handleLLMAssertion(assertion: any, modelResponse: any) {
  const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
  const OPENROUTER_URL = process.env.OPENROUTER_URL;
  const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL;
  const response = await fetch(OPENROUTER_URL!, {
    method: "POST",
    body: JSON.stringify({
      model: OPENROUTER_MODEL,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Model Response: \n\n${modelResponse}\n-------------------`,
            },
            {
              type: "text",
              text: `Verifier Definition: \n\n${JSON.stringify(assertion)}\n-------------------`,
            },
            {
              type: "text",
              text: `${assertion.options.judge.prompt_template} \n\n ${(judges as any)[assertion.options.judge.prompt_template]}`,
            },
          ],
        },
      ],
    }),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${OPENROUTER_API_KEY}` },
  });
  const data = await response.json();
  return data;
};

/**
 * Processes a single assertion and returns the result
 * @param {Object} assertion - The assertion object containing title, operator, path/paths, expected, options
 * @param {Object} data - The data object to evaluate the assertion against
 * @param {string} modelResponse - Optional model response for LLM assertions
 * @returns {Promise<Object>} Promise that resolves to the assertion result
 */
async function processAssertion(assertion: any, data: any, modelResponse?: string): Promise<AssertionResult> {
  const { title, operator, path, expected, options = {} } = assertion;
  
  let result: AssertionResult = {
    title: title,
    operator,
    path: path,
    result: "fail",
    error: null,
    actual: null,
    expected: expected,
    options: options,
  };

  // Handle LLM-based assertions
  if (RDT_OPERATORS.includes(operator)) {
    const startTime = performance.now();
    const maxRetries = 3;
    let lastError = null;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`LLM assertion attempt ${attempt}/${maxRetries}`);
        
        // Handle new RDT operators using assertion engine
        if (RDT_OPERATORS.includes(operator)) {
          // Import the assertion engine
          const { AssertionEngine } = await import('@/lib/assertion-engine');
          const engine = new AssertionEngine();
          
          // Call the execute method which handles all the weighted scoring logic
          const engineResult = await engine.execute(assertion, data, modelResponse);
          
          if (engineResult) {
            const executionTime = performance.now() - startTime;
            return {
              operator: operator,
              actual: engineResult.actual,
              expected: (assertion as any).expected_facts || (assertion as any).aspects || (assertion as any).expected_reasonings || {},
              result: engineResult.result === 'match' ? 'pass' : 'fail',
              score: engineResult.score,
              details: engineResult.details,
              error: engineResult.error || null,
              executionTime: Math.round(executionTime * 100) / 100
            };
          }
        }
        
        // Handle original LLM_RUBRIC_JUDGE
        const response = await handleLLMAssertion(assertion, modelResponse || '');
        console.log("message", response.choices[0].message);
        
        const parsedResponse = JSON.parse(response.choices[0].message.content);
        console.log(`LLM assertion successful on attempt ${attempt}`);
        return parsedResponse;
        
      } catch (error) {
        console.error(`Error parsing LLM response on attempt ${attempt}:`, error);
        lastError = error;
        
        if (attempt < maxRetries) {
          console.log(`Retrying LLM assertion (attempt ${attempt + 1}/${maxRetries})...`);
          // Add a small delay before retry
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }
    
    // If all retries failed
    const executionTime = performance.now() - startTime;
    console.error(`LLM assertion failed after ${maxRetries} attempts`);
    result.error = `Failed to parse judge model's response after ${maxRetries} attempts: ${(lastError as Error)?.message || 'Unknown error'}`;
    result.result = "fail";
    result.executionTime = Math.round(executionTime * 100) / 100;
    return result;
  }

  try {
    if (!operator || (!(operator in existenceOperators) && !(operator in matchingOperators))) {
      throw new Error(`Unknown operator: ${operator}`);
    }

    let actualValue: any;

    if (typeof path === "string") {
      actualValue = resolvePath(data, path);
    } else if (typeof path === "object") {
      actualValue = {};
      for (const [key, pathValue] of Object.entries(path)) {
        actualValue[key] = resolvePath(data, pathValue as string);
      }
    } else {
      throw new Error("path must be a string or an object");
    }

    result.actual = actualValue;
    if (operator in matchingOperators) {
      result.result = (matchingOperators as any)[operator](actualValue, expected, options) ? "pass" : "fail";
    } else if (operator in existenceOperators) {
      result.result = (existenceOperators as any)[operator](actualValue) ? "pass" : "fail";
    } else {
      throw new Error(`Unknown operator: ${operator}`);
    }
  } catch (error) {
    result.error = (error as Error).message;
    result.result = "fail";
  }

  return result;
}

/**
 * Processes a single assertion from a JSON string
 * @param {string} assertionString - JSON string containing the assertion
 * @param {Object} data - The data object to evaluate the assertion against
 * @param {string} modelResponse - Optional model response for LLM assertions
 * @returns {Promise<Object>} Promise that resolves to the assertion result
 */
async function processAssertionFromString(assertionString: string, data: any, modelResponse?: string): Promise<AssertionResult> {
  const parsedAssertion = JSON.parse(assertionString);
  return processAssertion(parsedAssertion, data, modelResponse);
}

/**
 * Processes multiple assertions
 * @param {Array} assertions - Array of assertion objects
 * @param {Object} data - The data object to evaluate assertions against
 * @param {string} modelResponse - Optional model response for LLM assertions
 * @returns {Promise<Array>} Promise that resolves to array of assertion results
 */
async function processAssertions(assertions: any[], data: any, modelResponse?: string): Promise<AssertionResult[]> {
  const processedAssertions: AssertionResult[] = [];

  // Process assertions sequentially to maintain order and handle LLM calls properly
  for (let i = 0; i < assertions.length; i++) {
    const assertion = assertions[i];
    const result = await processAssertion(assertion, data, modelResponse);
    processedAssertions.push(result);
  }

  return processedAssertions;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const taskId = formData.get('taskId') as string;
    const assertion = formData.get('assertion') as string;
    const localStorageDumpFile = formData.get('localStorageDump') as File;
    const modelResponse = formData.get('modelResponse') as string;
    const runId = formData.get('runId') as string;

    // Get run mode from environment variables
    const RUN_MODE = process.env.VITE_RUN_MODE || 'localstorage';

    if (!taskId) {
      return NextResponse.json({ error: 'taskId is required' }, { status: 400 });
    }

    // Validate required parameters based on run mode
    if (RUN_MODE === 'localstorage' && !localStorageDumpFile) {
      return NextResponse.json({ error: 'localStorageDump is required when running in localstorage mode' }, { status: 400 });
    }

    if (RUN_MODE === 'runid' && !runId) {
      return NextResponse.json({ error: 'runId is required when running in runid mode' }, { status: 400 });
    }

    // Check if task exists in assertions.json
    const assertionsData = assertions as AssertionsData;
    if (!assertionsData[taskId]) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Validate runId exists if in runid mode
    if (RUN_MODE === 'runid') {
      const runsList = await dbPOC.listRuns();
      const runIds = runsList.runs.map((run: any) => run.run_id);
      if (!runIds.includes(runId)) {
        return NextResponse.json({ error: 'Run not found' }, { status: 404 });
      }
    }

    // Get data based on run mode
    let data: any;
    if (RUN_MODE === 'localstorage') {
      // Read the localStorage dump file
      const localStorageDumpReq = await localStorageDumpFile.text();
      try {
        data = deepParseJson(localStorageDumpReq);
      } catch (error) {
        return NextResponse.json(
          { error: 'Invalid localStorageDump JSON format' },
          { status: 400 }
        );
      }
    } else if (RUN_MODE === 'runid') {
      // Get data from database
      const exportResult = await dbPOC.exportRun(runId);
      // Transform database result to localStorage format
      const localStorageData: Record<string, string> = {};
      for (const item of exportResult.items) {
        localStorageData[item.key] = typeof item.value === 'string' ? item.value : JSON.stringify(item.value);
      }
      data = deepParseJson(JSON.stringify(localStorageData));
    }

    try {

      // Get actual state for a single assertion only - used for sub-checks in the /verify_raw route
      if (assertion) {
        const result = await processAssertionFromString(assertion, data, modelResponse);        
        return NextResponse.json({
          ...result,
        });
      }

      const task = assertionsData[taskId];
      const processedAssertions = await processAssertions(task.assertions, data, modelResponse);

      return NextResponse.json({
        taskId: taskId,
        prompt: task.prompt,
        assertions: processedAssertions,
      });
    } catch (error) {
      return NextResponse.json(
        {
          error: 'Failed to process assertions',
          taskId: taskId,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
