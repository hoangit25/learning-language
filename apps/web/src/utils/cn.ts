import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins conditional class names and resolves conflicting Tailwind utilities. */
export function cn(...inputs: Array<string | number | false | null | undefined>): string {
  return twMerge(clsx(inputs));
}
