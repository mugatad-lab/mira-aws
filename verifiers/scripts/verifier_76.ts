import { AppState, User, Project, Page, PageStatus } from '../../hooks/types';
import { appReducer } from '../../hooks/appReducer';
import { deepCompareIdsOnly } from '../compare';

/**
 * Verifier 76: Create a page with the title "Monitoring Dashboard" with template Project Requirement. 
 * Replace the title "Give this page a title" with "Monitoring Dashboard" and the description 
 * "Start writing your page content here. You can add tables, images, mentions, and more. Type / to see available options." 
 * with "Document owner: John Doe"
 * 
 * User flow:
 * 1. Select "requirements" template (Project Requirement)
 * 2. Create page with title "Monitoring Dashboard"
 * 3. Replace default content with "Document owner: John Doe"
 * 4. Return to boards view
 */
export async function verifier_76(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 76: Page Creation with Template Workflow');

    // Get required entities from initial state
    const currentUser = initialState.jiraState.users[0];
    if (!currentUser) {
        console.error('❌ No user found in initial state');
        return {
            success: false,
            differenceReport: 'No user found in initial state',
        };
    }

    const currentProject = initialState.uiState.currentProject;
    const currentBoard = initialState.uiState.currentBoard;
    if (!currentProject || !currentBoard) {
        console.error('❌ No current project or board found in initial state');
        return {
            success: false,
            differenceReport: 'No current project or board found in initial state',
        };
    }

    // Find John Doe for the document owner
    const johnDoe = initialState.jiraState.users.find(user => user.name === 'John Doe');
    if (!johnDoe) {
        console.error('❌ User "John Doe" not found in initial state');
        return {
            success: false,
            differenceReport: 'User "John Doe" not found in initial state',
        };
    }

    console.log('📋 Found required entities:', {
        currentUser: currentUser.name,
        project: currentProject.name,
        board: currentBoard.name,
        johnDoe: johnDoe.name,
    });

    // Simulate the sequence of actions using reducer actions
    let state = { ...initialState };

    // Step 1: Select "requirements" template (Project Requirement)
    console.log('🔄 Step 1: Selecting "requirements" template (Project Requirement)...');

    // The template selection is handled in the UI, but we need to ensure we're using the correct template
    const selectedTemplate = 'requirements'; // This corresponds to "Product requirements" template

    // Step 2: Create page with title "Monitoring Dashboard" and template
    console.log('🔄 Step 2: Creating page with title "Monitoring Dashboard"...');

    // Create the page with the requirements template
    const pageContent = '<p>Document owner: John Doe</p>'; // HTML content as the app would generate

    state = appReducer(state, {
        type: 'CREATE_PAGE',
        payload: {
            title: 'Monitoring Dashboard',
            content: pageContent,
            status: PageStatus.Draft,
            author: currentUser,
            project: currentProject,
            template: selectedTemplate,
        },
    });

    // Find the created page
    const createdPage = state.jiraState.pages.find(
        page => page.title === 'Monitoring Dashboard'
    );
    if (!createdPage) {
        console.error('❌ Created page not found');
        return {
            success: false,
            differenceReport: 'Created page not found after creation',
        };
    }

    // Step 3: Publish the page (change status from draft to published)
    console.log('🔄 Step 3: Publishing the page...');

    // Update the page status to published (like clicking the publish button in the app)
    state = appReducer(state, {
        type: 'UPDATE_PAGE',
        payload: {
            ...createdPage,
            status: PageStatus.Published,
            lastEditedBy: currentUser,
        },
    });

    // Step 4: Verify the page was created with correct content and template
    console.log('🔄 Step 4: Verifying page creation...');

    // Check if the page has the correct template tag
    if (!createdPage.tags || !createdPage.tags.includes(selectedTemplate)) {
        console.error('❌ Page was not created with the correct template tag');
        return {
            success: false,
            differenceReport: 'Page was not created with the correct template tag',
        };
    }

    // Check if the content was properly set
    if (createdPage.content !== pageContent) {
        console.error('❌ Page content was not set correctly');
        return {
            success: false,
            differenceReport: 'Page content was not set correctly',
        };
    }

    // Check if the title was properly set
    if (createdPage.title !== 'Monitoring Dashboard') {
        console.error('❌ Page title was not set correctly');
        return {
            success: false,
            differenceReport: 'Page title was not set correctly',
        };
    }

    // Check if the page status is published (after the UPDATE_PAGE action)
    const updatedPage = state.jiraState.pages.find(p => p.id === createdPage.id);
    if (!updatedPage || updatedPage.status !== PageStatus.Published) {
        console.error('❌ Page status was not set to published');
        return {
            success: false,
            differenceReport: 'Page status was not set to published',
        };
    }

    console.log('✅ Page created successfully with correct template and content');

    // Step 5: Simulate final delays and return to boards view
    console.log('🔄 Step 5: Simulating final delays and returning to boards view...');

    // Simulate toast delays (matching app behavior where toasts have delays) (client-side only)
    if (typeof window !== 'undefined') {
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // Get final state for logging
    const finalPage = state.jiraState.pages.find(p => p.id === createdPage.id);
    const pagesWithRequirementsTemplate = state.jiraState.pages.filter(p =>
        p.tags && p.tags.includes('requirements')
    );
    const publishedPages = state.jiraState.pages.filter(p => p.status === PageStatus.Published);

    console.log('📊 Final state:', {
        pageTitle: finalPage?.title,
        pageContent: finalPage?.content,
        pageTemplate: finalPage?.template,
        pageTags: finalPage?.tags,
        pageStatus: finalPage?.status,
        pageAuthor: finalPage?.author?.name,
        pageProject: finalPage?.projectId,
        totalPagesWithRequirementsTemplate: pagesWithRequirementsTemplate.length,
        totalPublishedPages: publishedPages.length,
    });

    console.log('🔍 Starting state comparison...');

    // Compare the resulting state with the current state
    const [matching, report] = deepCompareIdsOnly(state, currentState);

    if (!matching) {
        console.log('❌ States do not match. Difference report:');
        console.log(report);
    } else {
        console.log('✅ States match successfully! Page creation with template workflow completed correctly.');
    }

    return {
        success: matching,
        differenceReport: matching ? undefined : report,
    };
}

export const description = 'Create a page with the title "Monitoring Dashboard" with template Project Requirement. Replace the title "Give this page a title" with "Monitoring Dashboard" and the description "Start writing your page content here. You can add tables, images, mentions, and more. Type / to see available options." with "Document owner: John Doe"';
