import fs from 'fs';
import path from 'path';

export type CaptionLanguageMode = 'hinglish' | 'hi' | 'en_translate' | 'roman_hindi' | 'bilingual';
export type FillerCleanupMode = 'preserve' | 'remove_fillers' | 'smart_podcast';

export interface CustomDictEntry {
  wrong: string;
  correct: string;
  category?: 'tech' | 'brand' | 'name' | 'hinglish' | 'regional';
}

const DICT_PATH = path.join(process.cwd(), 'storage', 'custom_hinglish_dict.json');

export const TECH_VOCAB_CANONICAL: Record<string, string> = {
  'artificial intelligence': 'Artificial Intelligence',
  'machine learning': 'Machine Learning',
  'deep learning': 'Deep Learning',
  'langchain': 'LangChain',
  'lang chain': 'LangChain',
  'langgraph': 'LangGraph',
  'lang graph': 'LangGraph',
  'openai': 'OpenAI',
  'open ai': 'OpenAI',
  'claude': 'Claude',
  'gemini': 'Gemini',
  'chatgpt': 'ChatGPT',
  'chat gpt': 'ChatGPT',
  'python': 'Python',
  'javascript': 'JavaScript',
  'typescript': 'TypeScript',
  'react': 'React',
  'next.js': 'Next.js',
  'nextjs': 'Next.js',
  'next js': 'Next.js',
  'api': 'API',
  'mcp': 'MCP',
  'rag': 'RAG',
  'ai': 'AI',
  'aijent': 'agent',
  'docker': 'Docker',
  'kubernetes': 'Kubernetes',
  'github': 'GitHub',
  'vs code': 'VS Code',
  'vscode': 'VS Code',
  'postgresql': 'PostgreSQL',
  'fastapi': 'FastAPI',
  'fast api': 'FastAPI',
  'automation': 'automation',
  'workflow': 'workflow',
  'workflows': 'workflows',
  'agent': 'agent',
  'agents': 'agents',
  'deployment': 'deployment',
  'repository': 'repository'
};

export const HINGLISH_WORD_NORM: Record<string, string> = {
  me: 'main',
  mai: 'main',
  he: 'hai',
  h: 'hai',
  nhi: 'nahi',
  rha: 'raha',
  rhi: 'rahi',
  rhe: 'rahe',
  acha: 'achha',
  achi: 'achhi',
  kese: 'kaise',
  samj: 'samajh',
  bhut: 'bahut',
  hm: 'hum',
  krenge: 'karenge',
  kr: 'kar',
  skte: 'sakte',
  skta: 'sakta',
  skti: 'sakti',
  hu: 'hoon',
  kafi: 'kaafi',
  ap: 'aap',
  aya: 'aaya',
  apne: 'aapne',
  krna: 'karna',
  krne: 'karne',
  kro: 'karo',
  dekho: 'dekho',
  btaunga: 'bataunga',
  btata: 'batata',
  dikhaunga: 'dikhaunga',
  ja: 'ja',
  tha: 'tha',
  thi: 'thi',
  the: 'the'
};

