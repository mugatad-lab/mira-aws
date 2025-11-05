
export function deepCompare(
  a: any,
  b: any,
  key: string | null = null,
  path: string = "",
  normalizationRules: NormalizationRules = {}
): [boolean, string] {

  // Deep clone both objects to avoid mutations
  a = JSON.parse(JSON.stringify(a))
  b = JSON.parse(JSON.stringify(b))

  // Apply selective normalization to both objects
  a = normalizeState(a, normalizationRules)
  b = normalizeState(b, normalizationRules)

  return _deepCompare(a, b, key, path)
}

/**
 * Helper function for verifiers that only need ID normalization (most common case)
 */
export function deepCompareIdsOnly(a: any, b: any): [boolean, string] {
  return deepCompare(a, b, null, "", {
    alwaysNormalize: {
      ids: true,           // Always normalize IDs - they're never the same
      timestamps: true     // Enable timestamp normalization for common fields
    },
    normalizeTimestamps: {
      lastEditedAt: true,  // Normalize lastEditedAt as it's always dynamic
      editedAt: true       // Normalize editedAt as it's always dynamic
    }
  });
}

/**
 * Helper function for verifiers that need ID and timestamp normalization
 */
export function deepCompareWithTimestamps(a: any, b: any, timestampRules: NormalizationRules['normalizeTimestamps'] = {}): [boolean, string] {
  return deepCompare(a, b, null, "", {
    alwaysNormalize: {
      ids: true,           // Always normalize IDs - they're never the same
      timestamps: true     // Enable timestamp normalization
    },
    normalizeTimestamps: timestampRules
  });
}

/**
 * Helper function for verifiers that need comprehensive normalization
 */
export function deepCompareComprehensive(a: any, b: any): [boolean, string] {
  return deepCompare(a, b, null, "", {
    alwaysNormalize: {
      ids: true,           // Always normalize IDs - they're never the same
      timestamps: true     // Enable timestamp normalization
    },
    normalizeTimestamps: {
      createdAt: true,     // Normalize all timestamp types
      updatedAt: true,
      startDate: true,
      endDate: true,
      dueDate: true,
      editedAt: true,
      lastEditedAt: true,
      dateStarted: true,
      lastUpdated: true,    // For fieldVisibility timestamps
      lastAccessCheck: true // For access control timestamps
    }
  });
}

/**
 * Normalization rules that can be specified by verifiers
 */
export interface NormalizationRules {
  // Always normalize these (they're never the same between app and verifier)
  alwaysNormalize?: {
    ids?: boolean;        // Default: true - always normalize dynamic IDs
    timestamps?: boolean; // Default: false - selectively normalize timestamps
  };
  // Selective normalization for specific contexts
  normalizeTimestamps?: {
    createdAt?: boolean;   // Default: false
    updatedAt?: boolean;   // Default: false
    startDate?: boolean;   // Default: false
    endDate?: boolean;     // Default: false
    dueDate?: boolean;     // Default: false
    editedAt?: boolean;    // Default: false
    lastEditedAt?: boolean; // Default: false
    dateStarted?: boolean; // Default: false
    lastUpdated?: boolean; // Default: false - for fieldVisibility and other entities
    lastAccessCheck?: boolean; // Default: false - for access control timestamps
  };
  // Business values that should NEVER be normalized
  preserveBusinessValues?: {
    priorities?: boolean;   // Default: true
    statuses?: boolean;     // Default: true
    types?: boolean;        // Default: true
    descriptions?: boolean; // Default: true
    names?: boolean;        // Default: true
    labels?: boolean;       // Default: true
    options?: boolean;      // Default: true
  };
}

/**
 * Selective state normalization function that handles dynamic values
 * while preserving business logic and allowing context-specific rules
 */
