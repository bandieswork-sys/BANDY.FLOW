// Fast, deterministic, cursor-safe client-side spelling & grammar engine.
// Complements native browser spellCheck across all writable inputs and rich-text notes.

const TYPO_MAP: Record<string, string> = {
  teh: 'the',
  hte: 'the',
  adn: 'and',
  nad: 'and',
  taht: 'that',
  waht: 'what',
  hwat: 'what',
  wich: 'which',
  whcih: 'which',
  recieve: 'receive',
  recieved: 'received',
  recieving: 'receiving',
  seperate: 'separate',
  seperated: 'separated',
  seperately: 'separately',
  definately: 'definitely',
  definatly: 'definitely',
  definetly: 'definitely',
  occured: 'occurred',
  occuring: 'occurring',
  untill: 'until',
  becuase: 'because',
  beacuse: 'because',
  becasue: 'because',
  thier: 'their',
  freind: 'friend',
  freinds: 'friends',
  beleive: 'believe',
  beleived: 'believed',
  acheive: 'achieve',
  acheived: 'achieved',
  goverment: 'government',
  enviroment: 'environment',
  managment: 'management',
  recomend: 'recommend',
  recomended: 'recommended',
  neccessary: 'necessary',
  necesary: 'necessary',
  accomodate: 'accommodate',
  adress: 'address',
  calender: 'calendar',
  commitee: 'committee',
  experiance: 'experience',
  independant: 'independent',
  knowlege: 'knowledge',
  maintenence: 'maintenance',
  millenium: 'millennium',
  occassion: 'occasion',
  perseverence: 'perseverance',
  posession: 'possession',
  publically: 'publicly',
  refered: 'referred',
  relavant: 'relevant',
  rythm: 'rhythm',
  sucess: 'success',
  sucessful: 'successful',
  tommorow: 'tomorrow',
  tomorow: 'tomorrow',
  truley: 'truly',
  wierd: 'weird',
  writting: 'writing',
  gramar: 'grammar',
  grammer: 'grammar',
  compoenent: 'component',
  componenet: 'component',
  componenets: 'components',
  speling: 'spelling',
  spellign: 'spelling',
  alway: 'always',
  alwyas: 'always',
  coudl: 'could',
  woudl: 'would',
  shoudl: 'should',
  jsut: 'just',
  abotu: 'about',
  abuot: 'about',
  agian: 'again',
  becouse: 'because',
  befor: 'before',
  betwen: 'between',
  busines: 'business',
  changable: 'changeable',
  collegue: 'colleague',
  concious: 'conscious',
  curiousity: 'curiosity',
  desireable: 'desirable',
  dissapear: 'disappear',
  embarass: 'embarrass',
  existance: 'existence',
  foriegn: 'foreign',
  fourty: 'forty',
  guage: 'gauge',
  gratefull: 'grateful',
  guaratee: 'guarantee',
  harrass: 'harass',
  heighth: 'height',
  hygeine: 'hygiene',
  immediatly: 'immediately',
  incidently: 'incidentally',
  interupt: 'interrupt',
  irresistable: 'irresistible',
  liason: 'liaison',
  lightening: 'lightning',
  mispell: 'misspell',
  mispelled: 'misspelled',
  noticable: 'noticeable',
  occurrance: 'occurrence',
  parrallel: 'parallel',
  pastime: 'pastime',
  persue: 'pursue',
  posible: 'possible',
  prefered: 'preferred',
  privelege: 'privilege',
  pronounciation: 'pronunciation',
  questionaire: 'questionnaire',
  realy: 'really',
  realise: 'realize',
  referance: 'reference',
  seige: 'siege',
  similiar: 'similar',
  sincerly: 'sincerely',
  speach: 'speech',
  supercede: 'supersede',
  suprise: 'surprise',
  surprize: 'surprise',
  thoroughly: 'thoroughly',
  threshhold: 'threshold',
  tounge: 'tongue',
  unfortunatly: 'unfortunately',
  vaccum: 'vacuum',
  vehical: 'vehicle',
  visious: 'vicious',
  wether: 'whether',
  // Contractions missing apostrophes
  im: "I'm",
  ive: "I've",
  dont: "don't",
  doesnt: "doesn't",
  didnt: "didn't",
  cant: "can't",
  wont: "won't",
  isnt: "isn't",
  arent: "aren't",
  wasnt: "wasn't",
  werent: "weren't",
  shouldnt: "shouldn't",
  wouldnt: "wouldn't",
  couldnt: "couldn't",
  hasnt: "hasn't",
  havent: "haven't",
  hadnt: "hadn't",
  thats: "that's",
  theres: "there's",
  theyre: "they're",
  youre: "you're",
  youve: "you've",
  weve: "we've",
  hes: "he's",
  shes: "she's",
  whats: "what's",
  whos: "who's",
  alot: 'a lot',
};