const ROMAN_TO_DEVANAGARI_WORDS: Record<string, string> = {
  main: 'मैं', mai: 'मैं', hum: 'हम', aap: 'आप', aapko: 'आपको', aapne: 'आपने', aapke: 'आपके',
  aaj: 'आज', kal: 'कल', abhi: 'अभी', yah: 'यह', yeh: 'यह', ye: 'ये', woh: 'वह', wo: 'वो',
  is: 'इस', us: 'उस', ek: 'एक', do: 'दो', teen: 'तीन', char: 'चार', paanch: 'पाँच',
  kya: 'क्या', kaise: 'कैसे', kyun: 'क्यों', kab: 'कब', kahan: 'कहाँ', kaun: 'कौन',
  hai: 'है', hain: 'हैं', hoon: 'हूँ', ho: 'हो', tha: 'था', thi: 'थी', the: 'थे',
  nahi: 'नहीं', na: 'ना', haan: 'हाँ', toh: 'तो', bhi: 'भी', aur: 'और', ya: 'या',
  se: 'से', me: 'में', mein: 'में', par: 'पर', pe: 'पे', ko: 'को', ka: 'का', ki: 'की', ke: 'के',
  bahut: 'बहुत', kaafi: 'काफी', achha: 'अच्छा', achhi: 'अच्छी', bura: 'बुरा',
  ghar: 'घर', market: 'मार्केट', mausam: 'मौसम', baat: 'बात', kaam: 'काम',
  ja: 'जा', aa: 'आ', kar: 'कर', karo: 'करो', karna: 'करना', karne: 'करने', karte: 'करते',
  raha: 'रहा', rahi: 'रही', rahe: 'रहे', gaya: 'गया', gayi: 'गयी', gaye: 'गए',
  sakta: 'सकता', sakti: 'सकती', sakte: 'सकते', wala: 'वाला', wali: 'वाली', wale: 'वाले',
  bataunga: 'बताऊँगा', dikhaunga: 'दिखाऊँगा', dikhane: 'दिखाने', banane: 'बनाने',
  samajh: 'समझ', aaya: 'आया', chaliye: 'चलिए', shuru: 'शुरू', yaar: 'यार', bhai: 'भाई',
  dosto: 'दोस्तों', saare: 'सारे', aisa: 'ऐसा', isme: 'इसमें', isse: 'इससे', mujhe: 'मुझे',
  naya: 'नया', nayi: 'नई', naye: 'नए', apna: 'अपना', apne: 'अपने', apni: 'अपनी',
  pata: 'पता', hota: 'होता', hoti: 'होती', hote: 'होते', dekho: 'देखो', dekha: 'देखा'
};

// Conversational words that MUST NEVER be removed as fillers
const PROTECTED_CONVERSATIONAL = new Set([
  'toh', 'matlab', 'actually', 'yaar', 'dekho', 'bhai', 'guys', 'acha', 'achha', 'haan', 'na'
]);
const PURE_FILLERS = new Set(['umm', 'um', 'uhh', 'uh', 'aaa', 'aaah', 'err', 'er', 'hmm', 'hmmm']);

export function loadCustomDictionary(): CustomDictEntry[] {
  try {
    if (fs.existsSync(DICT_PATH)) {
      const raw = JSON.parse(fs.readFileSync(DICT_PATH, 'utf-8'));
      if (Array.isArray(raw)) return raw;
    }
  } catch {}
  return [
    { wrong: 'lang graph', correct: 'LangGraph', category: 'tech' },
    { wrong: 'aijent', correct: 'agent', category: 'tech' },
    { wrong: 'chat gpt', correct: 'ChatGPT', category: 'tech' },
    { wrong: 'open ai', correct: 'OpenAI', category: 'tech' }
  ];
}

