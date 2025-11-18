import { NextRequest, NextResponse } from 'next/server';
import assertionsData from '@/data/assertions.json';

// Type definitions for the API
type Assertion = {
  title: string;
  operator: string;
  path: string;
  expected: any;
  options?: Record<string, any>;
};

type TaskAssertion = {
  prompt: string;
  assertions: Assertion[];
};

type AssertionsData = {
  [taskId: string]: TaskAssertion;
};

// Get filtered assertions based on environment variables
function getFilteredAssertions(): AssertionsData {
  const allAssertions = assertionsData as AssertionsData;
  
   
  // Check if TASK_IDS environment variable is defined
  const taskIdsEnv = process.env.TASK_IDS;
  if (taskIdsEnv) {
    const taskIds = taskIdsEnv.split(',').map(id => id.trim());
    const filteredAssertions: AssertionsData = {};
    
    // Filter assertions to only include specified task IDs
    taskIds.forEach(taskId => {
      if (allAssertions[taskId]) {
        filteredAssertions[taskId] = allAssertions[taskId];
      }
    });
    
    return filteredAssertions;
  }
  
  return allAssertions;
}

const assertions = getFilteredAssertions();

type GetExpectedStateRequest = {
  taskId?: string;
};

type SingleTaskResponse = {
  taskId: string;
  prompt: string;
  assertions: Assertion[];
};

type AllTasksResponse = {
  count: number;
  verifiers: {
    [taskId: string]: {
      prompt: string;
      assertions: Assertion[];
    };
  };
};

type GetExpectedStateResponse = SingleTaskResponse | AllTasksResponse;

type ErrorResponse = {
  error: string;
};

export async function POST(request: NextRequest) {
  try {
    // Parse JSON request body with fallback to empty object
    let body: GetExpectedStateRequest;
    try {
      body = await request.json();
    } catch (parseError) {
      // If JSON parsing fails, assume empty body (no parameters provided)
      body = {};
    }

    const { taskId } = body || {};

    // If no taskId provided, return all available tasks
    if (!taskId) {
      const response: AllTasksResponse = {
        count: Object.keys(assertions).length,
        verifiers: assertions,
      };

      return NextResponse.json(response);
    }

    // Check if task exists in assertions.json
    if (!(taskId in assertions)) {
      return NextResponse.json<ErrorResponse>({ error: 'Task not found' }, { status: 404 });
    }

    const assertion = assertions[taskId] as TaskAssertion;

    // Transform assertions - include all fields for RDT operators
    const transformedAssertions = assertion.assertions.map(_assertion => ({
      title: _assertion.title,
      operator: _assertion.operator,
      path: _assertion.path,
      expected: _assertion.expected,
      options: _assertion.options || {}, // Always provide options field
      // Include RDT-specific fields
      description: (_assertion as any).description,
      aspects: (_assertion as any).aspects,
      expected_facts: (_assertion as any).expected_facts,
      expected_reasonings: (_assertion as any).expected_reasonings,
      pass_threshold_percent: (_assertion as any).pass_threshold_percent,
    }));

    const response: SingleTaskResponse = {
      taskId: taskId,
      prompt: assertion.prompt,
      assertions: transformedAssertions,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error in get_expected_state:', error);
    return NextResponse.json<ErrorResponse>({ error: 'Internal server error' }, { status: 500 });
  }
}

// Keep GET for backward compatibility
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const prompt_id = searchParams.get('prompt_id');

    if (!prompt_id) {
      return NextResponse.json({ error: 'prompt_id is required' }, { status: 400 });
    }

    if (!assertions[prompt_id as keyof typeof assertions]) {
      return NextResponse.json({ error: `Task '${prompt_id}' not found` }, { status: 404 });
    }

    const assertion = assertions[prompt_id] as TaskAssertion;

    // Transform assertions - include all fields for RDT operators
    const transformedAssertions = assertion.assertions.map(_assertion => ({
      title: _assertion.title,
      operator: _assertion.operator,
      path: _assertion.path,
      expected: _assertion.expected,
      options: _assertion.options || {}, // Always provide options field
      // Include RDT-specific fields
      description: (_assertion as any).description,
      aspects: (_assertion as any).aspects,
      expected_facts: (_assertion as any).expected_facts,
      expected_reasonings: (_assertion as any).expected_reasonings,
      pass_threshold_percent: (_assertion as any).pass_threshold_percent,
    }));

    return NextResponse.json({
      prompt_id,
      prompt: assertion.prompt,
      assertions: transformedAssertions
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      {
        error: `API request failed: ${errorMessage}`,
      },
      { status: 500 }
    );
  }
}
