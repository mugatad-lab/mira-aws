// Jira's border radius system
export const jiraBorderRadius = {
  // Border radius values
  none: '0px',
  sm: '2px',    // Small radius for inputs, buttons
  md: '3px',    // Medium radius for cards, dropdowns
  lg: '4px',    // Large radius for modals, panels
  xl: '6px',    // Extra large radius for large components
  '2xl': '8px', // Very large radius for special cases
  full: '9999px', // Full radius for avatars, pills
};

// Border radius utilities for common patterns
export const borderRadius = {
  // Component specific radius
  component: {
    button: jiraBorderRadius.sm,      // 2px for buttons
    input: jiraBorderRadius.sm,       // 2px for inputs
    card: jiraBorderRadius.md,        // 3px for cards
    dropdown: jiraBorderRadius.md,    // 3px for dropdowns
    modal: jiraBorderRadius.lg,       // 4px for modals
    avatar: jiraBorderRadius.full,    // Full for avatars
    badge: jiraBorderRadius.full,     // Full for badges
  },

  // Common radius classes
  classes: {
    none: 'rounded-none',
    sm: 'rounded-sm',     // 2px
    md: 'rounded',        // 3px (default)
    lg: 'rounded-md',     // 4px
    xl: 'rounded-lg',     // 6px
    '2xl': 'rounded-xl',  // 8px
    full: 'rounded-full', // Full
  },
};

// Border radius utility function
export const getBorderRadius = (size: keyof typeof jiraBorderRadius) => {
  return jiraBorderRadius[size];
};

// Component-specific border radius
export const getComponentBorderRadius = (component: keyof typeof borderRadius.component) => {
  return borderRadius.component[component];
}; 