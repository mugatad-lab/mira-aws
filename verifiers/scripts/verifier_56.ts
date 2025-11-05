import { Ticket, TicketType, StatusCategory, TicketPriority, IssueLinkType, AppState, Team, Comment, HistoryAction, HistoryItem } from '../../hooks/types';
import { deepCompareComprehensive } from '../compare';

/**
 * Verifier 56: Search for the bug ticket "Internal Server Error in Vendor Pages", create a new related bug ticket "Update Database Port in Deployment Scripts", 
 * and link it to the first using link type "blocks" and issue key "TICKET-18". Change the priority level of both tickets to "Highest". 
 * Mention the "Frontend" team in the comment of both tickets to request QA review.
 * 
 * This verifier validates business outcomes flexibly to support multiple user paths:
 * - Search for vendor ticket → Create bug → Link → Change priorities → Add comments
 * - Create bug first → Search vendor → Link → Change priorities → Add comments  
 * - Search vendor → Change priority → Create bug with priority → Link → Add comments
 */
export async function verifier_56(
    initialState: AppState,
    currentState: AppState
): Promise<{ success: boolean; differenceReport?: string }> {
    console.log('🔄 Starting Verifier 56: Flexible Path Validation');

    // PHASE 1: BUSINESS OUTCOME VALIDATION (Flexible)
    console.log('📋 Phase 1: Validating business outcomes...');
    
    const vendorPagesTicket = currentState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Internal Server Error in Vendor Pages'
    );

    const databasePortTicket = currentState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Update Database Port in Deployment Scripts'
    );

    if (!vendorPagesTicket) {
        return {
            success: false,
            differenceReport: 'Business validation failed: Ticket "Internal Server Error in Vendor Pages" not found in current state',
        };
    }

    if (!databasePortTicket) {
        return {
            success: false,
            differenceReport: 'Business validation failed: Ticket "Update Database Port in Deployment Scripts" not found in current state',
        };
    }

    // Validate Emily Carter assignment
    const emilyCarter = currentState.jiraState.users.find(user => user.name === 'Emily Carter');
    if (!emilyCarter) {
        return {
            success: false,
            differenceReport: 'Business validation failed: Emily Carter user not found in current state',
        };
    }

    if (databasePortTicket.assignee?.id !== emilyCarter.id) {
        return {
            success: false,
            differenceReport: `Business validation failed: Database port ticket should be assigned to Emily Carter, but is assigned to ${databasePortTicket.assignee?.name || 'no one'}`,
        };
    }

    // Validate ticket properties
    if (databasePortTicket.type !== TicketType.Bug) {
        return {
            success: false,
            differenceReport: `Business validation failed: Database port ticket should be Bug type, but is ${databasePortTicket.type}`,
        };
    }

    if (vendorPagesTicket.priority !== TicketPriority.Highest) {
        return {
            success: false,
            differenceReport: `Business validation failed: Vendor pages ticket should have Highest priority, but has ${vendorPagesTicket.priority}`,
        };
    }

    if (databasePortTicket.priority !== TicketPriority.Highest) {
        return {
            success: false,
            differenceReport: `Business validation failed: Database port ticket should have Highest priority, but has ${databasePortTicket.priority}`,
        };
    }

    // Validate links
    const databasePortLinks = databasePortTicket.linkedWorkItems || [];
    const blocksLink = databasePortLinks.find(link => 
        link.type === IssueLinkType.Blocks && link.targetTicketId === vendorPagesTicket.id
    );

    if (!blocksLink) {
        return {
            success: false,
            differenceReport: `Business validation failed: Database port ticket should have a "blocks" link to vendor pages ticket`,
        };
    }

    const vendorPagesLinks = vendorPagesTicket.linkedWorkItems || [];
    const isBlockedByLink = vendorPagesLinks.find(link => 
        link.type === IssueLinkType.IsBlockedBy && link.targetTicketId === databasePortTicket.id
    );

    if (!isBlockedByLink) {
        return {
            success: false,
            differenceReport: `Business validation failed: Vendor pages ticket should have an "is blocked by" link to database port ticket`,
        };
    }

    // Validate comments with exact content match
    const allComments = currentState.jiraState.comments || [];
    
    const vendorPagesComments = allComments.filter(comment => comment.ticketId === vendorPagesTicket.id);
    const frontendMentionVendor = vendorPagesComments.some(comment => 
        comment.content.includes('@Frontend - please review these linked bugs for QA verification')
    );

    if (!frontendMentionVendor) {
        return {
            success: false,
            differenceReport: `Business validation failed: Vendor pages ticket should have a comment with "@Frontend - please review these linked bugs for QA verification"`,
        };
    }

    const databasePortComments = allComments.filter(comment => comment.ticketId === databasePortTicket.id);
    const frontendMentionDatabase = databasePortComments.some(comment => 
        comment.content.includes('@Frontend - please review these linked bugs for QA verification')
    );

    if (!frontendMentionDatabase) {
        return {
            success: false,
            differenceReport: `Business validation failed: Database port ticket should have a comment with "@Frontend - please review these linked bugs for QA verification"`,
        };
    }

    console.log('✅ Phase 1 complete: All business outcomes validated');

    // PHASE 2: FLEXIBLE STATE VALIDATION (Count-based)
    console.log('📋 Phase 2: Validating state changes...');

    // Find the original vendor pages ticket in initial state
    const originalVendorTicket = initialState.jiraState.tickets.find(
        (ticket: Ticket) => ticket.title === 'Internal Server Error in Vendor Pages'
    );

    if (!originalVendorTicket) {
        return {
            success: false,
            differenceReport: 'State validation failed: Original vendor pages ticket not found in initial state',
        };
    }

    // Validate that exactly 1 new ticket was created
    const initialTicketCount = initialState.jiraState.tickets.length;
    const currentTicketCount = currentState.jiraState.tickets.length;
    
    if (currentTicketCount !== initialTicketCount + 1) {
        return {
            success: false,
            differenceReport: `State validation failed: Expected exactly 1 new ticket, but found ${currentTicketCount - initialTicketCount} new tickets`,
        };
    }

    // Validate that exactly 2 new comments were added
    const initialCommentCount = initialState.jiraState.comments?.length || 0;
    const currentCommentCount = currentState.jiraState.comments?.length || 0;
    
    if (currentCommentCount !== initialCommentCount + 2) {
        return {
            success: false,
            differenceReport: `State validation failed: Expected exactly 2 new comments, but found ${currentCommentCount - initialCommentCount} new comments`,
        };
    }

    // Validate that only the vendor ticket and new bug ticket exist with changes
    // Check that no other tickets were modified
    const otherTickets = currentState.jiraState.tickets.filter(ticket => 
        ticket.id !== vendorPagesTicket.id && ticket.id !== databasePortTicket.id
    );

    const originalOtherTickets = initialState.jiraState.tickets.filter(ticket => 
        ticket.id !== originalVendorTicket.id
    );

    // Simple check: other tickets shouldn't have different updateAt times (indicating modifications)
    for (const currentTicket of otherTickets) {
        const originalTicket = originalOtherTickets.find(t => t.id === currentTicket.id);
        if (originalTicket) {
            // Only check critical properties that shouldn't change
            if (currentTicket.title !== originalTicket.title ||
                currentTicket.priority !== originalTicket.priority ||
                currentTicket.status !== originalTicket.status ||
                currentTicket.assignee?.id !== originalTicket.assignee?.id) {
                return {
                    success: false,
                    differenceReport: `State validation failed: Unrelated ticket "${currentTicket.title}" was modified unexpectedly`,
                };
            }
        }
    }

    // Validate that vendor ticket has expected changes only
    // Allow: priority change, linkedWorkItems change, updatedAt change
    // Check that critical properties didn't change
    const criticalProps = ['id', 'title', 'description', 'type', 'status', 'assignee', 'reporter', 'projectId', 'boardId'];
    
    for (const prop of criticalProps) {
        const vendorValue = vendorPagesTicket[prop as keyof Ticket];
        const originalValue = originalVendorTicket[prop as keyof Ticket];
        
        if (JSON.stringify(vendorValue) !== JSON.stringify(originalValue)) {
            return {
                success: false,
                differenceReport: `State validation failed: Vendor pages ticket property "${prop}" was changed unexpectedly`,
            };
        }
    }

    // Validate new bug ticket is in the correct project/board
    const currentProject = initialState.uiState.currentProject;
    const currentBoard = initialState.uiState.currentBoard;

    if (!currentProject || !currentBoard) {
        return {
            success: false,
            differenceReport: 'State validation failed: Missing project or board in initial state',
        };
    }

    if (databasePortTicket.projectId !== currentProject.id) {
        return {
            success: false,
            differenceReport: `State validation failed: New bug ticket should be in project ${currentProject.name}, but is in different project`,
        };
    }

    if (databasePortTicket.boardId !== currentBoard.id) {
        return {
            success: false,
            differenceReport: `State validation failed: New bug ticket should be in board ${currentBoard.name}, but is in different board`,
        };
    }

    console.log('✅ Phase 2 complete: State changes validated');

    console.log('✅ Verifier 56 completed successfully - all paths supported!');
    console.log('📊 Final validation summary:', {
        vendorPagesTicket: {
            id: vendorPagesTicket.id,
            title: vendorPagesTicket.title,
            priority: vendorPagesTicket.priority,
            linkedWorkItems: vendorPagesTicket.linkedWorkItems?.length || 0,
            hasComments: vendorPagesComments.length > 0,
        },
        databasePortTicket: {
            id: databasePortTicket.id,
            title: databasePortTicket.title,
            type: databasePortTicket.type,
            priority: databasePortTicket.priority,
            assignee: databasePortTicket.assignee?.name,
            linkedWorkItems: databasePortTicket.linkedWorkItems?.length || 0,
            hasComments: databasePortComments.length > 0,
        },
        stateChanges: {
            newTicketsCreated: currentTicketCount - initialTicketCount,
            newCommentsAdded: currentCommentCount - initialCommentCount,
            otherTicketsModified: 0,
        }
    });

    return {
        success: true,
        differenceReport: undefined,
    };
}

export const description = 'Search for the bug ticket "Internal Server Error in Vendor Pages", create a new related bug ticket "Update Database Port in Deployment Scripts" assigned to Emily Carter, and link it to the first using link type "blocks" and issue key "TICKET-18". Change the priority level of both tickets to "Highest". Mention the "Frontend" team in the comment of both tickets to request QA review as "@Frontend - please review these linked bugs for QA verification" - with the bug ticket "Internal Server Error in Vendor Pages" first.';
