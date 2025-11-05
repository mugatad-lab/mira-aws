import { AppState, User, Project, UserRole } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 85: Create a new project "Monitoring Dashboard", Add new member "Emily Carter" with role "Member" 
 * to the project "Management Tool" and Remove "Jane Smith" from project "Management Tool"
 * 
 * User flow:
 * 1. Create new project "Monitoring Dashboard"
 * 2. Set the newly created project as current project
 * 3. Add Emily Carter as member to "Monitoring Dashboard" project
 * 4. Remove Jane Smith from "Management Tool" project
 * 5. Return to boards view
 */
export async function verifier_85(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 85: Project Creation and Member Management Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    // Find Emily Carter for adding as member
    const emilyCarter = initialState.jiraState.users.find(user => user.name === 'Emily Carter');
    if (!emilyCarter) {
        console.error('❌ User "Emily Carter" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Emily Carter" not found in initial state',
        };
    }

    // Find Jane Smith for removal
    const janeSmith = initialState.jiraState.users.find(user => user.name === 'Jane Smith');
    if (!janeSmith) {
        console.error('❌ User "Jane Smith" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "Jane Smith" not found in initial state',
        };
    }

    // Find the "Management Tool" project
    const managementToolProject = initialState.jiraState.projects.find(
        project => project.name === 'Management Tool'
    );
    if (!managementToolProject) {
        console.error('❌ Project "Management Tool" not found in initial state');
        return {
            success: false,
            differenceReport: 'Project "Management Tool" not found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        emilyCarter: emilyCarter.name,
        janeSmith: janeSmith.name,
        managementToolProject: managementToolProject.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Ensure proper access control setup by setting current project
    // This will trigger access control check with the fixed system
    const currentProject = initialState.uiState.currentProject || initialState.jiraState.projects[0];
    if (currentProject) {
        console.log('🔄 Setting up access control for current project...');
        const accessUser = initialState.jiraState.users[0];
        if (accessUser) {
            state = appReducer(state, {
                type: 'SET_USER_ROLE_FOR_PROJECT',
                payload: { projectId: currentProject.id, role: accessUser.role }
            });
        }
    }

    // Step 1: Create new project "Monitoring Dashboard"
    console.log('🔄 Step 1: Creating new project "Monitoring Dashboard"...');
    state = appReducer(state, {
        type: 'CREATE_PROJECT',
        payload: {
            name: 'Monitoring Dashboard',
            key: 'MD',
            description: '',
            lead: currentUser,
            members: [currentUser],
        },
    });

    // Find the created project
    const createdProject = state.jiraState.projects.find(
        project => project.name === 'Monitoring Dashboard'
    );
    if (!createdProject) {
        console.error('❌ Created project not found');
        return {
            success: false,
            differenceReport: 'Created project not found after creation',
        };
    }

    // Set access for the newly created project
    const accessUser2 = initialState.jiraState.users[0];
    if (accessUser2) {
        state = appReducer(state, {
            type: 'SET_USER_ROLE_FOR_PROJECT',
            payload: { projectId: createdProject.id, role: accessUser2.role },
        });
    }

    // Step 3: Add Emily Carter as member to the newly created "Monitoring Dashboard" project
    console.log('🔄 Step 3: Adding Emily Carter as member to "Monitoring Dashboard" project...');
    state = appReducer(state, {
        type: 'ADD_MEMBER_TO_PROJECT',
        payload: {
            projectId: createdProject.id,
            member: {
                ...emilyCarter,
                role: UserRole.Member,
            },
        },
    });

    // Step 4: Remove Jane Smith from "Management Tool" project
    console.log('🔄 Step 4: Removing Jane Smith from "Management Tool" project...');
    state = appReducer(state, {
        type: 'REMOVE_MEMBER_FROM_PROJECT',
        payload: {
            projectId: managementToolProject.id,
            memberId: janeSmith.id,
        },
    });

    const managementToolProjectAfterRemoval = state.jiraState.projects.find(
        project => project.name === 'Management Tool'
    );

    if (managementToolProjectAfterRemoval) {
        const accessUser3 = initialState.jiraState.users[0];
        if (accessUser3) {
            state = appReducer(state, {
                type: 'SET_USER_ROLE_FOR_PROJECT',
                payload: { projectId: managementToolProjectAfterRemoval.id, role: accessUser3.role },
            });
        }
    }

    // Step 5: Simulate final delays and return to boards view
    console.log('🔄 Step 5: Simulating final delays and returning to boards view...');

    // Simulate toast delays (matching app behavior where toasts have delays) (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    

    // Get final state for logging
    const updatedManagementToolProject = state.jiraState.projects.find(p => p.id === managementToolProject.id);
    const monitoringDashboardProject = state.jiraState.projects.find(p => p.name === 'Monitoring Dashboard');

    console.log('📊 Final state:', {
        newProjectName: monitoringDashboardProject?.name,
        newProjectKey: monitoringDashboardProject?.key,
        newProjectMembers: monitoringDashboardProject?.members?.length || 0,
        emilyCarterInNewProject: monitoringDashboardProject?.members?.some(m => m.id === emilyCarter.id),
        managementToolMembers: updatedManagementToolProject?.members?.length || 0,
        janeSmithInManagementTool: updatedManagementToolProject?.members?.some(m => m.id === janeSmith.id),
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Project creation and member management workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a new project "Monitoring Dashboard", Add new member "Emily Carter" with role "Member" to the project "Management Tool" and Remove "Jane Smith" from project "Management Tool"';