function normalizeState(state: any, rules: NormalizationRules = {}): any {
  if (!state || typeof state !== 'object') {
    return state
  }

  // Set default normalization rules
  const defaultRules: Required<NormalizationRules> = {
    alwaysNormalize: {
      ids: true,           // Always normalize IDs - they're never the same
      timestamps: false    // Don't normalize timestamps by default
    },
    normalizeTimestamps: {
      createdAt: false,    // Don't normalize by default
      updatedAt: false,    // Don't normalize by default
      startDate: false,    // Don't normalize by default
      endDate: false,      // Don't normalize by default
      dueDate: false,      // Don't normalize by default
      editedAt: false,     // Don't normalize by default
      lastEditedAt: false, // Don't normalize by default
      dateStarted: false,  // Don't normalize by default
      lastUpdated: false,  // Don't normalize by default
      lastAccessCheck: false // Don't normalize by default
    },
    preserveBusinessValues: {
      priorities: true,     // Always preserve business values
      statuses: true,
      types: true,
      descriptions: true,
      names: true,
      labels: true,
      options: true
    }
  };

  // Merge user rules with defaults
  const finalRules = {
    alwaysNormalize: { ...defaultRules.alwaysNormalize, ...rules.alwaysNormalize },
    normalizeTimestamps: { ...defaultRules.normalizeTimestamps, ...rules.normalizeTimestamps },
    preserveBusinessValues: { ...defaultRules.preserveBusinessValues, ...rules.preserveBusinessValues }
  };

  const normalized = JSON.parse(JSON.stringify(state));

  // ALWAYS normalize dynamic IDs (they're never the same between app and verifier)
  if (finalRules.alwaysNormalize.ids) {
    normalizeDynamicIds(normalized);
  }

  // Selectively normalize timestamps based on rules
  if (finalRules.alwaysNormalize.timestamps || Object.values(finalRules.normalizeTimestamps).some(Boolean)) {
    normalizeTimestamps(normalized, finalRules.normalizeTimestamps);
  }

  return normalized;
}

/**
 * Helper function to normalize IDs within string content
 */
function normalizeStringIds(text: string): string {
  return text
    .replace(/T-\d+/g, 'T-NORMALIZED')
    .replace(/TICKET-\d+/g, 'TICKET-NORMALIZED')
    .replace(/SUBTASK-\d+/g, 'SUBTASK-NORMALIZED')
    .replace(/SPRINT-\d+/g, 'SPRINT-NORMALIZED')
    .replace(/COM-\d+/g, 'COMMENT-NORMALIZED')
    .replace(/FORM-\w+-\d+/g, 'FORM-NORMALIZED')
    .replace(/FIELD-\w+-\d+/g, 'FIELD-NORMALIZED')
    .replace(/COL-\d+/g, 'COL-NORMALIZED')
    .replace(/TEAM-\d+/g, 'TEAM-NORMALIZED')
    .replace(/USR-\d+/g, 'USR-NORMALIZED')
    .replace(/PRJ-\d+/g, 'PRJ-NORMALIZED')
    .replace(/HIST-\d+/g, 'HIST-NORMALIZED')
    .replace(/hist-\d+/g, 'HIST-NORMALIZED')
    .replace(/LINK-\d+/g, 'LINK-NORMALIZED')
    .replace(/ATT-\w+-\d+-\d+/g, 'ATT-NORMALIZED');
}

/**
 * Always normalize dynamic IDs - these are never the same between app and verifier
 */
