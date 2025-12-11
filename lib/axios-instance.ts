import axios from "axios";

export const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8880/api/v1";

export const axiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add interceptor to include X-Run-ID header in all requests
// Ensures run ID always exists and persists across requests
axiosInstance.interceptors.request.use((config) => {
  const RUN_ID_KEY = "deskzen_run_id";
  let runId = (window as any).RUN_ID;

  // Helper function to safely access localStorage
  const safeLocalStorageGet = (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      // localStorage may be unavailable in private mode or when storage is disabled
      console.warn(
        "localStorage.getItem failed, using in-memory storage only:",
        e
      );
      return null;
    }
  };

  const safeLocalStorageSet = (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      // localStorage may be unavailable in private mode or when storage is disabled
      // This is acceptable - we'll use window.RUN_ID as fallback
      console.warn(
        "localStorage.setItem failed, using in-memory storage only:",
        e
      );
    }
  };

  // If not in window, try to get from localStorage (with error handling)
  if (!runId) {
    runId = safeLocalStorageGet(RUN_ID_KEY);
  }

  // If still not found, generate a new one
  if (!runId) {
    runId = `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    safeLocalStorageSet(RUN_ID_KEY, runId);
  }

  // Ensure it's set in window and localStorage for consistency (with error handling)
  (window as any).RUN_ID = runId;
  const storedRunId = safeLocalStorageGet(RUN_ID_KEY);
  if (storedRunId !== runId) {
    safeLocalStorageSet(RUN_ID_KEY, runId);
  }

  config.headers["X-Run-ID"] = runId;
  return config;
});
