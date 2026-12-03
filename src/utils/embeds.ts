import { EmbedProvider } from '../types/workspace';

export interface ParsedEmbed {
  provider: EmbedProvider;
  embedUrl: string | null;
  domain: string;
  titleSuggestion: string;
  descriptionSuggestion: string;
  favicon: string;
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function parseSmartUrl(rawInput: string): ParsedEmbed {
  const urlStr = normalizeUrl(rawInput);
  let domain = 'link';
  let parsed: URL | null = null;

  try {
    parsed = new URL(urlStr);
    domain = parsed.hostname.replace(/^www\./, '');
  } catch {
    return {
      provider: 'none',
      embedUrl: null,
      domain: rawInput,
      titleSuggestion: rawInput || 'Untitled Link',
      descriptionSuggestion: 'Saved web reference',
      favicon: '',
    };
  }

  const host = domain.toLowerCase();
  const path = parsed.pathname;
  const favicon = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;

  // YouTube
  if (host.includes('youtube.com') || host === 'youtu.be') {
    let videoId = parsed.searchParams.get('v');
    if (!videoId && host === 'youtu.be') {
      videoId = path.slice(1).split('/')[0];
    } else if (!videoId && path.includes('/shorts/')) {
      videoId = path.split('/shorts/')[1]?.split('/')[0] ?? null;
    } else if (!videoId && path.includes('/embed/')) {
      videoId = path.split('/embed/')[1]?.split('/')[0] ?? null;
    }
    if (videoId) {
      return {
        provider: 'youtube',
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        domain: 'youtube.com',
        titleSuggestion: 'YouTube Video Reference',
        descriptionSuggestion: 'Interactive YouTube player embedded on board.',
        favicon,
      };
    }
  }

  // Vimeo
  if (host.includes('vimeo.com')) {
    const match = path.match(/\/(\d+)/);
    if (match?.[1]) {
      return {
        provider: 'vimeo',
        embedUrl: `https://player.vimeo.com/video/${match[1]}`,
        domain: 'vimeo.com',
        titleSuggestion: 'Vimeo Film Reference',
        descriptionSuggestion: 'Interactive Vimeo player embedded on board.',
        favicon,
      };
    }
  }

  // Spotify
  if (host.includes('open.spotify.com')) {
    const cleanPath = path.replace(/^\/intl-[a-z-]+/, '');
    if (/^\/(track|album|playlist|episode|show)\/[a-zA-Z0-9]+/.test(cleanPath)) {
      return {
        provider: 'spotify',
        embedUrl: `https://open.spotify.com/embed${cleanPath}`,
        domain: 'open.spotify.com',
        titleSuggestion: 'Spotify Audio Reference',
        descriptionSuggestion: 'Interactive Spotify player embedded on board.',
        favicon,
      };
    }
  }

  // Figma
  if (host.includes('figma.com')) {
    return {
      provider: 'figma',
      embedUrl: `https://www.figma.com/embed?embed_host=atelierboard&url=${encodeURIComponent(urlStr)}`,
      domain: 'figma.com',
      titleSuggestion: 'Figma Design File',
      descriptionSuggestion: 'Interactive Figma canvas embed.',
      favicon,
    };
  }

  // CodePen
  if (host.includes('codepen.io')) {
    const penMatch = path.match(/\/([^/]+)\/(?:pen|details|full)\/([^/]+)/);
    if (penMatch) {
      return {
        provider: 'codepen',
        embedUrl: `https://codepen.io/${penMatch[1]}/embed/${penMatch[2]}?default-tab=result`,
        domain: 'codepen.io',
        titleSuggestion: `CodePen by ${penMatch[1]}`,
        descriptionSuggestion: 'Interactive CodePen prototype.',
        favicon,
      };
    }
  }

  // SoundCloud
  if (host.includes('soundcloud.com')) {
    return {
      provider: 'soundcloud',
      embedUrl: `https://w.soundcloud.com/player/?url=${encodeURIComponent(urlStr)}&color=%232f6fed&auto_play=false&hide_related=true&show_comments=false`,
      domain: 'soundcloud.com',
      titleSuggestion: 'SoundCloud Track',
      descriptionSuggestion: 'Interactive SoundCloud audio embed.',
      favicon,
    };
  }

  // Loom
  if (host.includes('loom.com')) {
    const shareMatch = path.match(/\/(?:share|embed)\/([a-zA-Z0-9]+)/);
    if (shareMatch?.[1]) {
      return {
        provider: 'loom',
        embedUrl: `https://www.loom.com/embed/${shareMatch[1]}`,
        domain: 'loom.com',
        titleSuggestion: 'Loom Walkthrough',
        descriptionSuggestion: 'Interactive Loom video message.',
        favicon,
      };
    }
  }

  const slug = path
    .split('/')
    .filter(Boolean)
    .pop()
    ?.replace(/[-_]/g, ' ')
    ?.replace(/\.[a-z0-9]+$/i, '');

  const prettyTitle = slug
    ? slug.charAt(0).toUpperCase() + slug.slice(1)
    : domain;

  return {
    provider: 'none',
    embedUrl: null,
    domain,
    titleSuggestion: prettyTitle,
    descriptionSuggestion: `Reference link from ${domain}`,
    favicon,
  };
}
