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

export const STUDIO_COLOR_SWATCHES: string[] = [
  '#FFFFFF',
  '#F7F6F2',
  '#D6CFC4',
  '#C7B8A5',
  '#8C7A65',
  '#4A453F',
  '#23221F',
  '#000000',
  '#FF3B30',
  '#FF9500',
  '#FFCC00',
  '#34C759',
  '#30B0C7',
  '#007AFF',
  '#5856D6',
  '#AF52DE',
];

export function hexToHsv(hexInput: string): { h: number; s: number; v: number } {
  const hex = normalizeHex(hexInput);
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (d !== 0) {
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h: Math.round(h), s: Math.round(s * 100), v: Math.round(v * 100) };
}

export function hsvToHex(h: number, s: number, v: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const val = Math.max(0, Math.min(100, v)) / 100;

  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(1, s));
  const light = Math.max(0, Math.min(1, l));

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

const DARK_ADAPTIVE_SURFACES: Record<string, string | undefined> = {
  '#FFFFFF': undefined,
  '#FBF9F4': '#24221D',
  '#FEF7D6': '#2A2517',
  '#E9F7EC': '#18261D',
  '#EAF6ED': '#18261D',
  '#EAF6EE': '#18261D',
  '#EAF3FF': '#172330',
  '#EBF4FF': '#172330',
  '#EAF4FF': '#172330',
  '#F2EEFC': '#221D2E',
  '#F3EEFE': '#221D2E',
  '#F5F0FA': '#221D2E',
  '#FCEEF1': '#2B1A1F',
  '#FDECEC': '#2B1A1F',
  '#FDE8E8': '#2B1A1F',
  '#EFEFF4': '#202024',
};

export function resolveCardSurface(hexInput: string | undefined, isDark: boolean): string | undefined {
  if (!hexInput || !isValidHex(hexInput)) return undefined;
  const hex = normalizeHex(hexInput);
  if (!isDark) return hex;

  if (hex in DARK_ADAPTIVE_SURFACES) {
    return DARK_ADAPTIVE_SURFACES[hex];
  }

  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;

  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h *= 60;
  }

  // Soft pale pastels and off-whites adapt cleanly into rich dark-mode surfaces
  if (l >= 0.82 && s <= 0.72) {
    return hslToHex(h, Math.min(s, 0.28), 0.145);
  }
  if (l >= 0.62 && s <= 0.4) {
    return hslToHex(h, Math.min(s, 0.22), 0.175);
  }

  return hex;
}


