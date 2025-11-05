import { NextRequest, NextResponse } from 'next/server';
import { dbPOC } from '@/lib/database-poc';

// GET /api/v1/run/list - List all runs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')

    const result = await dbPOC.listRuns(limit)
    
    return NextResponse.json(result)
    
  } catch (error) {
    console.error('[API ERROR] /api/v1/run/list', error)
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('[API ERROR] Error details:', errorMessage)
    // Return empty result instead of 500 error for better resilience
    return NextResponse.json({ 
      limit: parseInt(searchParams.get('limit') || '50'),
      runs: [] 
    })
  }
}

