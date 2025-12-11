/**
 * API Client for backend communication
 * Handles X-Run-ID header propagation and base URL configuration
 */

import { getOrCreateRunId } from './auto-sync-middleware';

/**
 * Helper to extract integer ID from frontend string ID (e.g., "PRJ-1" -> 1)
 * Returns null if extraction fails
 */
function extractIntId(frontendId: string): number | null {
  const match = frontendId.match(/-(\d+)$/);
  return match ? parseInt(match[1], 10) : null;
}

/**
 * Cache for ID mappings to avoid repeated API calls
 */
const idMappingCache = {
  projects: new Map<string, number>(),
  users: new Map<string, number>(),
  boards: new Map<string, number>(),
  sprints: new Map<string, number>(),
};

/**
 * Helper to map frontend project ID to backend integer ID
 */
export async function mapProjectId(frontendId: string): Promise<number> {
  // Check cache first
  if (idMappingCache.projects.has(frontendId)) {
    return idMappingCache.projects.get(frontendId)!;
  }
  
  // Try extracting integer ID
  const intId = extractIntId(frontendId);
  if (intId !== null) {
    idMappingCache.projects.set(frontendId, intId);
    return intId;
  }
  
  // If extraction fails, we'd need to look up by name/key
  // For now, throw an error with a helpful message
  throw new Error(`Unable to map project ID "${frontendId}" to backend ID. Please ensure projects are synced with the backend.`);
}

/**
 * Helper to map frontend user ID to backend integer ID
 */
export async function mapUserId(frontendId: string): Promise<number | null> {
  // Check cache first
  if (idMappingCache.users.has(frontendId)) {
    return idMappingCache.users.get(frontendId)!;
  }
  
  // Try extracting integer ID
  const intId = extractIntId(frontendId);
  if (intId !== null) {
    idMappingCache.users.set(frontendId, intId);
    return intId;
  }
  
  // If extraction fails, we'd need to look up by email/name
  // For now, return null (unassigned)
  return null;
}

/**
 * Helper to map frontend board ID to backend integer ID
 */
export async function mapBoardId(frontendId: string): Promise<number | null> {
  // Check cache first
  if (idMappingCache.boards.has(frontendId)) {
    return idMappingCache.boards.get(frontendId)!;
  }
  
  // Try extracting integer ID
  const intId = extractIntId(frontendId);
  if (intId !== null) {
    idMappingCache.boards.set(frontendId, intId);
    return intId;
  }
  
  return null;
}

/**
 * Helper to map frontend sprint ID to backend integer ID
 */
export async function mapSprintId(frontendId: string): Promise<number | null> {
  if (!frontendId) return null;
  
  // Check cache first
  if (idMappingCache.sprints.has(frontendId)) {
    return idMappingCache.sprints.get(frontendId)!;
  }
  
  // Try extracting integer ID
  const intId = extractIntId(frontendId);
  if (intId !== null) {
    idMappingCache.sprints.set(frontendId, intId);
    return intId;
  }
  
  return null;
}

// Get backend API URL from environment or default to localhost
const getBackendUrl = (): string => {
  if (typeof window === 'undefined') {
    return 'http://localhost:8880';
  }
  
  // Check for environment variable (for Docker/production)
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl) {
    return envUrl;
  }
  
  // Default to localhost for development
  return 'http://localhost:8880';
};

const BACKEND_BASE_URL = getBackendUrl();

export interface ApiClientOptions extends RequestInit {
  skipRunId?: boolean; // For endpoints that don't require run_id
}

/**
 * Make an API call to the backend with automatic X-Run-ID header
 */
export async function apiCall<T = any>(
  endpoint: string,
  options: ApiClientOptions = {}
): Promise<T> {
  const { skipRunId = false, headers = {}, ...fetchOptions } = options;
  
  // Build full URL
  const url = endpoint.startsWith('http') 
    ? endpoint 
    : `${BACKEND_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  
  // Get run_id and add to headers
  const requestHeaders: HeadersInit = {
    'Content-Type': 'application/json',
    ...headers,
  };
  
  if (!skipRunId) {
    const runId = getOrCreateRunId();
    if (runId) {
      requestHeaders['X-Run-ID'] = runId;
    } else {
      console.warn('⚠️ No run_id available for API call to:', endpoint);
    }
  }
  
  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers: requestHeaders,
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ 
        detail: `HTTP ${response.status}: ${response.statusText}` 
      }));
      throw new Error(errorData.detail || `API call failed: ${response.statusText}`);
    }
    
    // Handle 204 No Content
    if (response.status === 204) {
      return null as T;
    }
    
    return await response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Unknown error occurred during API call');
  }
}

/**
 * Convenience methods for common HTTP verbs
 */
export const api = {
  get: <T = any>(endpoint: string, options?: ApiClientOptions) =>
    apiCall<T>(endpoint, { ...options, method: 'GET' }),
  
  post: <T = any>(endpoint: string, data?: any, options?: ApiClientOptions) =>
    apiCall<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
  
  patch: <T = any>(endpoint: string, data?: any, options?: ApiClientOptions) =>
    apiCall<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    }),
  
  put: <T = any>(endpoint: string, data?: any, options?: ApiClientOptions) =>
    apiCall<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),
  
  delete: <T = any>(endpoint: string, options?: ApiClientOptions) =>
    apiCall<T>(endpoint, { ...options, method: 'DELETE' }),
};