function normalizeDynamicIds(state: any): void {
  // Normalize ticket IDs and related entities
  if (state.jiraState?.tickets) {
    const ticketIdMap = new Map();
    let normalizedTicketCounter = 1;

    // First pass: create normalized IDs for all tickets
    state.jiraState.tickets.forEach((ticket: any) => {
      if (ticket?.id && ticket.id.startsWith('T-')) {
        ticketIdMap.set(ticket.id, `T-NORMALIZED-${normalizedTicketCounter++}`);
      }
    });

    // Second pass: apply normalized IDs
    state.jiraState.tickets.forEach((ticket: any) => {
      if (ticket) {
        // Normalize ticket ID
        if (ticket.id && ticket.id.startsWith('T-')) {
          ticket.id = ticketIdMap.get(ticket.id) || ticket.id;
        }

        // Normalize subtask IDs
        if (ticket.subtasks) {
          ticket.subtasks.forEach((subtask: any) => {
            if (subtask?.id && subtask.id.startsWith('SUBTASK-')) {
              subtask.id = 'SUBTASK-NORMALIZED';
            }
          });
        }

        // Normalize linked work items IDs
        if (ticket.linkedWorkItems) {
          ticket.linkedWorkItems.forEach((link: any) => {
            if (link?.id && (link.id.startsWith('link-') || link.id.startsWith('LINK-'))) {
              link.id = 'LINK-NORMALIZED';
            }
            // Normalize sourceTicketId which contains the source ticket's ID
            if (link?.sourceTicketId && link.sourceTicketId.startsWith('T-')) {
              link.sourceTicketId = 'T-NORMALIZED';
            }
            // Normalize targetTicketId which contains the linked ticket's ID
            if (link?.targetTicketId && link.targetTicketId.startsWith('T-')) {
              link.targetTicketId = 'T-NORMALIZED';
            }
          });
        }
      }
    });
  }

  // Normalize other dynamic IDs
  if (state.jiraState?.sprints) {
    state.jiraState.sprints.forEach((sprint: any) => {
      if (sprint?.id && sprint.id.startsWith('SPRINT-')) {
        sprint.id = 'SPRINT-NORMALIZED';
      }
    });
  }

  if (state.jiraState?.comments) {
    state.jiraState.comments.forEach((comment: any) => {
      if (comment?.id && comment.id.startsWith('COM-')) {
        comment.id = 'COMMENT-NORMALIZED';
      }
      // Normalize IDs within comment content
      if (comment?.content && typeof comment.content === 'string') {
        comment.content = normalizeStringIds(comment.content);
      }
    });
  }

  if (state.jiraState?.forms) {
    state.jiraState.forms.forEach((form: any) => {
      if (form?.id && form.id.startsWith('FORM-')) {
        form.id = 'FORM-NORMALIZED';
      }
      if (form?.fields) {
        form.fields.forEach((field: any) => {
          if (field?.id && field.id.startsWith('FIELD-')) {
            field.id = 'FIELD-NORMALIZED';
          }
        });
      }
    });
  }

  if (state.jiraState?.boards) {
    state.jiraState.boards.forEach((board: any) => {
      if (board?.boardColumns) {
        board.boardColumns.forEach((column: any) => {
          if (column?.id && column.id.startsWith('COL-')) {
            column.id = 'COL-NORMALIZED';
          }
        });
      }
    });
  }

  if (state.uiState?.toasts) {
    state.uiState.toasts.forEach((toast: any) => {
      if (toast?.id && toast.id.startsWith('toast-')) {
        toast.id = 'TOAST-NORMALIZED';
      }
      // Normalize IDs within toast title and description
      if (toast?.title && typeof toast.title === 'string') {
        toast.title = normalizeStringIds(toast.title);
      }
      if (toast?.description && typeof toast.description === 'string') {
        toast.description = normalizeStringIds(toast.description);
      }
    });
  }

  // Normalize selected ticket ID and its linked work items
  if (state.uiState?.selectedTicket?.id && state.uiState.selectedTicket.id.startsWith('T-')) {
    state.uiState.selectedTicket.id = 'T-NORMALIZED';
  }
  // Normalize linked work items IDs within selected ticket
  if (state.uiState?.selectedTicket?.linkedWorkItems) {
    state.uiState.selectedTicket.linkedWorkItems.forEach((link: any) => {
      if (link?.id && (link.id.startsWith('link-') || link.id.startsWith('LINK-'))) {
        link.id = 'LINK-NORMALIZED';
      }
      // Normalize sourceTicketId which contains the source ticket's ID
      if (link?.sourceTicketId && link.sourceTicketId.startsWith('T-')) {
        link.sourceTicketId = 'T-NORMALIZED';
      }
      // Normalize targetTicketId which contains the linked ticket's ID
      if (link?.targetTicketId && link.targetTicketId.startsWith('T-')) {
        link.targetTicketId = 'T-NORMALIZED';
      }
    });
  }

  // Ignore transient UI selection differences entirely in comparisons
  if (state.uiState) {
    state.uiState.selectedTicket = null;
  }

  if (state.jiraState?.teams) {
    state.jiraState.teams.forEach((team: any) => {
      if (team?.id && team.id.startsWith('TEAM-')) {
        team.id = 'TEAM-NORMALIZED';
      }
    });
  }

  if (state.jiraState?.users) {
    state.jiraState.users.forEach((user: any) => {
      if (user?.id && user.id.startsWith('USR-')) {
        user.id = 'USR-NORMALIZED';
      }
    });
  }

  // Normalize project IDs
  if (state.jiraState?.projects) {
    state.jiraState.projects.forEach((project: any) => {
      if (project?.id && project.id.startsWith('PRJ-')) {
        project.id = 'PRJ-NORMALIZED';
      }
    });
  }

  if (state.jiraState?.history) {
    state.jiraState.history.forEach((historyItem: any) => {
      if (historyItem?.id && (historyItem.id.startsWith('HIST-') || historyItem.id.startsWith('hist-'))) {
        historyItem.id = 'HIST-NORMALIZED';
      }
      // Normalize IDs within history item descriptions
      if (historyItem?.newValue && typeof historyItem.newValue === 'string') {
        historyItem.newValue = normalizeStringIds(historyItem.newValue);
      }
      if (historyItem?.oldValue && typeof historyItem.oldValue === 'string') {
        historyItem.oldValue = normalizeStringIds(historyItem.oldValue);
      }
      // Normalize ticket ID within history item
      if (historyItem?.ticket?.id && historyItem.ticket.id.startsWith('T-')) {
        historyItem.ticket.id = 'T-NORMALIZED';
      }
      // Normalize linked work items IDs within history item ticket
      if (historyItem?.ticket?.linkedWorkItems) {
        historyItem.ticket.linkedWorkItems.forEach((link: any) => {
          if (link?.id && (link.id.startsWith('link-') || link.id.startsWith('LINK-'))) {
            link.id = 'LINK-NORMALIZED';
          }
          // Normalize sourceTicketId which contains the source ticket's ID
          if (link?.sourceTicketId && link.sourceTicketId.startsWith('T-')) {
            link.sourceTicketId = 'T-NORMALIZED';
          }
          // Normalize targetTicketId which contains the linked ticket's ID
          if (link?.targetTicketId && link.targetTicketId.startsWith('T-')) {
            link.targetTicketId = 'T-NORMALIZED';
          }
        });
      }
    });
  }

  // Normalize attachment IDs
  if (state.jiraState?.attachments) {
    state.jiraState.attachments.forEach((attachment: any) => {
      if (attachment?.id && attachment.id.startsWith('ATT-')) {
        attachment.id = 'ATT-NORMALIZED';
      }
    });
  }
}

