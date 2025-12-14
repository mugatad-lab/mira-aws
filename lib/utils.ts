import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Converts a Date object to an ISO string while preserving the local date
 * without timezone shifts. This is useful for date-only values where we want
 * to maintain the selected date regardless of timezone.
 *
 * @param date - The Date object to convert
 * @returns ISO string in the format YYYY-MM-DDTHH:MM:SS.sssZ with local date preserved
 */
export function dateToISOStringLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  const milliseconds = String(date.getMilliseconds()).padStart(3, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}.${milliseconds}Z`;
}

/**
 * Converts a Date object to an ISO date string (YYYY-MM-DD) while preserving
 * the local date without timezone shifts. This is specifically for date-only
 * values where time is not relevant.
 *
 * @param date - The Date object to convert
 * @returns ISO date string in the format YYYY-MM-DD
 */
export function dateToISODateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Converts a hex color to rgba format with specified opacity.
 * Useful for creating background colors with transparency from solid colors.
 *
 * @param hex - The hex color string (with or without #)
 * @param alpha - The opacity value (0-1)
 * @returns rgba string in the format rgba(r, g, b, alpha)
 */
export function hexToRgba(hex: string, alpha: number): string {
  const cleanHex = hex.replace("#", "");
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
