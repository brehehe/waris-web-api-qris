import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines conditional class names using clsx and merges conflicting Tailwind classes.
 * Required by Baseline UI & Impeccable component architecture.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