export function saveCustomDictionary(entries: CustomDictEntry[]): CustomDictEntry[] {
  const clean = entries
    .filter(e => e && e.wrong && e.correct)
    .map(e => ({
      wrong: String(e.wrong).trim(),
      correct: String(e.correct).trim(),
      category: e.category || 'hinglish'
    }));
  const dir = path.dirname(DICT_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(DICT_PATH, JSON.stringify(clean, null, 2), 'utf-8');
  return clean;
}

export function normalizeHinglishWord(word: string, customDict: CustomDictEntry[] = []): string {
  if (!word) return word;
  const m = word.match(/^([^a-zA-Z0-9\u0900-\u097F]*)(.*?)([^a-zA-Z0-9\u0900-\u097F]*)$/);
  if (!m) return word;
  const [, pre, core, suf] = m;
  const low = core.toLowerCase();

  const dictHit = customDict.find(d => d.wrong.toLowerCase() === low);
  if (dictHit) return pre + dictHit.correct + suf;

  if (TECH_VOCAB_CANONICAL[low]) return pre + TECH_VOCAB_CANONICAL[low] + suf;

  // Context-safe: avoid converting 'me' to 'main' when preceded/used clearly as English 'me' handled at sentence level,
  // but normalize unambiguous Hinglish shortcuts
  if (HINGLISH_WORD_NORM[low]) {
    let rep = HINGLISH_WORD_NORM[low];
    if (core && core[0] === core[0].toUpperCase() && core[0] !== core[0].toLowerCase()) {
      rep = rep.charAt(0).toUpperCase() + rep.slice(1);
    }
    return pre + rep + suf;
  }
  return word;
}

export function detectHinglishPunctuation(text: string): string {
  let t = text.replace(/\s+/g, ' ').replace(/,+/g, ',').trim();
  if (!t) return '';
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (!/[.!?।]$/.test(t)) {
    const isQuestion = /^(kya|kaise|kyun|kab|kahan|kaun|what|why|how|when|where|who)\b/i.test(t) || /\bpata hai\b/i.test(t);
    const isExclaim = /\b(amazing|awesome|crazy|insane|op|bhai|yaar|guys)\b/i.test(t) && /!/.test(text);
    t += isQuestion ? '?' : isExclaim ? '!' : '.';
  }
  return t;
}

export function normalizeHinglishText(text: string, customDict: CustomDictEntry[] = []): string {
  if (!text) return '';
  let out = text.trim();

  // Apply multi-word custom dictionary & canonical tech phrases first
  for (const d of customDict) {
    if (d.wrong.includes(' ')) {
      out = out.replace(new RegExp(`\\b${d.wrong.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), d.correct);
    }
  }
  for (const [k, v] of Object.entries(TECH_VOCAB_CANONICAL)) {
    if (k.includes(' ')) {
      out = out.replace(new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), v);
    }
  }

  // Word-by-word normalization while preserving English context for "me" ("for me", "tell me", "with me")
  const tokens = out.split(/\s+/);
  const normalizedTokens = tokens.map((tok, idx) => {
    const low = tok.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (low === 'me') {
      const prev = (tokens[idx - 1] || '').toLowerCase().replace(/[^a-z]/g, '');
      if (['for', 'to', 'with', 'tell', 'show', 'give', 'let', 'help', 'ask'].includes(prev)) {
        return tok; // Keep English "me"
      }
    }
    return normalizeHinglishWord(tok, customDict);
  });

  return detectHinglishPunctuation(normalizedTokens.join(' '));
}

export function transliterateRomanToDevanagari(text: string): string {
  if (!text) return '';
  return text
    .split(/\s+/)
    .map(tok => {
      const m = tok.match(/^([^a-zA-Z0-9\u0900-\u097F]*)(.*?)([^a-zA-Z0-9\u0900-\u097F]*)$/);
      if (!m) return tok;
      const [, pre, core, suf] = m;
      const low = core.toLowerCase();
      if (ROMAN_TO_DEVANAGARI_WORDS[low]) {
        const rep = ROMAN_TO_DEVANAGARI_WORDS[low];
        return pre + rep + (suf === '.' ? '।' : suf);
      }
      if (TECH_VOCAB_CANONICAL[low]) {
        return pre + TECH_VOCAB_CANONICAL[low] + (suf === '.' ? '।' : suf);
      }
      return pre + core + (suf === '.' ? '।' : suf);
    })
    .join(' ');
}

export function translateHinglishToEnglish(text: string): string {
  if (!text) return '';
  let t = text.trim();
  const phraseReplacements: Array<[RegExp, string]> = [
    [/\btoh guys,?\s*aaj main aapko\b/gi, 'So guys, today I am going to'],
    [/\baaj main aapko\b/gi, 'today I am going to'],
    [/\baaj hum\b/gi, 'today we'],
    [/\byaar ye tool bahut useful hai,?\s*isse kaafi time save hota hai\.?/gi, 'This tool is really useful. It saves a lot of time.'],
    [/\bdikhane wala hoon\b/gi, 'show you'],
    [/\bbatane wala hoon\b/gi, 'tell you'],
    [/\bkarne wala hoon\b/gi, 'going to do'],
    [/\bbanane wale hain\b/gi, 'going to build'],
    [/\bkar sakta hai\b/gi, 'can complete'],
    [/\bkar sakte ho\b/gi, 'you can do'],
    [/\bsamajh nahi aa raha\b/gi, 'do not understand'],
    [/\bkaafi saare\b/gi, 'many'],
    [/\bbahut interesting\b/gi, 'very interesting'],
    [/\bbahut useful hai\b/gi, 'is very useful'],
    [/\bkaafi achha\b/gi, 'pretty good'],
    [/\bisme aap\b/gi, 'In this, you'],
    [/\bisme hum\b/gi, 'In this, we'],
    [/\baur apne\b/gi, 'and your'],
    [/\bmujhe\b/gi, 'I'],
    [/\byeh\b|\bye\b/gi, 'this'],
    [/\bek naya\b/gi, 'a new'],
    [/\bek aisa\b/gi, 'such a'],
    [/\bka use karke\b/gi, 'using']
  ];
  for (const [rx, rep] of phraseReplacements) {
    t = t.replace(rx, rep);
  }
  t = t.replace(/\s+/g, ' ').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function applyFillerCleanup(segments: any[], mode: FillerCleanupMode): any[] {
  if (!Array.isArray(segments) || mode === 'preserve') return segments;
  return segments
    .map(seg => {
      const words = Array.isArray(seg.words) ? seg.words : [];
      if (words.length === 0) {
        const cleaned = seg.text
          .split(/\s+/)
          .filter((w: string) => {
            const low = w.toLowerCase().replace(/[^a-z]/g, '');
            if (PROTECTED_CONVERSATIONAL.has(low)) return true;
            return !PURE_FILLERS.has(low);
          })
          .join(' ')
          .trim();
        return { ...seg, text: cleaned };
      }

      const keptWords: any[] = [];
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        const low = String(w.word || '').toLowerCase().replace(/[^a-z]/g, '');
        if (!PROTECTED_CONVERSATIONAL.has(low) && PURE_FILLERS.has(low)) {
          continue; // drop pure filler
        }
        if (mode === 'smart_podcast' && i > 0) {
          const prevLow = String(words[i - 1].word || '').toLowerCase().replace(/[^a-z]/g, '');
          if (low && low === prevLow && !PROTECTED_CONVERSATIONAL.has(low)) {
            continue; // drop immediate stutter repetition
          }
        }
        keptWords.push(w);
      }

      return {
        ...seg,
        words: keptWords,
        text: keptWords.map(w => w.word).join(' ').trim()
      };
    })
    .filter(s => s.text && s.text.length > 0);
}

export function transformTranscriptLanguage(
  transcriptJson: any,
  targetMode: CaptionLanguageMode,
  options: { fillerMode?: FillerCleanupMode; bilingualLayout?: 'together' | 'alternating' } = {}
): any {
  if (!transcriptJson) return transcriptJson;
  const customDict = loadCustomDictionary();
  const baseSegments = Array.isArray(transcriptJson.original_segments) && transcriptJson.original_segments.length > 0
    ? transcriptJson.original_segments
    : (transcriptJson.segments || []);

  const cleaned = applyFillerCleanup(baseSegments, options.fillerMode || 'preserve');

  const transformedSegments = cleaned.map((seg: any) => {
    const baseText = String(seg.text || '').trim();
    const hinglishText = normalizeHinglishText(baseText, customDict);
    let finalText = hinglishText;

    if (targetMode === 'hi') {
      finalText = transliterateRomanToDevanagari(hinglishText);
    } else if (targetMode === 'en_translate') {
      finalText = translateHinglishToEnglish(hinglishText);
    } else if (targetMode === 'roman_hindi') {
      finalText = hinglishText;
    } else if (targetMode === 'bilingual') {
      const en = translateHinglishToEnglish(hinglishText);
      finalText = options.bilingualLayout === 'alternating' ? `${hinglishText} / ${en}` : `${hinglishText}\n${en}`;
    }

    const baseWords = Array.isArray(seg.words) ? seg.words : [];
    const updatedWords = baseWords.map((w: any) => {
      let wText = normalizeHinglishWord(String(w.word || ''), customDict);
      if (targetMode === 'hi') wText = transliterateRomanToDevanagari(wText);
      return { ...w, word: wText };
    });

    return {
      ...seg,
      text: finalText,
      words: (targetMode === 'en_translate' || targetMode === 'bilingual')
        ? finalText.split(/\s+/).filter(Boolean).map((w, idx, arr) => {
            const dur = Math.max(0.2, (seg.end || 0) - (seg.start || 0));
            const step = dur / Math.max(1, arr.length);
            return { word: w, start: +(seg.start + idx * step).toFixed(2), end: +(seg.start + (idx + 1) * step).toFixed(2), probability: 0.99 };
          })
        : updatedWords
    };
  });

  return {
    ...transcriptJson,
    language: targetMode,
    original_segments: baseSegments,
    segments: transformedSegments,
    text: transformedSegments.map((s: any) => s.text).join(' ')
  };
}
