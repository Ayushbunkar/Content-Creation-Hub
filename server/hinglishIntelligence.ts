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
  let out = text
    .replace(/(^|\s)-+/g, '$1')   // strip stray leading hyphens like "-likh"
    .replace(/-+(?=\s|$)/g, '')    // strip stray trailing hyphens
    .replace(/\s+/g, ' ')
    .trim();

  // Contextual Hinglish broken-word & phonetic ASR repair (completes half-words & fixes coding/Hinglish garbles)
  const contextualRepairs: Array<[RegExp, string]> = [
    [/\b(likh)\s+(wa|va)\b/gi, 'likhwa'],
    [/\b(kara|kar)\s+(wana|vana)\b/gi, 'karwana'],
    [/\b(bata)\s+(unga|unga)\b/gi, 'bataunga'],
    [/\b(dikha)\s+(unga|yega)\b/gi, 'dikhaunga'],
    [/\b(samajh|samjha)\s+(ta|te|ti)\b/gi, '$1$2'],
    [/\bai\s+se\s+the\s+code\s+sub\b/gi, 'AI se toh code sab'],
    [/\bsake\s+hai\b/gi, 'sakte hain'],
    [/\bik\s*suals?\s*kaira\b/gi, 'ye actual skill hai'],
    [/\bish?tekni\s+ko\s+na\b/gi, 'is technique ko na'],
    [/\bkairata\b/gi, 'kehte hain'],
    [/\badi\s+ko\s+iss?ko\b/gi, 'ab dekho isko'],
    [/\bba\s+simbal\s+washa\s+na\s+samjata\b/gi, 'main simple bhasha me samjhata hoon'],
    [/\btu\s+mne\b|\btu\s+nne\b/gi, 'tumne'],
    [/\bpron\s*dia\b|\bprondia\b|\bpram\s*diya\b/gi, 'prompt diya'],
    [/\blogis\s+system\b/gi, 'login system'],
    [/\bdifference\s+di\s+ka\b/gi, 'difference dekho'],
    [/\blik\s+biya\b|\blig\s+dia\b/gi, 'likh diya'],
    [/\bbhaiyik\s+mi\s+ko\b|\bbhaeeek\s+met\s+ko\b/gi, 'bhai mere ko'],
    [/\bbanala\b|\bbanalo\b/gi, 'bana lo'],
    [/\bbet\s+loop\b/gi, 'but Loop'],
    [/\bke\s+agar\s+ta\s+hai\b/gi, 'kya karta hai'],
    [/\buroko\b/gi, 'usko'],
    [/\bkairaka\s+na\b/gi, 'karke na'],
    [/\bjai\s+sa\s+ki\b/gi, 'jaise ki'],
    [/\buna\s+core\b/gi, 'apna code'],
    [/\biras\b/gi, 'errors'],
    [/\bidentifay\b/gi, 'identify'],
    [/\bfehe\s+test\b/gi, 'failed test'],
    [/\bfixed\s+karo\b/gi, 'fix karo'],
    [/\bdobara\s+testing\s+run\s+karo\b/gi, 'dobara test run karo'],
    [/\blagla\s+simply\b/gi, 'matlab simply'],
    [/\baise\s+fcode\b|\baic\s+code\b/gi, 'AI sirf code'],
    [/\bne\s+karega\b/gi, 'nahi karega'],
    [/\bpromsit\b/gi, 'prompt likhna'],
    [/\bdmm\b|\bdma\b/gi, 'DM'],
    [/\bdirectly\s+message\b/gi, 'direct message'],
    [/\bfollow\s+up\s+or\s+not\b/gi, 'follow karna mat bhoolna']
  ];
  for (const [rx, rep] of contextualRepairs) {
    out = out.replace(rx, rep);
  }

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

function mergeBrokenSubwordSegments(segments: any[]): any[] {
  if (!Array.isArray(segments) || segments.length === 0) return [];
  const merged: any[] = [];
  const FRAGMENT_NEXT = /^[-]|^(wana|vana|wa|va|unga|ta|te|ti|karo|hai|hain|ki|ko)\.?$/i;
  for (let i = 0; i < segments.length; i++) {
    const cur = { ...segments[i] };
    const curText = String(cur.text || '').trim();
    const prev = merged[merged.length - 1];
    if (prev && (FRAGMENT_NEXT.test(curText) || /-$/.test(String(prev.text || '').trim()))) {
      const prevClean = String(prev.text || '').trim().replace(/[.!?,-]+$/, '');
      const curClean = curText.replace(/^-+/, '');
      const joiner = (/^(wana|vana|wa|va|unga)$/i.test(curClean) || /-$/.test(String(prev.text || ''))) ? '' : ' ';
      prev.text = `${prevClean}${joiner}${curClean}`.trim();
      prev.end = Math.max(prev.end || 0, cur.end || 0);
      if (Array.isArray(prev.words) || Array.isArray(cur.words)) {
        prev.words = [...(prev.words || []), ...(cur.words || [])];
      }
    } else {
      merged.push(cur);
    }
  }
  return merged.map((s, idx) => ({ ...s, id: idx + 1 }));
}

export function transformTranscriptLanguage(
  transcriptJson: any,
  targetMode: CaptionLanguageMode,
  options: { fillerMode?: FillerCleanupMode; bilingualLayout?: 'together' | 'alternating' } = {}
): any {
  if (!transcriptJson) return transcriptJson;
  const customDict = loadCustomDictionary();
  const rawBase = Array.isArray(transcriptJson.original_segments) && transcriptJson.original_segments.length > 0
    ? transcriptJson.original_segments
    : (transcriptJson.segments || []);

  const baseSegments = mergeBrokenSubwordSegments(rawBase);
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

    const dur = Math.max(0.2, (seg.end || 0) - (seg.start || 0));
    const finalTokens = finalText.split(/\s+/).filter(Boolean);
    const step = dur / Math.max(1, finalTokens.length);
    const origWords = Array.isArray(seg.words) ? seg.words : [];

    const rebuiltWords = finalTokens.map((w, idx) => {
      const orig = origWords[idx];
      return {
        word: w,
        start: orig && finalTokens.length === origWords.length ? orig.start : +((seg.start || 0) + idx * step).toFixed(2),
        end: orig && finalTokens.length === origWords.length ? orig.end : +((seg.start || 0) + (idx + 1) * step).toFixed(2),
        probability: orig?.probability ?? 0.95
      };
    });

    return {
      ...seg,
      text: finalText,
      words: rebuiltWords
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