const AN_EXCEPTIONS_CONSONANT_SOUND = /^(user|use|used|using|unit|units|unique|united|university|union|uniform|utensil|one|once|euro|european)/i;
const AN_EXCEPTIONS_SILENT_H = /^(hour|hours|honest|honestly|honor|honour|heir|heirs|herb)/i;

function matchCase(source: string, replacement: string): string {
  // Never downcase explicit I contractions
  if (replacement.startsWith("I'")) {
    return replacement;
  }
  if (source.length > 1 && source === source.toUpperCase()) {
    return replacement.toUpperCase();
  }
  if (source[0] && source[0] === source[0].toUpperCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function isProtectedToken(token: string): boolean {
  if (!token) return true;
  if (/^(https?:\/\/|www\.|mailto:|idb:\/\/)/i.test(token)) return true;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(token)) return true;
  if (token.includes('@') || token.includes('/') || token.includes('_')) return true;
  if (/\d/.test(token)) return true;
  return false;
}

export function correctWordToken(word: string): string {
  if (!word || isProtectedToken(word)) return word;
  if (word === 'i') return 'I';
  const lower = word.toLowerCase();
  const mapped = TYPO_MAP[lower];
  if (!mapped) return word;
  return matchCase(word, mapped);
}

/**
 * Performs spelling + grammar correction on plain text.
 * Returns both the fixed string and how many fixes were applied.
 */
export function proofreadText(input: string): { fixed: string; fixCount: number } {
  if (!input || !input.trim()) return { fixed: input, fixCount: 0 };

  let fixCount = 0;

  // Preserve URLs/emails/hex codes by splitting around whitespace tokens
  const lines = input.split('\n');
  const fixedLines = lines.map((line) => {
    // 1. Word-level spelling & standalone 'i' fixes while respecting protected tokens
    let out = line.replace(/\S+/g, (token) => {
      if (isProtectedToken(token)) return token;
      // Extract leading/trailing punctuation
      const match = token.match(/^([^A-Za-z']*)([A-Za-z']+)([^A-Za-z']*)$/);
      if (!match) return token;
      const [, pre, core, post] = match;
      const corrected = correctWordToken(core);
      if (corrected !== core) {
        fixCount++;
        return `${pre}${corrected}${post}`;
      }
      return token;
    });

    // 2. Duplicate consecutive words ("the the", "is is")
    out = out.replace(/\b([A-Za-z]{2,})\s+\1\b/gi, (_m, w: string) => {
      fixCount++;
      return w;
    });

    // 3. Grammar phrase patterns
    const phraseRules: [RegExp, (...args: string[]) => string][] = [
      [/\b(they|we|you)\s+was\b/gi, (subj: string) => `${subj} were`],
      [/\b(should|could|would|might|must)\s+of\b/gi, (modal: string) => `${modal} have`],
      [/\bthere\s+is\s+(many|several|multiple|two|three|four|five)\b/gi, (num: string) => `there are ${num}`],
    ];
    for (const [regex, replacer] of phraseRules) {
      out = out.replace(regex, (...args) => {
        fixCount++;
        return replacer(...args.slice(1, -2));
      });
    }

    // 4. Indefinite article agreement: a / an
    out = out.replace(/\b(a|an)\s+([A-Za-z]{2,})\b/gi, (full, art: string, nextWord: string) => {
      const startsVowel = /^[aeiou]/i.test(nextWord);
      const needsAn =
        (startsVowel && !AN_EXCEPTIONS_CONSONANT_SOUND.test(nextWord)) ||
        AN_EXCEPTIONS_SILENT_H.test(nextWord);
      const wantLower = needsAn ? 'an' : 'a';
      if (art.toLowerCase() === wantLower) return full;
      fixCount++;
      const casedArt = art[0] === art[0].toUpperCase() ? wantLower.charAt(0).toUpperCase() + wantLower.slice(1) : wantLower;
      return `${casedArt} ${nextWord}`;
    });

    // 5. Spacing punctuation cleanup ("hello , world" -> "hello, world")
    const beforeSpaceFix = out;
    out = out.replace(/\s+([,.;!?])(?=\s|$)/g, '$1');
    out = out.replace(/ {2,}/g, ' ');
    if (out !== beforeSpaceFix) fixCount++;

    // 6. Capitalize sentence starts (first char or after . ! ?)
    out = out.replace(/(^|[.!?]\s+)([a-z])/g, (_m, prefix: string, ch: string) => {
      fixCount++;
      return `${prefix}${ch.toUpperCase()}`;
    });

    return out;
  });

  const fixed = fixedLines.join('\n');
  return { fixed, fixCount };
}

/**
 * Live boundary autocorrect when user types space or punctuation in an <input> or <textarea>.
 * Only corrects the completed word right before the cursor so caret flow feels natural.
 */
export function fixWordAtCursor(
  value: string,
  cursorPos: number | null
): { text: string; cursorPos: number | null; changed: boolean } {
  if (cursorPos === null || cursorPos < 2) {
    return { text: value, cursorPos, changed: false };
  }

  const triggerChar = value[cursorPos - 1];
  if (!triggerChar || !/[\s.,!?;:]/.test(triggerChar)) {
    return { text: value, cursorPos, changed: false };
  }

  const beforeTrigger = value.slice(0, cursorPos - 1);
  const wordMatch = beforeTrigger.match(/([A-Za-z']+)$/);
  if (!wordMatch) {
    return { text: value, cursorPos, changed: false };
  }

  const word = wordMatch[1];
  const wordStart = beforeTrigger.length - word.length;
  // Skip if preceded by URL/email/path characters
  if (wordStart > 0 && /[@/:.#_-]/.test(beforeTrigger[wordStart - 1])) {
    return { text: value, cursorPos, changed: false };
  }

  let replacement = correctWordToken(word);

  // Also auto-capitalize sentence start on boundary
  const prefixBeforeWord = beforeTrigger.slice(0, wordStart);
  if (/^\s*$/.test(prefixBeforeWord) || /[.!?]\s+$/.test(prefixBeforeWord)) {
    if (replacement.length > 0 && /^[a-z]/.test(replacement)) {
      replacement = replacement.charAt(0).toUpperCase() + replacement.slice(1);
    }
  }

  if (replacement === word) {
    return { text: value, cursorPos, changed: false };
  }

  const nextText =
    beforeTrigger.slice(0, wordStart) + replacement + triggerChar + value.slice(cursorPos);
  const delta = replacement.length - word.length;
  return {
    text: nextText,
    cursorPos: cursorPos + delta,
    changed: true,
  };
}

/**
 * Proofreads HTML safely by operating only on text nodes outside <code>, <pre>, and <a>.
 */
export function proofreadHtml(html: string): { fixedHtml: string; fixCount: number } {
  if (!html || !html.trim() || typeof DOMParser === 'undefined') {
    return { fixedHtml: html, fixCount: 0 };
  }

  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return { fixedHtml: html, fixCount: 0 };

  let totalFixes = 0;
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const parentTag = node.parentElement?.tagName;
      if (parentTag === 'CODE' || parentTag === 'PRE' || parentTag === 'A') return;
      const raw = node.textContent ?? '';
      if (!raw.trim()) return;
      // Preserve leading/trailing whitespace so HTML inline spans don't lose spaces
      const leading = raw.match(/^\s*/)?.[0] ?? '';
      const trailing = raw.match(/\s*$/)?.[0] ?? '';
      const core = raw.slice(leading.length, raw.length - trailing.length);
      if (!core) return;
      const { fixed, fixCount } = proofreadText(core);
      if (fixCount > 0 && fixed !== core) {
        node.textContent = `${leading}${fixed}${trailing}`;
        totalFixes += fixCount;
      }
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      if (el.tagName === 'CODE' || el.tagName === 'PRE') return;
      Array.from(el.childNodes).forEach(walk);
    }
  };

  walk(root);
  return { fixedHtml: root.innerHTML, fixCount: totalFixes };
}