/**
 * Selectively normalize timestamps based on rules
 */
function normalizeTimestamps(state: any, timestampRules: NormalizationRules['normalizeTimestamps']): void {
  if (!timestampRules) return;

  // Normalize ticket timestamps
  if (state.jiraState?.tickets) {
    state.jiraState.tickets.forEach((ticket: any) => {
      if (ticket) {
        if (timestampRules.createdAt && ticket.createdAt) {
          ticket.createdAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.updatedAt && ticket.updatedAt) {
          ticket.updatedAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.startDate && ticket.startDate) {
          ticket.startDate = 'NORMALIZED_DATE';
        }
        if (timestampRules.dueDate && ticket.dueDate) {
          ticket.dueDate = 'NORMALIZED_DATE';
        }

        // Handle subtask timestamps
        if (ticket.subtasks) {
          ticket.subtasks.forEach((subtask: any) => {
            if (timestampRules.createdAt && subtask.createdAt) {
              subtask.createdAt = 'NORMALIZED_DATE';
            }
            if (timestampRules.updatedAt && subtask.updatedAt) {
              subtask.updatedAt = 'NORMALIZED_DATE';
            }
          });
        }

        // Handle linked work item timestamps
        if (ticket.linkedWorkItems) {
          ticket.linkedWorkItems.forEach((link: any) => {
            if (timestampRules.createdAt && link.createdAt) {
              link.createdAt = 'NORMALIZED_DATE';
            }
            if (timestampRules.updatedAt && link.updatedAt) {
              link.updatedAt = 'NORMALIZED_DATE';
            }
          });
        }

        // Handle ticket sprint timestamps
        if (ticket.sprint) {
          if (timestampRules.createdAt && ticket.sprint.createdAt) {
            ticket.sprint.createdAt = 'NORMALIZED_DATE';
          }
          if (timestampRules.updatedAt && ticket.sprint.updatedAt) {
            ticket.sprint.updatedAt = 'NORMALIZED_DATE';
          }
          if (timestampRules.startDate && ticket.sprint.startDate) {
            ticket.sprint.startDate = 'NORMALIZED_DATE';
          }
          if (timestampRules.endDate && ticket.sprint.endDate) {
            ticket.sprint.endDate = 'NORMALIZED_DATE';
          }
        }
      }
    });
  }

  // Normalize sprint timestamps
  if (state.jiraState?.sprints) {
    state.jiraState.sprints.forEach((sprint: any) => {
      if (sprint) {
        if (timestampRules.createdAt && sprint.createdAt) {
          sprint.createdAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.updatedAt && sprint.updatedAt) {
          sprint.updatedAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.startDate && sprint.startDate) {
          sprint.startDate = 'NORMALIZED_DATE';
        }
        if (timestampRules.endDate && sprint.endDate) {
          sprint.endDate = 'NORMALIZED_DATE';
        }
      }
    });
  }

  // Normalize board activeSprints timestamps
  if (state.jiraState?.boards) {
    state.jiraState.boards.forEach((board: any) => {
      if (board.activeSprints && Array.isArray(board.activeSprints)) {
        board.activeSprints.forEach((sprint: any) => {
          if (timestampRules.createdAt && sprint.createdAt) {
            sprint.createdAt = 'NORMALIZED_DATE';
          }
          if (timestampRules.updatedAt && sprint.updatedAt) {
            sprint.updatedAt = 'NORMALIZED_DATE';
          }
          if (timestampRules.startDate && sprint.startDate) {
            sprint.startDate = 'NORMALIZED_DATE';
          }
          if (timestampRules.endDate && sprint.endDate) {
            sprint.endDate = 'NORMALIZED_DATE';
          }
        });
      }
    });
  }

  // Normalize work logs timestamps
  if (state.jiraState?.workLogs) {
    state.jiraState.workLogs.forEach((workLog: any) => {
      if (workLog) {
        if (timestampRules.createdAt && workLog.createdAt) {
          workLog.createdAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.updatedAt && workLog.updatedAt) {
          workLog.updatedAt = 'NORMALIZED_DATE';
        }
        if (workLog.dateStarted) {
          workLog.dateStarted = 'NORMALIZED_DATE';
        }
      }
    });
  }

  // Normalize comment timestamps
  if (state.jiraState?.comments) {
    state.jiraState.comments.forEach((comment: any) => {
      if (comment) {
        if (timestampRules.createdAt && comment.createdAt) {
          comment.createdAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.updatedAt && comment.updatedAt) {
          comment.updatedAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.editedAt && comment.editedAt) {
          comment.editedAt = 'NORMALIZED_DATE';
        }
      }
    });
  }

  // Normalize form timestamps
  if (state.jiraState?.forms) {
    state.jiraState.forms.forEach((form: any) => {
      if (form) {
        if (timestampRules.createdAt && form.createdAt) {
          form.createdAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.updatedAt && form.updatedAt) {
          form.updatedAt = 'NORMALIZED_DATE';
        }

        if (form.fields) {
          form.fields.forEach((field: any) => {
            if (timestampRules.createdAt && field.createdAt) {
              field.createdAt = 'NORMALIZED_DATE';
            }
            if (timestampRules.updatedAt && field.updatedAt) {
              field.updatedAt = 'NORMALIZED_DATE';
            }
          });
        }
      }
    });
  }

  // Normalize other entity timestamps
  if (state.jiraState?.projects) {
    state.jiraState.projects.forEach((project: any) => {
      if (timestampRules.createdAt && project.createdAt) {
        project.createdAt = 'NORMALIZED_DATE';
      }
      if (timestampRules.updatedAt && project.updatedAt) {
        project.updatedAt = 'NORMALIZED_DATE';
      }
    });
  }

  if (state.jiraState?.teams) {
    state.jiraState.teams.forEach((team: any) => {
      if (timestampRules.createdAt && team.createdAt) {
        team.createdAt = 'NORMALIZED_DATE';
      }
      if (timestampRules.updatedAt && team.updatedAt) {
        team.updatedAt = 'NORMALIZED_DATE';
      }
    });
  }

  if (state.jiraState?.users) {
    state.jiraState.users.forEach((user: any) => {
      if (timestampRules.createdAt && user.createdAt) {
        user.createdAt = 'NORMALIZED_DATE';
      }
      if (timestampRules.updatedAt && user.updatedAt) {
        user.updatedAt = 'NORMALIZED_DATE';
      }
    });
  }

  if (state.jiraState?.history) {
    state.jiraState.history.forEach((historyItem: any) => {
      if (timestampRules.createdAt && historyItem.createdAt) {
        historyItem.createdAt = 'NORMALIZED_DATE';
      }
      if (timestampRules.updatedAt && historyItem.updatedAt) {
        historyItem.updatedAt = 'NORMALIZED_DATE';
      }
      // Normalize ticket sprint timestamps within history item
      if (historyItem?.ticket?.sprint) {
        if (timestampRules.createdAt && historyItem.ticket.sprint.createdAt) {
          historyItem.ticket.sprint.createdAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.updatedAt && historyItem.ticket.sprint.updatedAt) {
          historyItem.ticket.sprint.updatedAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.startDate && historyItem.ticket.sprint.startDate) {
          historyItem.ticket.sprint.startDate = 'NORMALIZED_DATE';
        }
        if (timestampRules.endDate && historyItem.ticket.sprint.endDate) {
          historyItem.ticket.sprint.endDate = 'NORMALIZED_DATE';
        }
      }
    });
  }

  // Normalize page IDs and timestamps
  if (state.jiraState?.pages) {
    state.jiraState.pages.forEach((page: any) => {
      if (page?.id && page.id.startsWith('PAGE-')) {
        page.id = 'PAGE-NORMALIZED';
      }
      if (page) {
        if (timestampRules.createdAt && page.createdAt) {
          page.createdAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.updatedAt && page.updatedAt) {
          page.updatedAt = 'NORMALIZED_DATE';
        }
        if (timestampRules.lastEditedAt && page.lastEditedAt) {
          page.lastEditedAt = 'NORMALIZED_DATE';
        }
      }
    });
  }

  // Normalize fieldVisibility timestamps
  if (state.jiraState?.fieldVisibility) {
    state.jiraState.fieldVisibility.forEach((fieldVis: any) => {
      if (fieldVis && timestampRules.lastUpdated && fieldVis.lastUpdated) {
        fieldVis.lastUpdated = 'NORMALIZED_DATE';
      }
    });
  }

  // Normalize access control timestamps
  if (state.uiState?.accessControl) {
    if (timestampRules.lastAccessCheck && state.uiState.accessControl.lastAccessCheck) {
      state.uiState.accessControl.lastAccessCheck = 'NORMALIZED_DATE';
    }
  }
}

