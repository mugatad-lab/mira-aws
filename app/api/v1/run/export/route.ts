import { NextRequest, NextResponse } from 'next/server';
import { dbPOC } from '@/lib/database-poc';

// GET /api/v1/run/export - Export a run's data
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const run_id = searchParams.get('run_id');

    if (!run_id) {
      return NextResponse.json({ error: 'run_id is required' }, { status: 400 });
    }

    try {
      const result = await dbPOC.exportRun(run_id);
      return NextResponse.json(result);
    } catch (dbError) {
      // For non-existent runs, return empty result instead of 500 error
      return NextResponse.json({ 
        run_id: run_id, 
        items: [] 
      });
    }
    
  } catch (error) {
    return NextResponse.json({ error: 'Failed to export run' }, { status: 500 })
  }
}

