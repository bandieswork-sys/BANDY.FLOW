export interface ColorFormats {
  hex: string;
  rgb: string;
  hsl: string;
}

export function normalizeHex(input: string): string {
  let clean = input.trim().replace(/[^0-9a-fA-F]/g, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (clean.length !== 6) return '#8C7A65';
  return `#${clean.toUpperCase()}`;
}

export function hexToFormats(hexInput: string): ColorFormats {
  const hex = normalizeHex(hexInput);
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);

  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    hex,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
  };
}

export function isColorLight(hexInput: string): boolean {
  const hex = normalizeHex(hexInput);
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

export function isValidHex(input?: string): boolean {
  if (!input) return false;
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(input.trim());
}

export const COMPONENT_SURFACE_PRESETS: { label: string; hex: string }[] = [
  { label: 'Pure White', hex: '#FFFFFF' },
  { label: 'Warm Cream', hex: '#FBF9F4' },
  { label: 'Butter Note', hex: '#FEF7D6' },
  { label: 'Soft Mint', hex: '#E9F7EC' },
  { label: 'Ice Blue', hex: '#EAF3FF' },
  { label: 'Soft Lavender', hex: '#F2EEFC' },
  { label: 'Blush Rose', hex: '#FCEEF1' },
  { label: 'Graphite', hex: '#232326' },
];

export const COMPONENT_ACCENT_PRESETS: { label: string; hex: string }[] = [
  { label: 'Apple Blue', hex: '#007AFF' },
  { label: 'Indigo', hex: '#5856D6' },
  { label: 'Purple', hex: '#AF52DE' },
  { label: 'Pink', hex: '#FF2D55' },
  { label: 'Orange', hex: '#FF9500' },
  { label: 'Emerald', hex: '#34C759' },
  { label: 'Teal', hex: '#30B0C7' },
  { label: 'Graphite', hex: '#1D1D1F' },
];