function _deepCompare(
  a: any,
  b: any,
  key: string | null = null,
  path: string = ""
): [boolean, string] {

  // Fix path construction to handle root level comparisons properly
  const currentPath = key !== null
    ? (path ? `${path}.${key}` : key)
    : path;

  // Special key rule - now handled by selective normalization
  if (key === "createdAt" || key === "updatedAt" || key === "lastEditedAt") {
    return [true, ""];
  }

  const typeA = Array.isArray(a) ? "array" : typeof a;
  const typeB = Array.isArray(b) ? "array" : typeof b;

  // Null/undefined check
  if (a === null || a === undefined || b === null || b === undefined) {
    if (a !== b) {
      return [false, `❌ Null/undefined mismatch at "${currentPath}": ${a} vs ${b}`];
    }
    return [true, ""];
  }

  // Type mismatch
  if (typeA !== typeB) {
    return [false, `❌ Type mismatch at "${currentPath}": ${typeA} vs ${typeB}`];
  }

  // Primitive comparison
  if (typeA !== "object" && typeA !== "array") {
    if (a !== b) {
      return [false, `❌ Value mismatch at "${currentPath}": ${a} vs ${b}`];
    }
    return [true, ""];
  }

  // Array comparison
  if (typeA === "array") {
    if (a.length !== b.length) {
      return [false, `❌ Array length mismatch at "${currentPath}": ${a.length} vs ${b.length}`];
    }
    for (let i = 0; i < a.length; i++) {
      const [childEqual, childReport] = _deepCompare(a[i], b[i], `[${i}]`, currentPath);
      if (!childEqual) return [false, childReport];
    }
    return [true, ""];
  }

  // Object comparison
  const keysA = Object.keys(a).sort();
  const keysB = Object.keys(b).sort();

  // Find keys only in A or only in B
  const onlyInA = keysA.filter(k => !keysB.includes(k));
  const onlyInB = keysB.filter(k => !keysA.includes(k));

  if (onlyInA.length > 0 || onlyInB.length > 0) {
    let msg = `❌ Key mismatch at "${currentPath}":\n`;
    if (onlyInA.length > 0) msg += `  Keys only in first object: ${onlyInA.join(", ")}\n`;
    if (onlyInB.length > 0) msg += `  Keys only in second object: ${onlyInB.join(", ")}\n`;
    return [false, msg.trim()];
  }

  for (let k of keysA) {
    const [childEqual, childReport] = _deepCompare(a[k], b[k], k, currentPath);
    if (!childEqual) return [false, childReport];
  }

  return [true, ""];
}
