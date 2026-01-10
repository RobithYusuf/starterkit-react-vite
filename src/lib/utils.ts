import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);
}

/**
 * Format number to IDR string without currency symbol
 * 10000 → "10.000"
 */
export function formatIDR(value: number | string): string {
  const num = typeof value === 'string' ? parseIDR(value) : value;
  if (isNaN(num)) return '';
  return new Intl.NumberFormat('id-ID').format(num);
}

/**
 * Parse IDR formatted string to number
 * "10.000" → 10000
 * "Rp 10.000" → 10000
 */
export function parseIDR(value: string): number {
  if (!value) return 0;
  // Remove "Rp", spaces, dots (thousand separator), and convert comma to dot for decimals
  const cleaned = value
    .replace(/Rp\s?/gi, '')
    .replace(/\./g, '')
    .replace(/,/g, '.')
    .trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Format input value as IDR while typing
 * Preserves cursor position
 */
export function formatIDRInput(value: string): string {
  // Remove all non-digits
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return formatIDR(parseInt(digits, 10));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}
