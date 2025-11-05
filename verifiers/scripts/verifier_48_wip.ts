import { AppState, User, UserRole } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompare } from '../compare';
import { generateNextId } from '../../lib/utils/id';

/**
 * Verifier 48: Verifies addition of a member to a project via reducer
 */
export async function verifier_48(initialState: AppState, currentState: AppState): Promise<{ success: boolean; differenceReport?: string }> {
  const targetProject = initialState.jiraState.projects[0];
  const newMemberTemplate = initialState.jiraState.users[initialState.jiraState.users.length - 1] as User | undefined;
  if (!targetProject) {
    return { success: false, differenceReport: '❌ Verifier 48: No project found in initial state' };
  }
  if (!newMemberTemplate) {
    return { success: false, differenceReport: '❌ Verifier 48: Not enough users in initial state to add as a member' };
  }

  // Generate sequential user ID (USR-<n>) based on existing users and all project members
  const existingUserIds = (initialState.jiraState.users || []).map(u => String(u.id));
  const existingMemberIds = (initialState.jiraState.projects || []).flatMap(p => (p.members || []).map(m => String(m.id)));
  const nextUserId = generateNextId('USR', [...existingUserIds, ...existingMemberIds]);
  const member = {
    id: nextUserId,
    name: 'John Smith',
    email: 'john.smith@example.com',
    avatar: '/placeholder-user.jpg',
    initials: 'JS',
    role: UserRole.Member,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  let state = { ...initialState };

  // Open add people modal (UI parity)
  state = appReducer(state, { type: 'SET_MODAL_OPEN', payload: { modal: 'addPeople', isOpen: true } });

  // Add member to the first project
  state = appReducer(state, {
    type: 'ADD_MEMBER_TO_PROJECT',
    payload: { projectId: targetProject.id, member },
  });

  // Close modal
  state = appReducer(state, { type: 'SET_MODAL_OPEN', payload: { modal: 'addPeople', isOpen: false } });

  const [matching, report] = deepCompare(state, currentState);
  return { success: matching, differenceReport: report };
}

export const description = 'Add member to project';