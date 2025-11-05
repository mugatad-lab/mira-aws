// Jira's spacing system based on 8px base unit
export const jiraSpacing = {
  // Base spacing units (8px grid)
  0: '0px',
  1: '4px',   // 0.5 * 8px
  2: '8px',   // 1 * 8px
  3: '12px',  // 1.5 * 8px
  4: '16px',  // 2 * 8px
  5: '20px',  // 2.5 * 8px
  6: '24px',  // 3 * 8px
  7: '28px',  // 3.5 * 8px
  8: '32px',  // 4 * 8px
  9: '36px',  // 4.5 * 8px
  10: '40px', // 5 * 8px
  12: '48px', // 6 * 8px
  14: '56px', // 7 * 8px
  16: '64px', // 8 * 8px
  20: '80px', // 10 * 8px
  24: '96px', // 12 * 8px
  28: '112px', // 14 * 8px
  32: '128px', // 16 * 8px
  40: '160px', // 20 * 8px
  48: '192px', // 24 * 8px
  56: '224px', // 28 * 8px
  64: '256px', // 32 * 8px
};

// Spacing utilities for common patterns
export const spacing = {
  // Component spacing
  component: {
    xs: jiraSpacing[1],    // 4px
    sm: jiraSpacing[2],    // 8px
    md: jiraSpacing[3],    // 12px
    lg: jiraSpacing[4],    // 16px
    xl: jiraSpacing[6],    // 24px
    '2xl': jiraSpacing[8], // 32px
  },

  // Layout spacing
  layout: {
    xs: jiraSpacing[2],    // 8px
    sm: jiraSpacing[4],    // 16px
    md: jiraSpacing[6],    // 24px
    lg: jiraSpacing[8],    // 32px
    xl: jiraSpacing[12],   // 48px
    '2xl': jiraSpacing[16], // 64px
  },

  // Section spacing
  section: {
    sm: jiraSpacing[6],    // 24px
    md: jiraSpacing[8],    // 32px
    lg: jiraSpacing[12],   // 48px
    xl: jiraSpacing[16],   // 64px
  },

  // Padding patterns
  padding: {
    xs: jiraSpacing[1],    // 4px
    sm: jiraSpacing[2],    // 8px
    md: jiraSpacing[3],    // 12px
    lg: jiraSpacing[4],    // 16px
    xl: jiraSpacing[6],    // 24px
  },

  // Margin patterns
  margin: {
    xs: jiraSpacing[1],    // 4px
    sm: jiraSpacing[2],    // 8px
    md: jiraSpacing[3],    // 12px
    lg: jiraSpacing[4],    // 16px
    xl: jiraSpacing[6],    // 24px
    '2xl': jiraSpacing[8], // 32px
  },

  // Gap patterns
  gap: {
    xs: jiraSpacing[1],    // 4px
    sm: jiraSpacing[2],    // 8px
    md: jiraSpacing[3],    // 12px
    lg: jiraSpacing[4],    // 16px
    xl: jiraSpacing[6],    // 24px
  },
};

// Common spacing classes for Tailwind
export const spacingClasses = {
  // Padding
  p: {
    xs: 'p-1',    // 4px
    sm: 'p-2',    // 8px
    md: 'p-3',    // 12px
    lg: 'p-4',    // 16px
    xl: 'p-6',    // 24px
  },
  
  // Margin
  m: {
    xs: 'm-1',    // 4px
    sm: 'm-2',    // 8px
    md: 'm-3',    // 12px
    lg: 'm-4',    // 16px
    xl: 'm-6',    // 24px
  },

  // Gap
  gap: {
    xs: 'gap-1',  // 4px
    sm: 'gap-2',  // 8px
    md: 'gap-3',  // 12px
    lg: 'gap-4',  // 16px
    xl: 'gap-6',  // 24px
  },

  // Space between
  space: {
    xs: 'space-y-1 space-x-1',
    sm: 'space-y-2 space-x-2',
    md: 'space-y-3 space-x-3',
    lg: 'space-y-4 space-x-4',
    xl: 'space-y-6 space-x-6',
  },
}; 