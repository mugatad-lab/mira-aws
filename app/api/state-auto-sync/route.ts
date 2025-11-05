import { NextRequest, NextResponse } from 'next/server';
import { dbPOC } from '@/lib/database-poc';

// POST /api/state-auto-sync - Auto-sync state to database
export async function POST(request: NextRequest) {
  try {
    const { run_id, state } = await request.json();

    if (!run_id || typeof run_id !== 'string') {
      return NextResponse.json({ error: 'run_id is required and must be a string' }, { status: 400 });
    }

    if (!state) {
      return NextResponse.json({ error: 'state is required' }, { status: 400 });
    }

    // Validate complete state structure (both jiraState and uiState required)
    if (!state.jiraState || !state.uiState) {
      return NextResponse.json({ 
        error: 'Complete AppState with both jiraState and uiState is required' 
      }, { status: 400 });
    }

    const completeState = state;
    const actualJiraState = state.jiraState;

    // Store the complete state in the database
    const items = [{ key: 'app-state', value: completeState }];
    const result = await dbPOC.bulkUpsert(run_id, items);

    return NextResponse.json({
      success: true,
      run_id,
      synced_at: new Date().toISOString(),
      data_summary: {
        tickets_count: actualJiraState.tickets?.length || 0,
        projects_count: actualJiraState.projects?.length || 0,
        users_count: actualJiraState.users?.length || 0,
        sprints_count: actualJiraState.sprints?.length || 0,
        pages_count: actualJiraState.pages?.length || 0,
        boards_count: actualJiraState.boards?.length || 0,
        backlogs_count: actualJiraState.backlogs?.length || 0,
        labels_count: actualJiraState.labels?.length || 0,
        statuses_count: actualJiraState.statuses?.length || 0,
        teams_count: actualJiraState.teams?.length || 0,
        comments_count: actualJiraState.comments?.length || 0,
        history_count: actualJiraState.history?.length || 0,
        workLogs_count: actualJiraState.workLogs?.length || 0,
        forms_count: actualJiraState.forms?.length || 0,
        customFields_count: actualJiraState.customFields?.length || 0,
        epics_count: actualJiraState.epics?.length || 0,
        currentUser: actualJiraState.currentUser?.name || 'none',
        has_uiState: !!(state.uiState)
      },
      ...result
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return NextResponse.json(
      {
        error: `Failed to sync state: ${errorMessage}`,
      },
      { status: 500 }
    );
  }
}

