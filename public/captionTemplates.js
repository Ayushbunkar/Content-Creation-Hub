// 300+ Animated Caption Templates Engine (Inspired by Viral Hinglish, Podcast, Real Estate & Creator Styles)
(function () {
  const CATEGORIES = [
    'All', 'Modern', 'Key moments', 'Viral', 'Classic', 'Lab', 'Pro',
    'Shorts', 'Creator', 'Effects', 'Subtitles', 'Faceless', 'Word Box',
    'Headliner', 'Podcast', 'Real Estate', 'Hinglish'
  ];

  const PALETTES = [
    ['#FFFFFF', '#FBBF24', '#38BDF8', '#34D399', '#F472B6'],
    ['#FFFFFF', '#FFE600', '#FF3B30', '#00F5FF', '#A855F7'],
    ['#F8FAFC', '#D4AF37', '#F59E0B', '#10B981', '#EC4899'],
    ['#FFFFFF', '#22D3EE', '#818CF8', '#FB7185', '#FACC15'],
    ['#FDF6E2', '#E50914', '#F97316', '#84CC16', '#06B6D4']
  ];

  // 30 Signature Hand-Crafted Templates (including screenshot favorites: Quill, Static, Glow, Roll)
  const SIGNATURE_TEMPLATES = [
    {
      id: 'quill', name: 'Quill', category: 'Modern',
      tags: ['modern', 'pro', 'podcast', 'editorial', 'serif', 'real estate'],
      font: 'Playfair Display', anim: 'fade', swatches: PALETTES[2],
      desc: 'Editorial serif with warm gold emphasis word.',
      assBase: 'premium-editorial',
      preview: { bg: '#141418', text: '#FFFFFF', accent: '#D4AF37', boxBg: '', uppercase: false, italic: false, weight: '700', stroke: '', glow: '' }
    },
    {
      id: 'static', name: 'Static', category: 'Classic',
      tags: ['classic', 'headliner', 'modern', 'real estate', 'minimal'],
      font: 'Playfair Display', anim: 'static', swatches: [],
      desc: 'Crisp stacked serif headline with zero distraction.',
      assBase: 'documentary-serif',
      preview: { bg: '#0c0c0f', text: '#FFFFFF', accent: '#FFFFFF', boxBg: '', uppercase: true, italic: false, weight: '800', stroke: '', glow: '' }
    },
    {
      id: 'glow', name: 'Glow', category: 'Effects',
      tags: ['effects', 'viral', 'neon', 'lab', 'shorts', 'hinglish'],
      font: 'Montserrat', anim: 'glow', swatches: PALETTES[0],
      desc: 'Tight tracking bold white text with luminous aura.',
      assBase: 'neon-captions',
      preview: { bg: '#121216', text: '#FFFFFF', accent: '#38BDF8', boxBg: '', uppercase: true, italic: false, weight: '900', stroke: '', glow: '0 0 14px rgba(255,255,255,0.85)' }
    },
    {
      id: 'roll', name: 'Roll', category: 'Shorts',
      tags: ['shorts', 'viral', 'key moments', 'hinglish', 'creator'],
      font: 'Montserrat', anim: 'roll', swatches: PALETTES[0],
      desc: 'Golden punchy outline with smooth word roll entrance.',
      assBase: 'yellow-karaoke',
      preview: { bg: '#141414', text: '#FBBF24', accent: '#FFFFFF', boxBg: '', uppercase: true, italic: false, weight: '800', stroke: '2px #000000', glow: '' }
    },
    {
      id: 'hormozi-bold', name: 'Hormozi Viral', category: 'Viral',
      tags: ['viral', 'shorts', 'creator', 'key moments', 'hinglish'],
      font: 'Montserrat', anim: 'pop', swatches: PALETTES[1],
      desc: 'Heavy uppercase punch with vivid yellow keyword pops.',
      assBase: 'hormozi-bold',
      preview: { bg: '#0f172a', text: '#FFFFFF', accent: '#FFE600', boxBg: '', uppercase: true, italic: false, weight: '900', stroke: '2px #000000', glow: '' }
    },
    {
      id: 'mrbeast-bold', name: 'MrBeast Pop', category: 'Viral',
      tags: ['viral', 'shorts', 'creator', 'effects'],
      font: 'Montserrat', anim: 'bounce', swatches: PALETTES[1],
      desc: 'Ultra-bold thick stroke with explosive word bounce.',
      assBase: 'mrbeast-bold',
      preview: { bg: '#111827', text: '#FFFFFF', accent: '#FFDE00', boxBg: '', uppercase: true, italic: false, weight: '900', stroke: '3px #000000', glow: '' }
    },
    {
      id: 'iman-gadzhi', name: 'Iman Gadzhi', category: 'Pro',
      tags: ['pro', 'modern', 'faceless', 'real estate', 'podcast'],
      font: 'Playfair Display', anim: 'blur-in', swatches: PALETTES[2],
      desc: 'Luxury cream & gold serif with smooth cinematic fade-blur.',
      assBase: 'premium-editorial',
      preview: { bg: '#161412', text: '#F5E6C8', accent: '#D4AF37', boxBg: '', uppercase: false, italic: true, weight: '600', stroke: '', glow: '' }
    },
    {
      id: 'podcast-pro', name: 'Podcast Pro', category: 'Podcast',
      tags: ['podcast', 'modern', 'creator', 'hinglish'],
      font: 'Poppins', anim: 'karaoke', swatches: PALETTES[0],
      desc: 'Clean studio podcast captions with active speaker highlight.',
      assBase: 'podcast-pro',
      preview: { bg: '#18181b', text: '#FFFFFF', accent: '#FBBF24', boxBg: '', uppercase: false, italic: false, weight: '700', stroke: '1px #000000', glow: '' }
    },
    {
      id: 'podcast-two-tone', name: 'Podcast Two-Tone', category: 'Podcast',
      tags: ['podcast', 'key moments', 'hinglish', 'modern'],
      font: 'Poppins', anim: 'pop', swatches: PALETTES[3],
      desc: 'Crisp two-line podcast layout with cyan/gold emphasis.',
      assBase: 'podcast-pro',
      preview: { bg: '#09090b', text: '#E2E8F0', accent: '#22D3EE', boxBg: '', uppercase: false, italic: false, weight: '700', stroke: '', glow: '' }
    },
    {
      id: 'realestate-luxury', name: 'Real Estate Luxury', category: 'Real Estate',
      tags: ['real estate', 'pro', 'modern', 'classic'],
      font: 'Playfair Display', anim: 'slide-up', swatches: PALETTES[2],
      desc: 'High-ticket villa & penthouse tour serif typography.',
      assBase: 'premium-editorial',
      preview: { bg: '#12100e', text: '#FFFFFF', accent: '#D4AF37', boxBg: '', uppercase: true, italic: false, weight: '700', stroke: '', glow: '' }
    },
    {
      id: 'realestate-modern', name: 'Real Estate Clean', category: 'Real Estate',
      tags: ['real estate', 'modern', 'subtitles', 'pro'],
      font: 'Inter', anim: 'fade', swatches: PALETTES[0],
      desc: 'Architectural minimal sans-serif for property reels.',
      assBase: 'minimal-light',
      preview: { bg: '#0f172a', text: '#F8FAFC', accent: '#38BDF8', boxBg: 'rgba(15,23,42,0.72)', uppercase: false, italic: false, weight: '600', stroke: '', glow: '' }
    },
    {
      id: 'hinglish-punch', name: 'Hinglish Punch', category: 'Hinglish',
      tags: ['hinglish', 'viral', 'shorts', 'creator'],
      font: 'Montserrat', anim: 'pop', swatches: PALETTES[1],
      desc: 'Built for Indian Reels — crisp Roman Hinglish word pops.',
      assBase: 'viral-word-pop',
      preview: { bg: '#111827', text: '#FFFFFF', accent: '#FFDE00', boxBg: '', uppercase: true, italic: false, weight: '900', stroke: '2px #000000', glow: '' }
    },
    {
      id: 'hinglish-devanagari', name: 'Hinglish / Hindi', category: 'Hinglish',
      tags: ['hinglish', 'subtitles', 'classic'],
      font: 'Noto Sans Devanagari', anim: 'fade', swatches: PALETTES[0],
      desc: 'Full Devanagari + Hinglish Unicode clarity with clean shadow.',
      assBase: 'hinglish-caption',
      preview: { bg: '#1c1917', text: '#FFFFFF', accent: '#FF9933', boxBg: '', uppercase: false, italic: false, weight: '700', stroke: '1px #000000', glow: '' }
    },
    {
      id: 'yellow-box-highlight', name: 'Yellow Word Box', category: 'Word Box',
      tags: ['word box', 'viral', 'shorts', 'hinglish'],
      font: 'Montserrat', anim: 'word-box', swatches: PALETTES[1],
      desc: 'Active spoken word pops inside a bright highlight box.',
      assBase: 'yellow-box-highlight',
      preview: { bg: '#141414', text: '#FFFFFF', accent: '#000000', boxBg: '#FACC15', uppercase: true, italic: false, weight: '900', stroke: '', glow: '' }
    },
    {
      id: 'red-box-pill', name: 'Red Pill Box', category: 'Word Box',
      tags: ['word box', 'viral', 'headliner', 'shorts'],
      font: 'Inter', anim: 'word-box', swatches: PALETTES[1],
      desc: 'High-CTR red pill highlight behind the active word.',
      assBase: 'boxed-caption',
      preview: { bg: '#09090b', text: '#FFFFFF', accent: '#FFFFFF', boxBg: '#EF4444', uppercase: true, italic: false, weight: '800', stroke: '', glow: '' }
    },
    {
      id: 'minimal-montserrat', name: 'Minimal Montserrat', category: 'Modern',
      tags: ['modern', 'classic', 'creator', 'podcast'],
      font: 'Montserrat', anim: 'fade', swatches: PALETTES[0],
      desc: 'Clean white Montserrat with golden keyword emphasis.',
      assBase: 'minimal-montserrat',
      preview: { bg: '#101018', text: '#FFFFFF', accent: '#FFD700', boxBg: '', uppercase: false, italic: false, weight: '600', stroke: '', glow: '' }
    },
    {
      id: 'yellow-karaoke', name: 'Yellow Karaoke', category: 'Shorts',
      tags: ['shorts', 'viral', 'hinglish', 'creator'],
      font: 'Montserrat', anim: 'karaoke', swatches: PALETTES[0],
      desc: 'Word-by-word active karaoke sweep in vivid yellow.',
      assBase: 'yellow-karaoke',
      preview: { bg: '#0c0c0c', text: '#FFFFFF', accent: '#FFD700', boxBg: '', uppercase: false, italic: false, weight: '800', stroke: '1px #000000', glow: '' }
    },
    {
      id: 'netflix-doc', name: 'Netflix Doc', category: 'Subtitles',
      tags: ['subtitles', 'classic', 'faceless', 'pro'],
      font: 'Inter', anim: 'fade', swatches: PALETTES[4],
      desc: 'Streaming documentary lower-third with crisp readability.',
      assBase: 'netflix-doc',
      preview: { bg: '#08080a', text: '#F1F5F9', accent: '#E50914', boxBg: 'rgba(0,0,0,0.78)', uppercase: false, italic: false, weight: '500', stroke: '', glow: '' }
    },
    {
      id: 'viral-word-pop', name: 'Viral Word Pop', category: 'Viral',
      tags: ['viral', 'shorts', 'hinglish', 'key moments'],
      font: 'Inter', anim: 'pop', swatches: PALETTES[0],
      desc: 'Each word scales in with snappy spring pop animation.',
      assBase: 'viral-word-pop',
      preview: { bg: '#1e1b4b', text: '#FFFFFF', accent: '#FFD700', boxBg: '', uppercase: true, italic: false, weight: '900', stroke: '2px #000000', glow: '' }
    },
    {
      id: 'typewriter', name: 'Typewriter Lab', category: 'Lab',
      tags: ['lab', 'faceless', 'effects', 'modern'],
      font: 'Courier New', anim: 'typewriter', swatches: PALETTES[3],
      desc: 'Terminal monospace typing reveal with blinking cursor.',
      assBase: 'typewriter',
      preview: { bg: '#022c22', text: '#34D399', accent: '#FFFFFF', boxBg: 'rgba(0,0,0,0.8)', uppercase: false, italic: false, weight: '700', stroke: '', glow: '' }
    },
    {
      id: 'modern-kinetic', name: 'Modern Kinetic', category: 'Key moments',
      tags: ['key moments', 'modern', 'viral', 'shorts'],
      font: 'Montserrat', anim: 'slide-up', swatches: PALETTES[1],
      desc: 'Fast kinetic upward snap with red/gold impact words.',
      assBase: 'modern-kinetic',
      preview: { bg: '#1e293b', text: '#FFFFFF', accent: '#FF3B30', boxBg: '', uppercase: true, italic: false, weight: '800', stroke: '', glow: '' }
    },
    {
      id: 'clean-subtitle', name: 'Clean Subtitle', category: 'Subtitles',
      tags: ['subtitles', 'classic', 'podcast', 'real estate'],
      font: 'Inter', anim: 'static', swatches: PALETTES[0],
      desc: 'Zero-clutter clean subtitle with subtle drop shadow.',
      assBase: 'clean-subtitle',
      preview: { bg: '#111827', text: '#FFFFFF', accent: '#CBD5E1', boxBg: '', uppercase: false, italic: false, weight: '600', stroke: '', glow: '' }
    },
    {
      id: 'gaming-captions', name: 'Gaming Neon', category: 'Effects',
      tags: ['effects', 'viral', 'shorts', 'lab'],
      font: 'Oswald', anim: 'shake', swatches: PALETTES[3],
      desc: 'Heavy Oswald condensed outline with electric neon pop.',
      assBase: 'gaming-captions',
      preview: { bg: '#030712', text: '#00F5FF', accent: '#FF0077', boxBg: '', uppercase: true, italic: false, weight: '900', stroke: '2px #000000', glow: '0 0 12px rgba(0,245,255,0.65)' }
    },
    {
      id: 'neon-captions', name: 'Cyber Neon', category: 'Effects',
      tags: ['effects', 'lab', 'faceless'],
      font: 'Space Grotesk', anim: 'glow', swatches: PALETTES[3],
      desc: 'Futuristic cyan & magenta glow for tech/AI reels.',
      assBase: 'neon-captions',
      preview: { bg: '#050510', text: '#00F5FF', accent: '#F472B6', boxBg: '', uppercase: false, italic: false, weight: '800', stroke: '', glow: '0 0 14px rgba(0,245,255,0.8)' }
    },
    {
      id: 'dynamic-bounce', name: 'Dynamic Bounce', category: 'Shorts',
      tags: ['shorts', 'viral', 'creator', 'hinglish'],
      font: 'Montserrat', anim: 'bounce', swatches: PALETTES[0],
      desc: 'Elastic word bounce synced to energetic speech.',
      assBase: 'dynamic-bounce',
      preview: { bg: '#111827', text: '#FFFFFF', accent: '#FBBF24', boxBg: '', uppercase: false, italic: false, weight: '800', stroke: '1px #000000', glow: '' }
    },
    {
      id: 'news-broadcast', name: 'Headliner News', category: 'Headliner',
      tags: ['headliner', 'subtitles', 'pro'],
      font: 'Inter', anim: 'slide-up', swatches: PALETTES[4],
      desc: 'Broadcast breaking-news lower third banner.',
      assBase: 'news-broadcast',
      preview: { bg: '#091540', text: '#FFFFFF', accent: '#EF4444', boxBg: '#DC2626', uppercase: true, italic: false, weight: '800', stroke: '', glow: '' }
    },
    {
      id: 'centered-impact', name: 'Centered Impact', category: 'Headliner',
      tags: ['headliner', 'viral', 'faceless', 'key moments'],
      font: 'Oswald', anim: 'pop', swatches: PALETTES[1],
      desc: 'Big centered hook statement for high retention.',
      assBase: 'centered-impact',
      preview: { bg: '#09090b', text: '#FFFFFF', accent: '#FFDE00', boxBg: 'rgba(0,0,0,0.6)', uppercase: true, italic: false, weight: '900', stroke: '', glow: '' }
    },
    {
      id: 'faceless-stoic', name: 'Faceless Stoic', category: 'Faceless',
      tags: ['faceless', 'pro', 'classic', 'effects'],
      font: 'Playfair Display', anim: 'blur-in', swatches: PALETTES[2],
      desc: 'Dark aesthetic serif for motivational & wealth reels.',
      assBase: 'documentary-highlight',
      preview: { bg: '#09090b', text: '#E7E5E4', accent: '#F59E0B', boxBg: '', uppercase: false, italic: true, weight: '700', stroke: '', glow: '0 0 10px rgba(245,158,11,0.35)' }
    },
    {
      id: 'gradient-accent', name: 'Gradient Pulse', category: 'Modern',
      tags: ['modern', 'creator', 'lab'],
      font: 'Poppins', anim: 'wave', swatches: PALETTES[3],
      desc: 'Smooth Poppins typography with electric cyan-purple accent.',
      assBase: 'gradient-accent',
      preview: { bg: '#0f172a', text: '#FFFFFF', accent: '#38BDF8', boxBg: '', uppercase: false, italic: false, weight: '700', stroke: '', glow: '' }
    },
    {
      id: 'boxed-caption', name: 'Glass Box', category: 'Word Box',
      tags: ['word box', 'modern', 'podcast', 'real estate'],
      font: 'Inter', anim: 'fade', swatches: PALETTES[0],
      desc: 'Frosted dark pill container with crisp white typography.',
      assBase: 'boxed-caption',
      preview: { bg: '#0f172a', text: '#FFFFFF', accent: '#FBBF24', boxBg: 'rgba(15,23,42,0.85)', uppercase: false, italic: false, weight: '700', stroke: '', glow: '' }
    }
  ];

  // Programmatic Generator for 270 more unique curated variations => 300 Total Templates!
  const ADJECTIVES = {
    'Modern': ['Sleek', 'Aero', 'Crisp', 'Studio', 'Nordic', 'Velvet', 'Linear', 'Zen', 'Glass', 'Minimal', 'Flux', 'Pure', 'Vibe', 'Aura', 'Luxe', 'Edge', 'Clean', 'Echo'],
    'Key moments': ['Punch', 'Flash', 'Spotlight', 'Climax', 'Pivot', 'Hook', 'Spark', 'Trigger', 'Peak', 'Snap', 'Drop', 'Focus', 'Strike', 'Shift', 'Core', 'Apex', 'Zoom', 'Beat'],
    'Viral': ['Hyper', 'Beast', 'Rocket', 'Blitz', 'Turbo', 'Boom', 'Algo', 'Trend', 'Smash', 'Hype', 'Fire', 'Storm', 'Surge', 'Volt', 'Max', 'Ultra', 'Pop', 'Bang'],
    'Classic': ['Cinema', 'Noir', 'Serif', 'Heritage', 'Vintage', 'Mono', 'Ivory', 'Timeless', 'Paper', 'Ink', 'Archive', 'Stage', 'Frame', 'Silver', 'Brass'],
    'Lab': ['Cyber', 'Matrix', 'Glitch', 'Quantum', 'Prism', 'Synth', 'Pixel', 'Vector', 'Proto', 'Orbit', 'Pulse', 'Laser', 'Holo', 'Binary', 'Node', 'Warp'],
    'Pro': ['Executive', 'Agency', 'Founder', 'Editorial', 'Bespoke', 'Monolith', 'Summit', 'Prestige', 'Vanguard', 'Master', 'Prime', 'Signature', 'Apex', 'Elite', 'Crown'],
    'Shorts': ['Rapid', 'Snappy', 'Quick', 'Swipe', 'Scroll', 'Loop', 'Reel', 'Shorty', 'Zip', 'Dash', 'Kinetic', 'Spring', 'Bounce', 'Flip', 'Jump', 'Hop'],
    'Creator': ['Vlog', 'Daily', 'Story', 'Indie', 'Streamer', 'Hustle', 'Creator', 'Channel', 'Candid', 'Raw', 'Behind', 'Spark', 'Journey', 'Voice', 'Talk'],
    'Effects': ['Neon', 'Chrome', 'Shadow', 'Outline', 'Flare', 'Bloom', 'Stroke', 'Halo', 'Ember', 'Frost', 'Plasma', 'Radiant', 'Electric', 'Vapor', 'Prism'],
    'Subtitles': ['Stream', 'Cinema', 'Docu', 'Broadcast', 'Caption', 'Clean', 'Theater', 'Wide', 'Screen', 'Track', 'Line', 'Clear', 'Soft', 'Plain'],
    'Faceless': ['Stoic', 'Wealth', 'Dark', 'Empire', 'Mindset', 'Shadow', 'Silent', 'Gold', 'Legend', 'Monk', 'Focus', 'Grind', 'Legacy', 'Vision', 'Power'],
    'Word Box': ['Pill', 'Block', 'Badge', 'Sticker', 'Tag', 'Highlight', 'Marker', 'Card', 'Chip', 'Tile', 'Bar', 'Banner', 'Stamp', 'Box', 'Patch'],
    'Headliner': ['Banner', 'Breaking', 'Headline', 'Title', 'Alert', 'Hook', 'Front', 'Cover', 'Masthead', 'Lead', 'Bold', 'Shout', 'Callout'],
    'Podcast': ['Mic', 'Studio', 'Episode', 'Table', 'Host', 'Guest', 'Lounge', 'Audio', 'Clip', 'Talk', 'Show', 'Cast', 'Booth', 'Deep', 'Round', 'Chat', 'Wave'],
    'Real Estate': ['Villa', 'Penthouse', 'Marble', 'Estate', 'Tower', 'Skyline', 'Luxury', 'Arch', 'Loft', 'Manor', 'Suite', 'Prime', 'View', 'Key'],
    'Hinglish': ['Desi', 'Mumbai', 'Delhi', 'Bhai', 'Masala', 'Swag', 'Jugaad', 'Pataka', 'Tadka', 'Dhamaka', 'Bindaas', 'Scene', 'Boss', 'Mast']
  };

  const NOUNS = ['Flow', 'Pop', 'Line', 'Cut', 'Tone', 'Sync', 'Drift', 'Glow', 'Edge', 'Wave', 'Note', 'Cast', 'Grid', 'Spark', 'Look'];
  const FONTS = ['Montserrat', 'Inter', 'Poppins', 'Playfair Display', 'Oswald', 'Space Grotesk', 'JetBrains Mono', 'Georgia'];
  const ANIMS = ['pop', 'karaoke', 'bounce', 'slide-up', 'fade', 'glow', 'roll', 'word-box', 'blur-in', 'wave'];
  const DARK_BGS = ['#0c0c10', '#111827', '#0f172a', '#18181b', '#141418', '#09090b', '#1c1917', '#1e1b4b', '#042f2e'];

  const GENERATED = [];
  const catList = CATEGORIES.filter(c => c !== 'All');
  let counter = 0;

  while (SIGNATURE_TEMPLATES.length + GENERATED.length < 300) {
    const cat = catList[counter % catList.length];
    const adjPool = ADJECTIVES[cat] || ADJECTIVES['Modern'];
    const adj = adjPool[Math.floor(counter / catList.length) % adjPool.length];
    const noun = NOUNS[(counter * 3 + Math.floor(counter / catList.length)) % NOUNS.length];
    const palette = PALETTES[counter % PALETTES.length];
    const font = (cat === 'Real Estate' || cat === 'Faceless' || cat === 'Classic')
      ? (counter % 2 === 0 ? 'Playfair Display' : 'Montserrat')
      : (cat === 'Podcast' ? (counter % 2 === 0 ? 'Poppins' : 'Inter')
      : (cat === 'Lab' ? (counter % 2 === 0 ? 'Space Grotesk' : 'JetBrains Mono')
      : FONTS[counter % FONTS.length]));
    const anim = cat === 'Word Box' ? 'word-box' : (cat === 'Effects' ? 'glow' : ANIMS[counter % ANIMS.length]);
    const isWordBox = cat === 'Word Box' || anim === 'word-box';
    const isUpper = ['Viral', 'Headliner', 'Shorts', 'Hinglish'].includes(cat) || counter % 3 === 0;
    const isItalic = (font === 'Playfair Display' && counter % 2 === 1);
    const accent = palette[1 + (counter % (palette.length - 1))];
    const name = `${adj} ${noun}`;
    const id = `${cat.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${adj.toLowerCase()}-${noun.toLowerCase()}-${counter + 1}`;

    let assBase = 'minimal-montserrat';
    if (isWordBox) assBase = 'yellow-box-highlight';
    else if (anim === 'karaoke' || anim === 'roll') assBase = 'yellow-karaoke';
    else if (anim === 'pop' || anim === 'bounce') assBase = 'viral-word-pop';
    else if (anim === 'glow') assBase = 'neon-captions';
    else if (font === 'Playfair Display') assBase = 'premium-editorial';
    else if (cat === 'Subtitles') assBase = 'clean-subtitle';
    else if (cat === 'Podcast') assBase = 'podcast-pro';

    GENERATED.push({
      id,
      name,
      category: cat,
      tags: [cat.toLowerCase(), font.toLowerCase(), anim, isUpper ? 'uppercase' : 'clean', 'hinglish'],
      font,
      anim,
      swatches: palette,
      desc: `${cat} style • ${font} • ${anim} animation.`,
      assBase,
      preview: {
        bg: DARK_BGS[counter % DARK_BGS.length],
        text: palette[0],
        accent,
        boxBg: isWordBox ? accent : (cat === 'Subtitles' && counter % 2 === 0 ? 'rgba(0,0,0,0.75)' : ''),
        uppercase: isUpper,
        italic: isItalic,
        weight: isUpper ? '900' : '700',
        stroke: (cat === 'Viral' || cat === 'Shorts' || cat === 'Hinglish') ? '2px #000000' : '',
        glow: anim === 'glow' ? `0 0 12px ${accent}` : ''
      }
    });
    counter++;
  }

  window.CAPTION_TEMPLATE_CATEGORIES = CATEGORIES;
  window.CAPTION_TEMPLATES = [...SIGNATURE_TEMPLATES, ...GENERATED];
})();
