// Jira's official color palette
export const jiraColors = {
  // Primary Colors
  primary: {
    50: '#DEEBFF',
    100: '#B3D4FF',
    200: '#4C9AFF',
    300: '#2684FF',
    400: '#0052CC', // Primary blue
    500: '#0747A6',
    600: '#172B4D',
    700: '#0C1426',
  },

  // Neutral Colors
  neutral: {
    0: '#FFFFFF',
    50: '#F4F5F7',
    100: '#F4F5F7',
    200: '#EBECF0',
    300: '#DFE1E6',
    400: '#C1C7D0',
    500: '#97A0AF',
    600: '#6B778C',
    700: '#42526E',
    800: '#172B4D',
    900: '#091E42',
  },

  // Status Colors
  status: {
    todo: '#42526E',
    inProgress: '#0052CC',
    testing: '#FFAB00',
    done: '#36B37E',
    bugs: '#FF5630',
  },

  // Semantic Colors
  success: {
    50: '#E3FCEF',
    100: '#ABF5D1',
    200: '#79F2C0',
    300: '#57D9A3',
    400: '#36B37E',
    500: '#00875A',
    600: '#006644',
  },

  warning: {
    50: '#FFFAE6',
    100: '#FFF0B3',
    200: '#FFE380',
    300: '#FFC400',
    400: '#FFAB00',
    500: '#FF8B00',
    600: '#FF8B00',
  },

  error: {
    50: '#FFEBEE',
    100: '#FFCDD2',
    200: '#EF9A9A',
    300: '#E57373',
    400: '#EF5350',
    500: '#FF5630',
    600: '#D32F2F',
  },

  // Background Colors
  background: {
    primary: '#F4F5F7',
    secondary: '#FFFFFF',
    tertiary: '#F4F5F7',
    inverse: '#172B4D',
  },

  // Surface Colors
  surface: {
    primary: '#FFFFFF',
    secondary: '#F4F5F7',
    tertiary: '#EBECF0',
    inverse: '#253858',
  },

  // Border Colors
  border: {
    primary: '#DFE1E6',
    secondary: '#C1C7D0',
    tertiary: '#EBECF0',
    focus: '#4C9AFF',
  },

  // Text Colors
  text: {
    primary: '#172B4D',
    secondary: '#6B778C',
    tertiary: '#97A0AF',
    inverse: '#FFFFFF',
    link: '#0052CC',
    linkHover: '#0747A6',
  },
};

// Color utility functions
export const getStatusColor = (status: string) => {
  switch (status) {
    case 'todo':
      return jiraColors.status.todo;
    case 'in-progress':
      return jiraColors.status.inProgress;
    case 'testing':
      return jiraColors.status.testing;
    case 'done':
      return jiraColors.status.done;
    case 'bugs':
      return jiraColors.status.bugs;
    default:
      return jiraColors.status.todo;
  }
};

export const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'High':
      return jiraColors.error[500];
    case 'Medium':
      return jiraColors.warning[400];
    case 'Low':
      return jiraColors.success[400];
    default:
      return jiraColors.neutral[500];
  }
}; 