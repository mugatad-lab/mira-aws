import { NextRequest, NextResponse } from 'next/server';

// POST /api/log-execution - Log execution details
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { run_id, prompt_id, result, execution_time, error } = body;

    // Log the execution details
    console.log(`[EXECUTION LOG] ${new Date().toISOString()}`, {
      run_id,
      prompt_id,
      result,
      execution_time,
      error: error || null
    });

    return NextResponse.json({
      logged: true,
      timestamp: new Date().toISOString(),
      run_id,
      prompt_id
    });
    
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      {
        error: `Failed to log execution: ${errorMessage}`,
      },
      { status: 500 }
    );
  }
}

