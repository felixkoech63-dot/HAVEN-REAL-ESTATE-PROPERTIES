import type { Property } from '../types/property';

export function formatOriginalPrice(
  price: number,
  currency: string,
  transactionType?: 'Sale' | 'Rent'
): string {
  const safeCurrency = (currency || 'USD').toUpperCase().trim();
  let formatted: string;
  try {
    formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: safeCurrency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    formatted = `${safeCurrency} ${Math.round(price).toLocaleString('en-US')}`;
  }
  return transactionType === 'Rent' ? `${formatted} / mo` : formatted;
}

export function isSafeUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizePhoneDigits(phone: string | null | undefined): string {
  if (!phone) return '';
  return phone.replace(/[^\d]/g, '');
}

export function buildWhatsAppUrl(
  whatsappNumber: string | null | undefined,
  message: string
): string | null {
  const digits = sanitizePhoneDigits(whatsappNumber);
  if (!digits || digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildPropertyShareUrl(
  propertySlugOrId: string,
  referralCode?: string | null
): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.origin);
  url.searchParams.set('property', propertySlugOrId);
  if (referralCode && referralCode.trim()) {
    url.searchParams.set('ref', referralCode.trim());
  }
  return url.toString();
}

export function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  const suffix = Math.random().toString(36).substring(2, 6);
  return `${base || 'residence'}-${suffix}`;
}

export function generateReferralCode(prefix?: string): string {
  const cleanPrefix = (prefix || 'HK')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'HK';
  const rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return `${cleanPrefix}-${rand}`;
}

export function detectDeviceType(): 'Desktop' | 'Tablet' | 'Mobile' {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return 'Tablet';
  if (/mobi|android|iphone|ipod/.test(ua)) return 'Mobile';
  return 'Desktop';
}

export function getCoverImageUrl(property: Property): string | null {
  const images = property.images || [];
  if (images.length === 0) return null;
  const cover = images.find((img) => img.is_cover) || images[0];
  return isSafeUrl(cover.url) ? cover.url : null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
