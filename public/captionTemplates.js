// ============================================================================
// 300-STYLE ANIMATED CAPTION ENGINE & PRESET LIBRARY
// 15 Categories × 20 Styles = Exactly 300 Named, Distinguishable Presets
// + 40 Composable Animation Primitives
// ============================================================================
(function () {
  const CATEGORIES = [
    'All',
    'Clean and Minimal',
    'Podcast and Interview',
    'Viral Word Pop and Bounce',
    'Karaoke and Word-by-Word',
    'Marker and Keyword Highlight',
    'Neon, Glow and Cyber',
    'Cinematic and Editorial',
    'Slide, Mask and Motion',
    '3D and Depth',
    'Typewriter and Text Reveal',
    'Playful, Doodle and Creative',
    'News and Educational',
    'Reels, Stories and Status',
    'Indian, Hindi and Hinglish',
    'Experimental and Advanced Motion',
    'Cinematic Dynamic'
  ];

  const ANIMATION_PRIMITIVES = [
    'fade-in', 'fade-out', 'scale-in', 'scale-out', 'spring-pop', 'elastic-bounce',
    'slide-up', 'slide-down', 'slide-left', 'slide-right', 'zoom-in', 'zoom-out',
    'rotate-in', 'flip-in', 'blur-in', 'blur-out', 'mask-reveal', 'wipe-reveal',
    'typewriter', 'char-stagger', 'word-stagger', 'karaoke-fill', 'marker-reveal',
    'underline-sweep', 'glow-pulse', 'shadow-reveal', 'glitch', 'rgb-split',
    '3d-extrusion', 'perspective-tilt', 'particle-entrance', 'wave-movement',
    'text-scatter', 'scramble-reveal', 'handwriting-reveal', 'bounce-out',
    'shrink-out', 'drop-out', 'motion-blur', 'highlight-tracking'
  ];

  const SWATCHES = ['#FFFFFF', '#FBBF24', '#38BDF8', '#34D399', '#F472B6'];

  // Compact tuple format per preset:
  // [id, name, desc, font, weight, italic, upper, color, activeColor, bgColor, bgOpacity, outlineW, outlineColor, glow, entryAnim, exitAnim, highlightAnim, activeTreatment, borderRadius, letterSpacing]
  const RAW_CATEGORIES = {
    'Clean and Minimal': [
      ['001-clean-slate', 'Clean Slate', 'White modern sans-serif, soft shadow, gentle fade.', 'Inter', '600', 0, 0, '#FFFFFF', '#E2E8F0', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['002-soft-lower-third', 'Soft Lower Third', 'Translucent dark strip, smooth upward entrance.', 'Inter', '600', 0, 0, '#F8FAFC', '#38BDF8', '#0F172A', 0.72, 0, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'color', 8, 0.3],
      ['003-editorial-baseline', 'Editorial Baseline', 'Refined typography, subtle tracking and line reveal.', 'Playfair Display', '600', 0, 0, '#F8FAFC', '#D4AF37', '#000000', 0, 0, '#000000', '', 'mask-reveal', 'fade-out', 'underline-sweep', 'underline', 0, 1.2],
      ['004-centered-transcript', 'Centered Transcript', 'Centered readable text, sequential fade.', 'Inter', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0.35, 1, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 10, 0],
      ['005-thin-outline', 'Thin Outline', 'White lettering with a fine dark outline, fade-in.', 'Montserrat', '700', 0, 0, '#FFFFFF', '#FACC15', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.4],
      ['006-quiet-capsule', 'Quiet Capsule', 'Rounded dark translucent background, scale-in.', 'Poppins', '600', 0, 0, '#FFFFFF', '#34D399', '#09090B', 0.78, 0, '#000000', '', 'scale-in', 'shrink-out', 'highlight-tracking', 'color', 999, 0],
      ['007-airy-two-line', 'Airy Two-Line', 'Two-line layout, gentle staggered upward movement.', 'Inter', '500', 0, 0, '#F1F5F9', '#FBBF24', '#000000', 0, 1, '#000000', '', 'slide-up', 'fade-out', 'word-stagger', 'color', 0, 0.5],
      ['008-mono-transcript', 'Mono Transcript', 'Monospaced text, cursor-inspired reveal.', 'JetBrains Mono', '600', 0, 0, '#E2E8F0', '#22D3EE', '#0F172A', 0.65, 0, '#000000', '', 'typewriter', 'fade-out', 'highlight-tracking', 'color', 6, 0.2],
      ['009-documentary-whisper', 'Documentary Whisper', 'Small clean typography, slow dissolve.', 'Inter', '400', 0, 0, '#E2E8F0', '#FFFFFF', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.8],
      ['010-selective-bold', 'Selective Bold', 'Regular sentence with one bold active word.', 'Montserrat', '500', 0, 0, '#E2E8F0', '#FFFFFF', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'spring-pop', 'bold', 0, 0],
      ['011-split-sentence', 'Split Sentence', 'Sentence divided into two lines with staggered appearance.', 'Poppins', '600', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['012-left-accent-rail', 'Left Accent Rail', 'Vertical accent line, text slides in from left.', 'Inter', '700', 0, 0, '#FFFFFF', '#6366F1', '#0F172A', 0.75, 0, '#000000', '', 'slide-left', 'fade-out', 'highlight-tracking', 'rail', 6, 0],
      ['013-subtitle-ribbon', 'Subtitle Ribbon', 'Simple full-width subtitle strip, horizontal reveal.', 'Inter', '600', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0.82, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.2],
      ['014-warm-paper', 'Warm Paper', 'Cream text and understated shadow, soft fade.', 'Georgia', '600', 0, 0, '#FDF6E2', '#F59E0B', '#1C1917', 0.45, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 8, 0.3],
      ['015-silver-clarity', 'Silver Clarity', 'Cool white text, subtle glow and clean fade.', 'Inter', '600', 0, 0, '#F1F5F9', '#38BDF8', '#000000', 0, 1, '#000000', '0 0 10px rgba(255,255,255,0.45)', 'fade-in', 'fade-out', 'glow-pulse', 'glow', 0, 0.4],
      ['016-modern-sans', 'Modern Sans', 'Contemporary sans-serif, animated weight transition.', 'Space Grotesk', '600', 0, 0, '#FFFFFF', '#A855F7', '#000000', 0, 1, '#000000', '', 'scale-in', 'fade-out', 'spring-pop', 'bold', 0, 0],
      ['017-slim-capitals', 'Slim Capitals', 'Thin uppercase typography, letter-by-letter reveal.', 'Montserrat', '400', 0, 1, '#F8FAFC', '#FBBF24', '#000000', 0, 1, '#000000', '', 'char-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 2.2],
      ['018-italic-aside', 'Italic Aside', 'Subtle italic text, gentle horizontal movement.', 'Playfair Display', '500', 1, 0, '#F8FAFC', '#F472B6', '#000000', 0, 1, '#000000', '', 'slide-right', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['019-quiet-karaoke', 'Quiet Karaoke', 'Minimal active-word colour transition.', 'Inter', '600', 0, 0, '#94A3B8', '#FFFFFF', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['020-transcript-card', 'Transcript Card', 'Compact subtitle card with soft scale entrance.', 'Inter', '600', 0, 0, '#FFFFFF', '#34D399', '#111827', 0.85, 0, '#000000', '', 'scale-in', 'shrink-out', 'highlight-tracking', 'color', 12, 0]
    ],
    'Podcast and Interview': [
      ['021-studio-host', 'Studio Host', 'Bold white captions, active-word punch.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'spring-pop', 'fade-out', 'spring-pop', 'color', 0, 0],
      ['022-mic-check', 'Mic Check', 'Condensed typography, small audio-synchronized pulses.', 'Oswald', '700', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'glow-pulse', 'color', 0, 0.8],
      ['023-guest-spotlight', 'Guest Spotlight', 'Guest active words highlighted with a luminous accent.', 'Poppins', '700', 0, 0, '#F8FAFC', '#34D399', '#000000', 0, 1, '#000000', '0 0 12px rgba(52,211,153,0.55)', 'fade-in', 'fade-out', 'glow-pulse', 'glow', 0, 0],
      ['024-duo-dialogue', 'Duo Dialogue', 'Alternating coloured caption treatment for two speakers.', 'Inter', '700', 0, 0, '#38BDF8', '#FBBF24', '#0F172A', 0.65, 0, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'duo', 10, 0],
      ['025-conversation-rail', 'Conversation Rail', 'Left-aligned text with an animated side indicator.', 'Inter', '700', 0, 0, '#FFFFFF', '#F43F5E', '#09090B', 0.72, 0, '#000000', '', 'slide-left', 'fade-out', 'highlight-tracking', 'rail', 8, 0],
      ['026-golden-hour-talk', 'Golden Hour Talk', 'Warm gold highlight, soft fade and glow.', 'Montserrat', '700', 0, 0, '#FEF3C7', '#F59E0B', '#000000', 0, 1, '#000000', '0 0 10px rgba(245,158,11,0.5)', 'fade-in', 'fade-out', 'glow-pulse', 'color', 0, 0.3],
      ['027-warm-interview', 'Warm Interview', 'Large cream captions with subtle upward entrance.', 'Playfair Display', '700', 0, 0, '#FDF6E2', '#FBBF24', '#000000', 0, 1, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'color', 0, 0.2],
      ['028-founder-quote', 'Founder Quote', 'Editorial quotation marks and smooth line reveal.', 'Playfair Display', '700', 1, 0, '#FFFFFF', '#D4AF37', '#18181B', 0.6, 0, '#000000', '', 'mask-reveal', 'fade-out', 'highlight-tracking', 'quote', 12, 0.4],
      ['029-deep-talk', 'Deep Talk', 'Elegant serif and restrained active-word highlight.', 'Playfair Display', '600', 0, 0, '#E2E8F0', '#FBBF24', '#000000', 0, 1, '#000000', '', 'blur-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.5],
      ['030-waveform-caption', 'Waveform Caption', 'Captions appear with a small audio-reactive visual pulse.', 'Poppins', '700', 0, 0, '#FFFFFF', '#22D3EE', '#0F172A', 0.7, 0, '#000000', '', 'wave-movement', 'fade-out', 'glow-pulse', 'color', 10, 0],
      ['031-speaker-pulse', 'Speaker Pulse', 'Active spoken word expands slightly on arrival.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FACC15', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'spring-pop', 'scale', 0, 0],
      ['032-host-vs-guest', 'Host vs Guest', 'Two speaker colours and alternating directional transitions.', 'Poppins', '700', 0, 0, '#FFFFFF', '#A855F7', '#111827', 0.75, 0, '#000000', '', 'slide-right', 'fade-out', 'highlight-tracking', 'duo', 10, 0],
      ['033-podcast-nameplate', 'Podcast Nameplate', 'Caption card with a compact speaker label.', 'Inter', '700', 0, 0, '#FFFFFF', '#F97316', '#09090B', 0.85, 0, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'badge', 10, 0],
      ['034-roundtable-stack', 'Roundtable Stack', 'Multiple speakers in separate stacked caption styles.', 'Inter', '700', 0, 0, '#F8FAFC', '#10B981', '#1E293B', 0.8, 0, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 8, 0],
      ['035-qa-exchange', 'Q&A Exchange', 'Question and answer use distinct animation treatments.', 'Poppins', '700', 0, 0, '#FFFFFF', '#38BDF8', '#0F172A', 0.7, 0, '#000000', '', 'flip-in', 'fade-out', 'highlight-tracking', 'color', 10, 0],
      ['036-midnight-studio', 'Midnight Studio', 'Charcoal panel with cool blue typography and glow.', 'Space Grotesk', '700', 0, 0, '#E0F2FE', '#38BDF8', '#09090B', 0.88, 0, '#000000', '0 0 10px rgba(56,189,248,0.45)', 'fade-in', 'fade-out', 'glow-pulse', 'glow', 12, 0.2],
      ['037-analog-interview', 'Analog Interview', 'Vintage typography with a gentle film-like dissolve.', 'Georgia', '700', 0, 0, '#FEF3C7', '#EF4444', '#000000', 0, 1, '#000000', '', 'blur-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.4],
      ['038-host-emphasis', 'Host Emphasis', 'Strong active keyword and subtle scale punch.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 2, '#000000', '', 'spring-pop', 'fade-out', 'spring-pop', 'color', 0, 0.3],
      ['039-teleprompter-flow', 'Teleprompter Flow', 'Continuous readable lines with smooth vertical movement.', 'Inter', '600', 0, 0, '#F1F5F9', '#FBBF24', '#000000', 0.5, 0, '#000000', '', 'slide-up', 'slide-down', 'karaoke-fill', 'color', 8, 0],
      ['040-longform-companion', 'Longform Companion', 'Restrained two-line subtitles with steady timing.', 'Inter', '500', 0, 0, '#FFFFFF', '#94A3B8', '#000000', 0.6, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 6, 0.2]
    ],
    'Viral Word Pop and Bounce': [
      ['041-bounce-burst', 'Bounce Burst', 'Each active word bounces into position.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 3, '#000000', '', 'elastic-bounce', 'shrink-out', 'elastic-bounce', 'scale', 0, 0.5],
      ['042-word-slam', 'Word Slam', 'Large bold text slams down with overshoot.', 'Oswald', '900', 0, 1, '#FFFFFF', '#FF3B30', '#000000', 0, 3, '#000000', '', 'zoom-in', 'drop-out', 'spring-pop', 'scale', 0, 0.6],
      ['043-elastic-pop', 'Elastic Pop', 'Spring-based scale entrance.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '', 'spring-pop', 'bounce-out', 'spring-pop', 'scale', 0, 0],
      ['044-double-tap', 'Double Tap', 'Two quick scale pulses before settling.', 'Inter', '900', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#000000', '', 'spring-pop', 'fade-out', 'elastic-bounce', 'scale', 0, 0],
      ['045-spring-stack', 'Spring Stack', 'Words enter separately with elastic movement.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'word-stagger', 'shrink-out', 'elastic-bounce', 'scale', 0, 0],
      ['046-micro-punch', 'Micro Punch', 'Small punch animation on keywords.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'spring-pop', 'scale', 0, 0],
      ['047-comic-impact', 'Comic Impact', 'Large comic lettering and explosive scale entrance.', 'Oswald', '900', 0, 1, '#FFDE00', '#FF0077', '#000000', 0, 4, '#000000', '', 'elastic-bounce', 'bounce-out', 'spring-pop', 'scale', 0, 0.8],
      ['048-stomp-reveal', 'Stomp Reveal', 'Words drop down and settle with a bounce.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#F97316', '#000000', 0, 3, '#000000', '', 'slide-down', 'drop-out', 'elastic-bounce', 'scale', 0, 0],
      ['049-pop-cascade', 'Pop Cascade', 'Sequential word pops with short delays.', 'Inter', '900', 0, 1, '#FFFFFF', '#A855F7', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'spring-pop', 'scale', 0, 0],
      ['050-jump-cut-words', 'Jump-Cut Words', 'Hard, crisp word transitions.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '', 'scale-in', 'scale-out', 'highlight-tracking', 'color', 0, 0],
      ['051-zoom-burst', 'Zoom Burst', 'Text rapidly zooms into place.', 'Oswald', '900', 0, 1, '#FFFFFF', '#22D3EE', '#000000', 0, 3, '#000000', '', 'zoom-in', 'zoom-out', 'spring-pop', 'scale', 0, 0.5],
      ['052-rapid-fire', 'Rapid Fire', 'Fast sequential keyword animations.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0, 3, '#000000', '', 'word-stagger', 'shrink-out', 'spring-pop', 'color', 0, 0],
      ['053-tilt-pop', 'Tilt Pop', 'Slight rotation followed by a stable landing.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 3, '#000000', '', 'rotate-in', 'fade-out', 'spring-pop', 'scale', 0, 0],
      ['054-jelly-bounce', 'Jelly Bounce', 'Flexible spring movement with gentle overshoot.', 'Poppins', '800', 0, 0, '#FFFFFF', '#F472B6', '#000000', 0, 2, '#000000', '', 'elastic-bounce', 'bounce-out', 'elastic-bounce', 'scale', 0, 0],
      ['055-bubble-pop', 'Bubble Pop', 'Rounded bubble typography that pops into view.', 'Poppins', '900', 0, 0, '#FFFFFF', '#38BDF8', '#1E1B4B', 0.75, 2, '#000000', '', 'spring-pop', 'shrink-out', 'spring-pop', 'pill', 999, 0],
      ['056-fly-in-frenzy', 'Fly-In Frenzy', 'Words fly in from alternating directions.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#34D399', '#000000', 0, 3, '#000000', '', 'slide-left', 'slide-right', 'spring-pop', 'color', 0, 0],
      ['057-punchline-drop', 'Punchline Drop', 'Last important word drops dramatically.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FFDE00', '#000000', 0, 3, '#000000', '', 'slide-down', 'drop-out', 'elastic-bounce', 'scale', 0, 0],
      ['058-pulse-scale', 'Pulse Scale', 'Active words grow and settle rhythmically.', 'Inter', '900', 0, 1, '#FFFFFF', '#FACC15', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'glow-pulse', 'scale', 0, 0],
      ['059-beat-snap', 'Beat Snap', 'Word entrances synchronized with audio beat markers.', 'Oswald', '900', 0, 1, '#FFFFFF', '#00F5FF', '#000000', 0, 3, '#000000', '', 'spring-pop', 'scale-out', 'spring-pop', 'scale', 0, 0.4],
      ['060-shout-stack', 'Shout Stack', 'Large stacked uppercase words with staggered entrances.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FF3B30', '#000000', 0, 4, '#000000', '', 'word-stagger', 'drop-out', 'elastic-bounce', 'scale', 0, 0.5]
    ],
    'Karaoke and Word-by-Word': [
      ['061-classic-karaoke', 'Classic Karaoke', 'Active word changes colour as spoken.', 'Montserrat', '800', 0, 0, '#94A3B8', '#FFD700', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['062-gold-sweep', 'Gold Sweep', 'Gold fill sweeps across each active word.', 'Montserrat', '800', 0, 1, '#CBD5E1', '#FBBF24', '#000000', 0, 2, '#000000', '0 0 8px rgba(251,191,36,0.4)', 'fade-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0.3],
      ['063-dual-tone-sweep', 'Dual Tone Sweep', 'Two-tone colour progression through text.', 'Poppins', '800', 0, 0, '#38BDF8', '#F472B6', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['064-rolling-highlight', 'Rolling Highlight', 'Highlight moves between spoken words.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'karaoke', 0, 0],
      ['065-fill-meter', 'Fill Meter', 'Text fill progresses continuously during speech.', 'Inter', '800', 0, 0, '#64748B', '#34D399', '#000000', 0, 2, '#000000', '', 'wipe-reveal', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['066-syllable-sweep', 'Syllable Sweep', 'Visual progression follows syllable timing.', 'Poppins', '700', 0, 0, '#E2E8F0', '#FACC15', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['067-word-chase', 'Word Chase', 'Each highlighted word replaces the previous one.', 'Montserrat', '800', 0, 1, '#94A3B8', '#FFFFFF', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'highlight-tracking', 'karaoke', 0, 0],
      ['068-progressive-underline', 'Progressive Underline', 'Animated underline follows the spoken word.', 'Inter', '700', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'underline-sweep', 'underline', 0, 0],
      ['069-neon-karaoke', 'Neon Karaoke', 'Active word receives a coloured neon glow.', 'Space Grotesk', '800', 0, 0, '#CBD5E1', '#00F5FF', '#000000', 0, 1, '#000000', '0 0 14px rgba(0,245,255,0.8)', 'fade-in', 'fade-out', 'glow-pulse', 'karaoke', 0, 0],
      ['070-reverse-fill', 'Reverse Fill', 'Dark-to-light reveal across each word.', 'Montserrat', '800', 0, 0, '#475569', '#FFFFFF', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['071-gradient-sweep', 'Gradient Sweep', 'Gradient colour travels across active text.', 'Poppins', '800', 0, 0, '#FFFFFF', '#A855F7', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'karaoke-fill', 'gradient', 0, 0],
      ['072-active-word-pill', 'Active Word Pill', 'Active word receives an animated rounded background.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#000000', '#FACC15', 1, 0, '#000000', '', 'spring-pop', 'fade-out', 'highlight-tracking', 'word-box', 10, 0],
      ['073-beat-locked-fill', 'Beat-Locked Fill', 'Highlight transitions follow detected rhythm markers.', 'Oswald', '800', 0, 1, '#94A3B8', '#FF3B30', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0.4],
      ['074-soft-glow-karaoke', 'Soft Glow Karaoke', 'Low-intensity luminous active-word transition.', 'Inter', '700', 0, 0, '#CBD5E1', '#FDE047', '#000000', 0, 1, '#000000', '0 0 10px rgba(253,224,71,0.5)', 'fade-in', 'fade-out', 'glow-pulse', 'karaoke', 0, 0],
      ['075-letter-fill', 'Letter Fill', 'Individual characters receive progressive colour fill.', 'Montserrat', '800', 0, 0, '#94A3B8', '#34D399', '#000000', 0, 2, '#000000', '', 'char-stagger', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0.2],
      ['076-phrase-progress', 'Phrase Progress', 'Each phrase fills progressively from beginning to end.', 'Inter', '700', 0, 0, '#94A3B8', '#FFFFFF', '#000000', 0, 1, '#000000', '', 'wipe-reveal', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['077-rainbow-sweep', 'Rainbow Sweep', 'Moving multi-colour fill on spoken words.', 'Poppins', '800', 0, 0, '#FFFFFF', '#EC4899', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'wave-movement', 'gradient', 0, 0],
      ['078-minimal-active-tint', 'Minimal Active Tint', 'Active word receives only a subtle tint change.', 'Inter', '600', 0, 0, '#E2E8F0', '#38BDF8', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'karaoke', 0, 0],
      ['079-double-line-karaoke', 'Double-Line Karaoke', 'Two-line text with independently highlighted active words.', 'Montserrat', '700', 0, 0, '#CBD5E1', '#FBBF24', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['080-follow-the-voice', 'Follow-the-Voice', 'Active word highlight follows word timestamps precisely.', 'Poppins', '800', 0, 0, '#94A3B8', '#22D3EE', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'karaoke', 0, 0]
    ],
    'Marker and Keyword Highlight': [
      ['081-yellow-marker', 'Yellow Marker', 'Animated yellow highlighter behind important words.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#000000', '#FACC15', 1, 0, '#000000', '', 'marker-reveal', 'fade-out', 'marker-reveal', 'word-box', 6, 0],
      ['082-pink-marker', 'Pink Marker', 'Pink marker stroke and active-word emphasis.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FFFFFF', '#EC4899', 1, 0, '#000000', '', 'marker-reveal', 'fade-out', 'marker-reveal', 'word-box', 6, 0],
      ['083-blue-highlighter', 'Blue Highlighter', 'Blue rectangular highlight sweeps underneath text.', 'Inter', '800', 0, 0, '#FFFFFF', '#FFFFFF', '#2563EB', 1, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'marker-reveal', 'word-box', 4, 0],
      ['084-brush-stroke', 'Brush Stroke', 'Hand-painted brush background reveals beneath keywords.', 'Playfair Display', '800', 0, 0, '#FFFFFF', '#000000', '#F59E0B', 0.95, 0, '#000000', '', 'handwriting-reveal', 'fade-out', 'marker-reveal', 'word-box', 12, 0],
      ['085-underline-swipe', 'Underline Swipe', 'Fast animated underline beneath important words.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'underline-sweep', 'fade-out', 'underline-sweep', 'underline', 0, 0],
      ['086-circle-the-word', 'Circle the Word', 'Hand-drawn circle forms around an active keyword.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'highlight-tracking', 'circle', 999, 0],
      ['087-corner-brackets', 'Corner Brackets', 'Animated corner brackets frame important terms.', 'Space Grotesk', '700', 0, 1, '#FFFFFF', '#22D3EE', '#000000', 0, 1, '#000000', '', 'scale-in', 'fade-out', 'highlight-tracking', 'brackets', 0, 0.5],
      ['088-highlight-tape', 'Highlight Tape', 'Text appears on a coloured tape-like strip.', 'Montserrat', '900', 0, 1, '#000000', '#EF4444', '#FDE047', 0.95, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'marker-reveal', 'tape', 2, 0],
      ['089-chalk-underline', 'Chalk Underline', 'Chalk-texture underline grows under spoken words.', 'Georgia', '700', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 1, '#000000', '', 'underline-sweep', 'fade-out', 'underline-sweep', 'underline', 0, 0],
      ['090-marker-reveal', 'Marker Reveal', 'Marker stroke reveals the keyword from left to right.', 'Inter', '800', 0, 0, '#FFFFFF', '#000000', '#34D399', 1, 0, '#000000', '', 'marker-reveal', 'fade-out', 'marker-reveal', 'word-box', 6, 0],
      ['091-keyword-spotlight', 'Keyword Spotlight', 'Background dims slightly as important text becomes prominent.', 'Montserrat', '800', 0, 0, '#94A3B8', '#FFFFFF', '#000000', 0.55, 1, '#000000', '0 0 12px rgba(255,255,255,0.6)', 'fade-in', 'fade-out', 'spring-pop', 'color', 10, 0],
      ['092-boxed-keyword', 'Boxed Keyword', 'Important word receives a sharp rectangular frame.', 'Oswald', '800', 0, 1, '#FFFFFF', '#FFFFFF', '#EF4444', 1, 0, '#000000', '', 'scale-in', 'fade-out', 'highlight-tracking', 'word-box', 2, 0.5],
      ['093-split-colour-phrase', 'Split Colour Phrase', 'Different parts of a sentence use contrasting colours.', 'Montserrat', '800', 0, 0, '#38BDF8', '#FBBF24', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['094-bold-keyword-lock', 'Bold Keyword Lock', 'Important words remain bold while other text is regular.', 'Inter', '500', 0, 0, '#CBD5E1', '#FFFFFF', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'spring-pop', 'bold', 0, 0],
      ['095-highlighter-drag', 'Highlighter Drag', 'Moving highlight follows the active word.', 'Poppins', '800', 0, 0, '#FFFFFF', '#000000', '#A3E635', 1, 0, '#000000', '', 'slide-left', 'fade-out', 'marker-reveal', 'word-box', 8, 0],
      ['096-wipe-banner', 'Wipe Banner', 'Coloured banner wipes in behind the phrase.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FDE047', '#4F46E5', 0.92, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 8, 0.4],
      ['097-handdrawn-circle', 'Handdrawn Circle', 'Imperfect hand-drawn circular emphasis.', 'Georgia', '700', 0, 0, '#FFFFFF', '#FB7185', '#000000', 0, 1, '#000000', '', 'handwriting-reveal', 'fade-out', 'highlight-tracking', 'circle', 999, 0],
      ['098-sticky-note-word', 'Sticky Note Word', 'Keyword appears on a small sticky-note card.', 'Poppins', '800', 0, 0, '#FFFFFF', '#1E293B', '#FEF08A', 1, 0, '#000000', '', 'rotate-in', 'fade-out', 'spring-pop', 'word-box', 4, 0],
      ['099-redaction-reveal', 'Redaction Reveal', 'Text is progressively revealed from a masking strip.', 'JetBrains Mono', '700', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0.9, 0, '#000000', '', 'mask-reveal', 'fade-out', 'wipe-reveal', 'banner', 2, 0.5],
      ['100-focus-window', 'Focus Window', 'A visual frame isolates the active phrase.', 'Inter', '700', 0, 0, '#FFFFFF', '#38BDF8', '#0F172A', 0.78, 1, '#38BDF8', '', 'scale-in', 'fade-out', 'highlight-tracking', 'border', 10, 0]
    ],
    'Neon, Glow and Cyber': [
      ['101-electric-cyan', 'Electric Cyan', 'Cyan glow with a fast fade and pulse.', 'Space Grotesk', '800', 0, 1, '#00F5FF', '#FFFFFF', '#000000', 0, 1, '#000000', '0 0 16px #00F5FF', 'fade-in', 'fade-out', 'glow-pulse', 'glow', 0, 0.5],
      ['102-magenta-tube', 'Magenta Tube', 'Magenta neon outline with flicker entrance.', 'Montserrat', '900', 0, 1, '#F472B6', '#FFFFFF', '#000000', 0, 2, '#BE185D', '0 0 16px #EC4899', 'glitch', 'fade-out', 'glow-pulse', 'glow', 0, 0.4],
      ['103-lime-signal', 'Lime Signal', 'Acid-green lettering with controlled glow.', 'Space Grotesk', '800', 0, 1, '#A3E635', '#FFFFFF', '#000000', 0, 1, '#000000', '0 0 14px #84CC16', 'scale-in', 'fade-out', 'glow-pulse', 'glow', 0, 0.3],
      ['104-violet-halo', 'Violet Halo', 'Purple halo around active words.', 'Poppins', '800', 0, 0, '#FFFFFF', '#C084FC', '#000000', 0, 1, '#000000', '0 0 16px #A855F7', 'blur-in', 'blur-out', 'glow-pulse', 'glow', 0, 0],
      ['105-neon-outline', 'Neon Outline', 'Hollow luminous text with animated reveal.', 'Oswald', '900', 0, 1, '#00F5FF', '#FF0077', '#000000', 0, 2, '#00F5FF', '0 0 12px #00F5FF', 'wipe-reveal', 'fade-out', 'glow-pulse', 'outline', 0, 1],
      ['106-edge-glow', 'Edge Glow', 'Thin luminous edges around bold typography.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#38BDF8', '0 0 12px #38BDF8', 'fade-in', 'fade-out', 'glow-pulse', 'glow', 0, 0],
      ['107-soft-aura', 'Soft Aura', 'Diffused glow with subtle opacity movement.', 'Inter', '700', 0, 0, '#FFFFFF', '#FDE047', '#000000', 0, 0, '#000000', '0 0 18px rgba(255,255,255,0.75)', 'blur-in', 'blur-out', 'glow-pulse', 'glow', 0, 0.3],
      ['108-laser-type', 'Laser Type', 'Thin neon text with horizontal scanning entrance.', 'Space Grotesk', '600', 0, 1, '#22D3EE', '#F43F5E', '#000000', 0, 0, '#000000', '0 0 10px #22D3EE', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'glow', 0, 1.5],
      ['109-cyber-grid', 'Cyber Grid', 'Text appears over a subtle digital grid treatment.', 'JetBrains Mono', '700', 0, 1, '#38BDF8', '#FACC15', '#020617', 0.85, 1, '#0EA5E9', '0 0 10px rgba(56,189,248,0.5)', 'scramble-reveal', 'fade-out', 'glitch', 'border', 6, 0.5],
      ['110-night-sign', 'Night Sign', 'Neon sign lighting effect with short flicker.', 'Montserrat', '800', 0, 1, '#FB7185', '#FFFFFF', '#000000', 0, 1, '#000000', '0 0 16px #F43F5E', 'glitch', 'fade-out', 'glow-pulse', 'glow', 0, 0.5],
      ['111-pulse-neon', 'Pulse Neon', 'Active keywords produce a rhythmic light pulse.', 'Poppins', '800', 0, 0, '#FFFFFF', '#00F5FF', '#000000', 0, 1, '#000000', '0 0 14px #00F5FF', 'scale-in', 'fade-out', 'glow-pulse', 'glow', 0, 0],
      ['112-chrome-glow', 'Chrome Glow', 'Metallic lettering with coloured light reflection.', 'Oswald', '900', 0, 1, '#E2E8F0', '#38BDF8', '#000000', 0, 2, '#334155', '0 0 14px rgba(226,232,240,0.6)', 'shadow-reveal', 'fade-out', 'glow-pulse', 'glow', 0, 0.6],
      ['113-arcade-light', 'Arcade Light', 'Bright arcade typography with pixel-style entrances.', 'JetBrains Mono', '800', 0, 1, '#FACC15', '#EC4899', '#09090B', 0.8, 2, '#000000', '0 0 12px #FACC15', 'char-stagger', 'fade-out', 'spring-pop', 'color', 4, 0.4],
      ['114-blue-flame', 'Blue Flame', 'Cool blue glow with energetic word movement.', 'Montserrat', '900', 0, 1, '#60A5FA', '#FFFFFF', '#000000', 0, 2, '#1D4ED8', '0 0 16px #3B82F6', 'wave-movement', 'fade-out', 'glow-pulse', 'glow', 0, 0],
      ['115-rose-voltage', 'Rose Voltage', 'Pink electric edge effect.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FB7185', '#000000', 0, 2, '#E11D48', '0 0 14px #FB7185', 'spring-pop', 'fade-out', 'glow-pulse', 'glow', 0, 0],
      ['116-toxic-green', 'Toxic Green', 'Intense green text with restrained glitch flicker.', 'Space Grotesk', '800', 0, 1, '#4ADE80', '#FFFFFF', '#000000', 0, 2, '#000000', '0 0 15px #22C55E', 'glitch', 'fade-out', 'glitch', 'glow', 0, 0.4],
      ['117-prism-glow', 'Prism Glow', 'Rainbow-edged text with a soft luminous halo.', 'Poppins', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '0 0 16px rgba(168,85,247,0.8)', 'blur-in', 'fade-out', 'rgb-split', 'glow', 0, 0],
      ['118-glow-trail', 'Glow Trail', 'Active word leaves a short fading light trail.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#22D3EE', '#000000', 0, 1, '#000000', '0 0 14px #22D3EE', 'motion-blur', 'fade-out', 'glow-pulse', 'glow', 0, 0],
      ['119-neon-frame', 'Neon Frame', 'Text inside an illuminated animated border.', 'Space Grotesk', '700', 0, 0, '#FFFFFF', '#00F5FF', '#020617', 0.8, 1, '#00F5FF', '0 0 12px #00F5FF', 'scale-in', 'fade-out', 'glow-pulse', 'border', 10, 0],
      ['120-afterdark-type', 'Afterdark Type', 'Dark background panel and glowing typography.', 'Inter', '800', 0, 0, '#F8FAFC', '#A855F7', '#09090B', 0.9, 0, '#000000', '0 0 14px rgba(168,85,247,0.65)', 'fade-in', 'fade-out', 'glow-pulse', 'glow', 10, 0.2]
    ],
    'Cinematic and Editorial': [
      ['121-film-credit', 'Film Credit', 'Refined cinematic typography with slow fade.', 'Playfair Display', '600', 0, 1, '#F8FAFC', '#D4AF37', '#000000', 0, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 2.5],
      ['122-prestige-serif', 'Prestige Serif', 'Elegant serif text and subtle upward movement.', 'Playfair Display', '700', 0, 0, '#FFFFFF', '#D4AF37', '#000000', 0, 1, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'color', 0, 0.4],
      ['123-noir-caption', 'Noir Caption', 'Monochrome text with high-contrast presentation.', 'Georgia', '700', 1, 0, '#FFFFFF', '#94A3B8', '#000000', 0.75, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.5],
      ['124-golden-cinema', 'Golden Cinema', 'Warm golden typography and gentle glow.', 'Playfair Display', '700', 0, 0, '#FDE68A', '#FFFFFF', '#000000', 0, 1, '#000000', '0 0 12px rgba(251,191,36,0.5)', 'blur-in', 'blur-out', 'glow-pulse', 'glow', 0, 0.6],
      ['125-dusty-memory', 'Dusty Memory', 'Muted colours and slow dissolving captions.', 'Georgia', '500', 1, 0, '#E7E5E4', '#D6D3D1', '#000000', 0, 0, '#000000', '', 'blur-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.8],
      ['126-letterbox-quote', 'Letterbox Quote', 'Captions between cinematic black bars.', 'Inter', '600', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0.92, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'banner', 0, 1.8],
      ['127-trailer-impact', 'Trailer Impact', 'Large uppercase words with dramatic scale entrances.', 'Oswald', '900', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0, 2, '#000000', '', 'zoom-in', 'fade-out', 'shadow-reveal', 'scale', 0, 2],
      ['128-slow-reveal', 'Slow Reveal', 'Slow masking animation across a sentence.', 'Playfair Display', '600', 0, 0, '#F8FAFC', '#F59E0B', '#000000', 0, 1, '#000000', '', 'mask-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.5],
      ['129-luxury-editorial', 'Luxury Editorial', 'High-end minimalist typography with refined tracking.', 'Playfair Display', '600', 0, 1, '#FFFFFF', '#D4AF37', '#000000', 0, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 2.2],
      ['130-newsreel-classic', 'Newsreel Classic', 'Vintage broadcast-inspired typography.', 'Georgia', '700', 0, 1, '#FEF3C7', '#F59E0B', '#1C1917', 0.82, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 4, 0.8],
      ['131-vintage-subtitle', 'Vintage Subtitle', 'Classic film subtitle appearance and dissolve.', 'Georgia', '600', 1, 0, '#FEF08A', '#FFFFFF', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['132-monochrome-quote', 'Monochrome Quote', 'White typography with restrained quote framing.', 'Playfair Display', '700', 1, 0, '#FFFFFF', '#CBD5E1', '#09090B', 0.7, 0, '#000000', '', 'scale-in', 'fade-out', 'highlight-tracking', 'quote', 8, 0.3],
      ['133-cinematic-lower-third', 'Cinematic Lower Third', 'Elegant lower-third caption card.', 'Inter', '600', 0, 0, '#FFFFFF', '#D4AF37', '#09090B', 0.82, 0, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'banner', 8, 0.6],
      ['134-film-grain-type', 'Film Grain Type', 'Subtle grain treatment with clean fade.', 'Georgia', '600', 0, 0, '#E7E5E4', '#FBBF24', '#000000', 0, 1, '#000000', '', 'blur-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.4],
      ['135-wide-tracking', 'Wide Tracking', 'Letter-spaced type that gradually settles into position.', 'Montserrat', '600', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 0, '#000000', '', 'mask-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 3],
      ['136-scene-chapter', 'Scene Chapter', 'Chapter-style captions with sequential line reveals.', 'Playfair Display', '700', 0, 1, '#FFFFFF', '#F59E0B', '#000000', 0, 1, '#000000', '', 'slide-up', 'fade-out', 'underline-sweep', 'color', 0, 1.5],
      ['137-soft-focus-line', 'Soft Focus Line', 'Blurred text resolves into sharp lettering.', 'Inter', '600', 0, 0, '#F8FAFC', '#FBBF24', '#000000', 0, 1, '#000000', '', 'blur-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.3],
      ['138-documentary-serif', 'Documentary Serif', 'Restrained serif subtitle with gentle entrance.', 'Playfair Display', '600', 1, 0, '#FDF6E2', '#FBBF24', '#000000', 0, 1, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.2],
      ['139-cinematic-quote', 'Cinematic Quote', 'Large quotation text with a controlled stagger.', 'Playfair Display', '700', 0, 0, '#FFFFFF', '#D4AF37', '#000000', 0, 1, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'quote', 0, 0.3],
      ['140-final-frame', 'Final Frame', 'Strong centered text with a slow cinematic exit.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 1, '#000000', '', 'zoom-in', 'blur-out', 'highlight-tracking', 'color', 0, 1.8]
    ],
    'Slide, Mask and Motion': [
      ['141-rise-and-set', 'Rise & Set', 'Text rises vertically and settles.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'slide-up', 'slide-down', 'highlight-tracking', 'color', 0, 0],
      ['142-slide-left', 'Slide Left', 'Words enter from the right and settle leftwards.', 'Inter', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#000000', '', 'slide-left', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['143-slide-right', 'Slide Right', 'Words enter from the left and move rightwards.', 'Inter', '800', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'slide-right', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['144-top-drop', 'Top Drop', 'Text drops from the top with smooth easing.', 'Poppins', '800', 0, 1, '#FFFFFF', '#F472B6', '#000000', 0, 2, '#000000', '', 'slide-down', 'drop-out', 'spring-pop', 'color', 0, 0.2],
      ['145-bottom-lift', 'Bottom Lift', 'Text rises from below the frame-safe region.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FACC15', '#000000', 0, 2, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['146-diagonal-drift', 'Diagonal Drift', 'Text moves diagonally into place.', 'Space Grotesk', '700', 0, 0, '#FFFFFF', '#22D3EE', '#000000', 0, 1, '#000000', '', 'slide-left', 'fade-out', 'wave-movement', 'color', 0, 0.2],
      ['147-mask-wipe', 'Mask Wipe', 'A clipping mask reveals the words.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'mask-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.4],
      ['148-curtain-reveal', 'Curtain Reveal', 'Two-sided mask opens to expose text.', 'Playfair Display', '700', 0, 0, '#FFFFFF', '#D4AF37', '#000000', 0, 1, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.5],
      ['149-split-entrance', 'Split Entrance', 'Text enters from opposite horizontal directions.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#000000', '', 'slide-left', 'slide-right', 'highlight-tracking', 'color', 0, 0],
      ['150-staggered-lines', 'Staggered Lines', 'Individual caption lines move in sequence.', 'Poppins', '700', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['151-orbit-in', 'Orbit In', 'Text rotates slightly around a central anchor.', 'Space Grotesk', '800', 0, 0, '#FFFFFF', '#A855F7', '#000000', 0, 2, '#000000', '', 'rotate-in', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['152-flip-card', 'Flip Card', 'Caption flips into view like a card.', 'Inter', '800', 0, 0, '#FFFFFF', '#FBBF24', '#0F172A', 0.85, 0, '#000000', '', 'flip-in', 'fade-out', 'highlight-tracking', 'banner', 10, 0],
      ['153-spin-settle', 'Spin Settle', 'Text rotates and settles into its original orientation.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0, 2, '#000000', '', 'rotate-in', 'shrink-out', 'spring-pop', 'color', 0, 0],
      ['154-drift-and-fade', 'Drift & Fade', 'Floating words appear with gentle opacity changes.', 'Inter', '600', 0, 0, '#F8FAFC', '#38BDF8', '#000000', 0, 1, '#000000', '', 'wave-movement', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['155-slide-and-blur', 'Slide & Blur', 'Words slide in and progressively sharpen.', 'Poppins', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 1, '#000000', '', 'motion-blur', 'blur-out', 'highlight-tracking', 'color', 0, 0],
      ['156-whip-entry', 'Whip Entry', 'Fast directional movement followed by a quick stop.', 'Oswald', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '', 'motion-blur', 'slide-left', 'spring-pop', 'color', 0, 0.5],
      ['157-path-follow', 'Path Follow', 'Words follow a defined motion path.', 'Poppins', '700', 0, 0, '#FFFFFF', '#22D3EE', '#000000', 0, 2, '#000000', '', 'wave-movement', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['158-wave-slide', 'Wave Slide', 'Sequential words enter using a wave-like displacement.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'wave-movement', 'fade-out', 'wave-movement', 'color', 0, 0],
      ['159-corner-sweep', 'Corner Sweep', 'Text is revealed from a moving corner mask.', 'Space Grotesk', '800', 0, 1, '#FFFFFF', '#F472B6', '#000000', 0, 2, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['160-elastic-glide', 'Elastic Glide', 'Smooth directional motion with spring easing.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'slide-right', 'fade-out', 'elastic-bounce', 'color', 0, 0]
    ],
    '3D and Depth': [
      ['161-extruded-type', 'Extruded Type', 'Text appears with visible extrusion and depth.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '3px 3px 0 #1E293B, 6px 6px 0 #0F172A', '3d-extrusion', 'fade-out', 'spring-pop', '3d', 0, 0.5],
      ['162-isometric-stack', 'Isometric Stack', 'Layered typography with isometric depth.', 'Oswald', '900', 0, 1, '#38BDF8', '#FACC15', '#000000', 0, 2, '#000000', '4px 4px 0 #0369A1', 'perspective-tilt', 'fade-out', 'spring-pop', '3d', 0, 0.6],
      ['163-floating-label', 'Floating Label', 'Floating text with directional parallax movement.', 'Inter', '700', 0, 0, '#FFFFFF', '#34D399', '#0F172A', 0.78, 0, '#000000', '0 10px 24px rgba(0,0,0,0.75)', 'wave-movement', 'fade-out', 'highlight-tracking', 'banner', 12, 0],
      ['164-shadow-layers', 'Shadow Layers', 'Multiple offset shadows create dimensional lettering.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#F43F5E', '#000000', 0, 2, '#000000', '2px 2px 0 #F43F5E, 5px 5px 0 #4F46E5', 'shadow-reveal', 'fade-out', 'spring-pop', '3d', 0, 0.4],
      ['165-chrome-extrude', 'Chrome Extrude', 'Metallic extruded text with reflective highlights.', 'Oswald', '900', 0, 1, '#E2E8F0', '#38BDF8', '#000000', 0, 2, '#334155', '3px 3px 0 #475569, 0 0 12px rgba(255,255,255,0.4)', '3d-extrusion', 'fade-out', 'glow-pulse', '3d', 0, 0.6],
      ['166-glass-caption', 'Glass Caption', 'Transparent glass-inspired caption panel.', 'Inter', '700', 0, 0, '#FFFFFF', '#38BDF8', '#FFFFFF', 0.16, 0, '#000000', '0 8px 24px rgba(0,0,0,0.4)', 'scale-in', 'fade-out', 'highlight-tracking', 'glass', 14, 0],
      ['167-frosted-glass', 'Frosted Glass', 'Frosted panel with blurred video behind text.', 'Poppins', '700', 0, 0, '#FFFFFF', '#FBBF24', '#0F172A', 0.52, 0, '#000000', '0 8px 24px rgba(0,0,0,0.5)', 'blur-in', 'blur-out', 'highlight-tracking', 'glass', 14, 0],
      ['168-perspective-tilt', 'Perspective Tilt', 'Text enters with perspective rotation.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#A855F7', '#000000', 0, 2, '#000000', '0 6px 18px rgba(0,0,0,0.8)', 'perspective-tilt', 'fade-out', 'spring-pop', '3d', 0, 0.4],
      ['169-depth-zoom', 'Depth Zoom', 'Text zooms forward from a simulated depth position.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '0 10px 25px rgba(0,0,0,0.9)', 'zoom-in', 'zoom-out', 'spring-pop', 'scale', 0, 0],
      ['170-3d-flip', '3D Flip', 'Caption rotates in three-dimensional space.', 'Space Grotesk', '800', 0, 0, '#FFFFFF', '#22D3EE', '#1E1B4B', 0.75, 0, '#000000', '0 6px 20px rgba(0,0,0,0.7)', 'flip-in', 'fade-out', 'highlight-tracking', 'banner', 10, 0],
      ['171-parallax-word', 'Parallax Word', 'Words move at slightly different depth speeds.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '0 6px 14px rgba(0,0,0,0.8)', 'word-stagger', 'fade-out', 'wave-movement', 'color', 0, 0],
      ['172-layered-shadow', 'Layered Shadow', 'Soft depth shadows appear sequentially.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '0 4px 12px rgba(0,0,0,0.9), 0 10px 28px rgba(56,189,248,0.45)', 'shadow-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['173-hologram-depth', 'Hologram Depth', 'Holographic text with subtle perspective movement.', 'Space Grotesk', '700', 0, 1, '#67E8F9', '#F472B6', '#000000', 0, 1, '#000000', '0 0 14px rgba(103,232,249,0.7), 3px 0 0 rgba(244,114,182,0.6)', 'perspective-tilt', 'fade-out', 'rgb-split', 'glow', 0, 0.5],
      ['174-metal-stamp', 'Metal Stamp', 'Embossed metal typography with stamp entrance.', 'Oswald', '900', 0, 1, '#CBD5E1', '#F59E0B', '#000000', 0, 2, '#0F172A', '2px 2px 0 #0F172A', 'zoom-in', 'fade-out', 'shadow-reveal', '3d', 0, 0.8],
      ['175-inflated-type', 'Inflated Type', 'Puffy three-dimensional letters scale into position.', 'Poppins', '900', 0, 0, '#FFFFFF', '#F472B6', '#000000', 0, 3, '#1E1B4B', '0 6px 0 #312E81', 'elastic-bounce', 'shrink-out', 'elastic-bounce', '3d', 0, 0.3],
      ['176-cardboard-cutout', 'Cardboard Cutout', 'Layered paper-like dimensional text.', 'Georgia', '800', 0, 0, '#1C1917', '#DC2626', '#F5F0E8', 0.96, 0, '#000000', '4px 4px 0 #78716C', 'slide-up', 'fade-out', 'spring-pop', 'banner', 6, 0.2],
      ['177-prism-depth', 'Prism Depth', 'Refractive coloured edges create depth.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#22D3EE', '#000000', 0, 1, '#000000', '-2px 0 0 #EF4444, 2px 0 0 #3B82F6', 'rgb-split', 'fade-out', 'rgb-split', '3d', 0, 0.4],
      ['178-floating-blocks', 'Floating Blocks', 'Individual words appear on separate dimensional blocks.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#000000', '#FBBF24', 1, 0, '#000000', '0 5px 0 #B45309', 'word-stagger', 'fade-out', 'spring-pop', 'word-box', 8, 0],
      ['179-perspective-punch', 'Perspective Punch', 'Active word advances toward the camera.', 'Oswald', '900', 0, 1, '#FFFFFF', '#FFDE00', '#000000', 0, 3, '#000000', '0 8px 20px rgba(0,0,0,0.9)', 'perspective-tilt', 'fade-out', 'spring-pop', 'scale', 0, 0.4],
      ['180-soft-3d', 'Soft 3D', 'Gentle extruded type with subtle shadows.', 'Poppins', '800', 0, 0, '#F8FAFC', '#38BDF8', '#000000', 0, 1, '#000000', '2px 3px 0 rgba(15,23,42,0.85)', '3d-extrusion', 'fade-out', 'highlight-tracking', '3d', 0, 0.2]
    ],
    'Typewriter and Text Reveal': [
      ['181-typewriter-classic', 'Typewriter Classic', 'Characters appear sequentially like a typewriter.', 'Courier New', '700', 0, 0, '#FFFFFF', '#34D399', '#000000', 0.78, 0, '#000000', '', 'typewriter', 'fade-out', 'typewriter', 'typewriter', 6, 0.2],
      ['182-terminal-cursor', 'Terminal Cursor', 'Monospaced text with blinking cursor.', 'JetBrains Mono', '700', 0, 0, '#34D399', '#FFFFFF', '#022C22', 0.88, 0, '#000000', '0 0 8px rgba(52,211,153,0.45)', 'typewriter', 'fade-out', 'typewriter', 'typewriter', 6, 0],
      ['183-per-letter-rise', 'Per-Letter Rise', 'Every character rises individually.', 'Montserrat', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'char-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['184-character-cascade', 'Character Cascade', 'Letters enter in a cascading sequence.', 'Poppins', '700', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '', 'char-stagger', 'fade-out', 'word-stagger', 'color', 0, 0.2],
      ['185-scramble-resolve', 'Scramble Resolve', 'Random-looking characters resolve into the real word.', 'JetBrains Mono', '700', 0, 1, '#22D3EE', '#FFFFFF', '#09090B', 0.8, 0, '#000000', '', 'scramble-reveal', 'fade-out', 'scramble-reveal', 'color', 6, 0.5],
      ['186-decode-text', 'Decode Text', 'Digital decoding effect reveals the caption.', 'Space Grotesk', '700', 0, 1, '#4ADE80', '#FACC15', '#000000', 0.75, 0, '#000000', '', 'scramble-reveal', 'fade-out', 'glitch', 'color', 4, 0.4],
      ['187-blur-resolve', 'Blur Resolve', 'Blurred words sharpen into focus.', 'Inter', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 1, '#000000', '', 'blur-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.2],
      ['188-mask-uncover', 'Mask Uncover', 'Text becomes visible through a moving mask.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#000000', '', 'mask-reveal', 'fade-out', 'wipe-reveal', 'color', 0, 0],
      ['189-wipe-reveal', 'Wipe Reveal', 'Horizontal wipe uncovers the complete sentence.', 'Poppins', '700', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 1, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['190-tracking-build', 'Tracking Build', 'Character spacing changes as text appears.', 'Montserrat', '700', 0, 1, '#FFFFFF', '#D4AF37', '#000000', 0, 1, '#000000', '', 'mask-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 2],
      ['191-line-draw', 'Line Draw', 'A line animates before revealing the caption.', 'Inter', '700', 0, 0, '#FFFFFF', '#F43F5E', '#000000', 0, 1, '#000000', '', 'underline-sweep', 'fade-out', 'underline-sweep', 'underline', 0, 0],
      ['192-ink-write', 'Ink Write', 'Handwritten stroke-inspired text reveal.', 'Playfair Display', '700', 1, 0, '#FDF6E2', '#F59E0B', '#000000', 0, 1, '#000000', '', 'handwriting-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['193-word-assemble', 'Word Assemble', 'Individual characters assemble into words.', 'Space Grotesk', '700', 0, 0, '#FFFFFF', '#A855F7', '#000000', 0, 1, '#000000', '', 'char-stagger', 'fade-out', 'spring-pop', 'color', 0, 0.2],
      ['194-pixel-decode', 'Pixel Decode', 'Pixels reconstruct letters and words.', 'JetBrains Mono', '700', 0, 1, '#E2E8F0', '#38BDF8', '#0F172A', 0.8, 0, '#000000', '', 'scramble-reveal', 'fade-out', 'glitch', 'color', 4, 0.4],
      ['195-focus-pull', 'Focus Pull', 'Text progressively shifts from out-of-focus to sharp.', 'Playfair Display', '600', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 0, '#000000', '', 'blur-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.4],
      ['196-glitch-resolve', 'Glitch Resolve', 'Short distortion resolves into readable text.', 'Space Grotesk', '800', 0, 1, '#FFFFFF', '#00F5FF', '#000000', 0, 2, '#000000', '', 'glitch', 'fade-out', 'rgb-split', 'color', 0, 0.3],
      ['197-curtain-letters', 'Curtain Letters', 'Letter groups emerge behind a vertical mask.', 'Montserrat', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'mask-reveal', 'fade-out', 'char-stagger', 'color', 0, 0.2],
      ['198-fade-by-syllable', 'Fade by Syllable', 'Text appears in sequential syllable groups.', 'Inter', '700', 0, 0, '#F1F5F9', '#34D399', '#000000', 0, 1, '#000000', '', 'word-stagger', 'fade-out', 'karaoke-fill', 'color', 0, 0],
      ['199-stamp-reveal', 'Stamp Reveal', 'Letters appear with individual stamp motion.', 'Oswald', '800', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0, 2, '#000000', '', 'zoom-in', 'fade-out', 'char-stagger', 'color', 0, 0.6],
      ['200-progressive-sentence', 'Progressive Sentence', 'A sentence builds continuously as speech progresses.', 'Poppins', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'typewriter', 'fade-out', 'karaoke-fill', 'typewriter', 0, 0]
    ],
    'Playful, Doodle and Creative': [
      ['201-doodle-pop', 'Doodle Pop', 'Hand-drawn accents with popping words.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'spring-pop', 'fade-out', 'elastic-bounce', 'circle', 0, 0],
      ['202-sticker-words', 'Sticker Words', 'Words appear as individual colourful stickers.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#000000', '#F472B6', 1, 2, '#FFFFFF', '0 4px 0 #000000', 'elastic-bounce', 'shrink-out', 'spring-pop', 'word-box', 12, 0],
      ['203-comic-cloud', 'Comic Cloud', 'Speech-cloud background with elastic movement.', 'Poppins', '800', 0, 0, '#0F172A', '#EF4444', '#FFFFFF', 0.96, 0, '#000000', '0 4px 0 #0F172A', 'elastic-bounce', 'bounce-out', 'spring-pop', 'banner', 20, 0],
      ['204-bubble-letter', 'Bubble Letter', 'Rounded playful typography with bounce.', 'Poppins', '900', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 3, '#1E293B', '', 'elastic-bounce', 'fade-out', 'elastic-bounce', 'scale', 0, 0.4],
      ['205-marker-scribble', 'Marker Scribble', 'Scribbled underlines appear beneath keywords.', 'Georgia', '700', 0, 0, '#FFFFFF', '#FACC15', '#000000', 0, 1, '#000000', '', 'handwriting-reveal', 'fade-out', 'underline-sweep', 'underline', 0, 0],
      ['206-crayon-caption', 'Crayon Caption', 'Crayon-inspired strokes and playful entrance.', 'Poppins', '800', 0, 0, '#FEF08A', '#FB7185', '#000000', 0, 2, '#1C1917', '', 'rotate-in', 'fade-out', 'wave-movement', 'color', 0, 0.2],
      ['207-paper-cutout', 'Paper Cutout', 'Layered paper typography with slide animation.', 'Georgia', '800', 0, 0, '#1A1A1A', '#CC0000', '#F5F0E8', 0.96, 0, '#000000', '3px 3px 0 #000000', 'slide-up', 'fade-out', 'spring-pop', 'banner', 4, 0.2],
      ['208-wobble-type', 'Wobble Type', 'Letters wobble before settling.', 'Poppins', '800', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'wave-movement', 'fade-out', 'elastic-bounce', 'scale', 0, 0],
      ['209-rubber-bounce', 'Rubber Bounce', 'Rubber-like flexible typography animation.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#F97316', '#000000', 0, 3, '#000000', '', 'elastic-bounce', 'bounce-out', 'elastic-bounce', 'scale', 0, 0],
      ['210-candy-gradient', 'Candy Gradient', 'Bright rounded letters with gentle colour movement.', 'Poppins', '800', 0, 0, '#F472B6', '#38BDF8', '#000000', 0, 2, '#000000', '', 'spring-pop', 'fade-out', 'wave-movement', 'gradient', 0, 0],
      ['211-confetti-word', 'Confetti Word', 'Small confetti accents appear around a keyword.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FACC15', '#000000', 0, 2, '#000000', '', 'particle-entrance', 'fade-out', 'spring-pop', 'color', 0, 0],
      ['212-handwritten-note', 'Handwritten Note', 'Handwritten lettering with writing animation.', 'Playfair Display', '600', 1, 0, '#FEF3C7', '#F59E0B', '#000000', 0, 1, '#000000', '', 'handwriting-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['213-emoji-accent', 'Emoji Accent', 'Editable emoji decoration beside selected keywords.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'spring-pop', 'fade-out', 'elastic-bounce', 'color', 0, 0],
      ['214-speech-bubble', 'Speech Bubble', 'Captions appear inside animated speech bubbles.', 'Inter', '700', 0, 0, '#0F172A', '#4F46E5', '#F8FAFC', 0.96, 0, '#000000', '0 6px 16px rgba(0,0,0,0.45)', 'scale-in', 'shrink-out', 'highlight-tracking', 'banner', 18, 0],
      ['215-sticker-stack', 'Sticker Stack', 'Words stack as individual layered stickers.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#000000', '#38BDF8', 1, 1, '#FFFFFF', '0 3px 0 #000000', 'word-stagger', 'fade-out', 'spring-pop', 'word-box', 10, 0],
      ['216-zigzag-entry', 'Zigzag Entry', 'Text follows a playful zigzag motion.', 'Poppins', '800', 0, 0, '#FFFFFF', '#A3E635', '#000000', 0, 2, '#000000', '', 'slide-left', 'slide-right', 'wave-movement', 'color', 0, 0],
      ['217-squiggle-underline', 'Squiggle Underline', 'Animated squiggle emphasizes the active phrase.', 'Poppins', '700', 0, 0, '#FFFFFF', '#FB7185', '#000000', 0, 1, '#000000', '', 'underline-sweep', 'fade-out', 'underline-sweep', 'underline', 0, 0],
      ['218-playground-caps', 'Playground Caps', 'Bright uppercase text with alternating bounce.', 'Montserrat', '900', 0, 1, '#38BDF8', '#FACC15', '#000000', 0, 3, '#000000', '', 'elastic-bounce', 'fade-out', 'elastic-bounce', 'scale', 0, 0.4],
      ['219-pencil-sketch', 'Pencil Sketch', 'Sketch-like text outline draws into view.', 'Georgia', '700', 0, 0, '#F8FAFC', '#FBBF24', '#000000', 0, 2, '#334155', '', 'handwriting-reveal', 'fade-out', 'highlight-tracking', 'outline', 0, 0.3],
      ['220-popcorn-words', 'Popcorn Words', 'Words pop sequentially with varied small rotations.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 3, '#000000', '', 'rotate-in', 'bounce-out', 'spring-pop', 'scale', 0, 0]
    ],
    'News and Educational': [
      ['221-news-ticker', 'News Ticker', 'Horizontal information ticker with smooth scrolling.', 'Inter', '700', 0, 1, '#FFFFFF', '#FACC15', '#001B6B', 0.92, 0, '#000000', '', 'slide-left', 'fade-out', 'highlight-tracking', 'banner', 4, 0.5],
      ['222-breaking-point', 'Breaking Point', 'Strong alert-style headline with quick reveal.', 'Oswald', '900', 0, 1, '#FFFFFF', '#FFFFFF', '#DC2626', 0.96, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 4, 0.6],
      ['223-fact-card', 'Fact Card', 'Clean rectangular fact caption with scale entrance.', 'Inter', '700', 0, 0, '#FFFFFF', '#38BDF8', '#0F172A', 0.88, 0, '#38BDF8', '', 'scale-in', 'fade-out', 'highlight-tracking', 'border', 8, 0],
      ['224-definition-tag', 'Definition Tag', 'Term appears in a highlighted label.', 'Inter', '700', 0, 0, '#F8FAFC', '#000000', '#FBBF24', 1, 0, '#000000', '', 'slide-up', 'fade-out', 'marker-reveal', 'word-box', 6, 0],
      ['225-step-by-step', 'Step-by-Step', 'Numbered text enters sequentially.', 'Poppins', '700', 0, 0, '#FFFFFF', '#34D399', '#0F172A', 0.82, 0, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'banner', 8, 0],
      ['226-numbered-insight', 'Numbered Insight', 'Large animated numbers accompany the caption.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'scale-in', 'fade-out', 'spring-pop', 'color', 0, 0],
      ['227-key-takeaway', 'Key Takeaway', 'Main idea receives strong visual emphasis.', 'Inter', '800', 0, 0, '#FFFFFF', '#38BDF8', '#1E1B4B', 0.86, 0, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'banner', 10, 0],
      ['228-data-callout', 'Data Callout', 'Important data appears in a compact callout box.', 'JetBrains Mono', '700', 0, 0, '#E0F2FE', '#22D3EE', '#09090B', 0.9, 0, '#22D3EE', '', 'scale-in', 'fade-out', 'highlight-tracking', 'border', 8, 0.2],
      ['229-question-header', 'Question Header', 'Question text slides in as a headline.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#F472B6', '#000000', 0, 2, '#000000', '', 'slide-down', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['230-answer-reveal', 'Answer Reveal', 'Answer appears through a horizontal mask.', 'Inter', '700', 0, 0, '#FFFFFF', '#34D399', '#064E3B', 0.86, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 8, 0],
      ['231-chapter-marker', 'Chapter Marker', 'Chapter title appears in a refined section marker.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#818CF8', '#0F172A', 0.84, 0, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'badge', 8, 1],
      ['232-bullet-build', 'Bullet Build', 'Individual bullet points animate one after another.', 'Inter', '600', 0, 0, '#F8FAFC', '#38BDF8', '#0F172A', 0.78, 0, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'rail', 6, 0],
      ['233-code-highlight', 'Code Highlight', 'Technical text with syntax-inspired coloured emphasis.', 'JetBrains Mono', '700', 0, 0, '#A5F3FC', '#FBBF24', '#020617', 0.9, 0, '#000000', '', 'typewriter', 'fade-out', 'highlight-tracking', 'banner', 8, 0],
      ['234-quote-citation', 'Quote Citation', 'Quote typography with a compact attribution area.', 'Playfair Display', '700', 1, 0, '#FFFFFF', '#D4AF37', '#09090B', 0.78, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'quote', 8, 0.2],
      ['235-map-label', 'Map Label', 'Compact annotation label with directional movement.', 'Space Grotesk', '700', 0, 1, '#FFFFFF', '#FACC15', '#0F172A', 0.85, 0, '#000000', '', 'slide-left', 'fade-out', 'highlight-tracking', 'badge', 6, 0.5],
      ['236-warning-banner', 'Warning Banner', 'High-contrast warning-style caption strip.', 'Oswald', '800', 0, 1, '#000000', '#DC2626', '#FACC15', 0.96, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 4, 0.5],
      ['237-explainer-stack', 'Explainer Stack', 'Layered educational text with staggered reveals.', 'Poppins', '700', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['238-timeline-label', 'Timeline Label', 'Time-based label with a directional entrance.', 'JetBrains Mono', '700', 0, 0, '#FFFFFF', '#F59E0B', '#18181B', 0.85, 0, '#000000', '', 'slide-right', 'fade-out', 'highlight-tracking', 'badge', 6, 0.3],
      ['239-lecture-clean', 'Lecture Clean', 'High-legibility educational subtitle design.', 'Inter', '600', 0, 0, '#FFFFFF', '#FDE047', '#000000', 0.68, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'banner', 6, 0.1],
      ['240-summary-ribbon', 'Summary Ribbon', 'Summary phrase appears on an animated ribbon.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#34D399', '#1E293B', 0.88, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 8, 0.2]
    ],
    'Reels, Stories and Status': [
      ['241-status-bold', 'Status Bold', 'Large bold centered social-status text.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '', 'scale-in', 'fade-out', 'spring-pop', 'scale', 0, 0.5],
      ['242-story-safe-zone', 'Story Safe Zone', 'Portrait-positioned captions respecting social UI margins.', 'Inter', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0.55, 1, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 10, 0],
      ['243-vertical-center', 'Vertical Center', 'Strong center-positioned text with word pops.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 3, '#000000', '', 'spring-pop', 'shrink-out', 'spring-pop', 'scale', 0, 0],
      ['244-top-hook', 'Top Hook', 'Bold opening hook appearing near the upper safe area.', 'Oswald', '900', 0, 1, '#FFFFFF', '#FFDE00', '#000000', 0.72, 2, '#000000', '', 'slide-down', 'fade-out', 'spring-pop', 'banner', 10, 0.6],
      ['245-bottom-hook', 'Bottom Hook', 'Lower-center hook with controlled movement.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#F472B6', '#000000', 0, 2, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['246-split-story', 'Split Story', 'Story text split into sequential short sections.', 'Poppins', '700', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['247-message-bubble', 'Message Bubble', 'Chat-inspired speech bubble captions.', 'Inter', '600', 0, 0, '#FFFFFF', '#DBEAFE', '#2563EB', 0.96, 0, '#000000', '', 'scale-in', 'fade-out', 'highlight-tracking', 'banner', 18, 0],
      ['248-chat-reply', 'Chat Reply', 'Alternating message cards with slide transitions.', 'Inter', '600', 0, 0, '#0F172A', '#2563EB', '#E2E8F0', 0.96, 0, '#000000', '', 'slide-right', 'fade-out', 'highlight-tracking', 'banner', 16, 0],
      ['249-diary-entry', 'Diary Entry', 'Personal handwritten-style diary caption.', 'Playfair Display', '600', 1, 0, '#FDF6E2', '#F59E0B', '#000000', 0, 1, '#000000', '', 'handwriting-reveal', 'fade-out', 'highlight-tracking', 'color', 0, 0.2],
      ['250-confession-card', 'Confession Card', 'Bold personal statement with a smooth card reveal.', 'Inter', '700', 0, 0, '#FFFFFF', '#FB7185', '#18181B', 0.88, 0, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'banner', 12, 0],
      ['251-vlog-diary', 'Vlog Diary', 'Casual vlog captions with active-word emphasis.', 'Poppins', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'slide-up', 'fade-out', 'spring-pop', 'color', 0, 0],
      ['252-travel-stamp', 'Travel Stamp', 'Location-inspired stamp typography.', 'Oswald', '800', 0, 1, '#FFFFFF', '#34D399', '#064E3B', 0.8, 0, '#34D399', '', 'zoom-in', 'fade-out', 'highlight-tracking', 'border', 6, 1.2],
      ['253-location-tag', 'Location Tag', 'Animated location label attached to the caption.', 'Inter', '700', 0, 0, '#FFFFFF', '#F43F5E', '#09090B', 0.82, 0, '#000000', '', 'slide-left', 'fade-out', 'highlight-tracking', 'badge', 999, 0.2],
      ['254-daily-update', 'Daily Update', 'Compact social update strip.', 'Poppins', '600', 0, 0, '#FFFFFF', '#38BDF8', '#0F172A', 0.78, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 8, 0],
      ['255-mood-caption', 'Mood Caption', 'Expressive typography with an editable colour theme.', 'Playfair Display', '700', 0, 0, '#F5E6C8', '#D4AF37', '#000000', 0, 1, '#000000', '0 0 10px rgba(212,175,55,0.45)', 'blur-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.4],
      ['256-one-line-hook', 'One-Line Hook', 'Large single-line attention-grabbing caption.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '', 'spring-pop', 'fade-out', 'spring-pop', 'scale', 0, 0.3],
      ['257-story-highlight', 'Story Highlight', 'Highlighted keywords within a story-style layout.', 'Poppins', '800', 0, 0, '#FFFFFF', '#000000', '#FACC15', 1, 0, '#000000', '', 'marker-reveal', 'fade-out', 'marker-reveal', 'word-box', 8, 0],
      ['258-swipe-prompt', 'Swipe Prompt', 'Animated short prompt with directional underline.', 'Inter', '800', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 2, '#000000', '', 'underline-sweep', 'fade-out', 'underline-sweep', 'underline', 0, 0.8],
      ['259-countdown-word', 'Countdown Word', 'Sequential number-based caption entrance.', 'Oswald', '900', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0, 3, '#000000', '', 'zoom-in', 'shrink-out', 'spring-pop', 'scale', 0, 0.4],
      ['260-end-card-line', 'End Card Line', 'Strong finishing line with a clean exit animation.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'scale-in', 'blur-out', 'highlight-tracking', 'color', 0, 0.8]
    ],
    'Indian, Hindi and Hinglish': [
      ['261-roman-hindi-clean', 'Roman Hindi Clean', 'Natural Roman Hinglish with a clean bold subtitle.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['262-devanagari-bold', 'Devanagari Bold', 'Thick Devanagari lettering with pop entrance.', 'Noto Sans Devanagari', '800', 0, 0, '#FFFFFF', '#FF9933', '#000000', 0, 2, '#000000', '', 'spring-pop', 'fade-out', 'spring-pop', 'scale', 0, 0],
      ['263-desi-pop', 'Desi Pop', 'Bright colours and spring-based word transitions.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '', 'elastic-bounce', 'shrink-out', 'spring-pop', 'scale', 0, 0.2],
      ['264-masala-marker', 'Masala Marker', 'Warm marker emphasis on Hindi and English words.', 'Poppins', '800', 0, 0, '#FFFFFF', '#000000', '#F59E0B', 1, 0, '#000000', '', 'marker-reveal', 'fade-out', 'marker-reveal', 'word-box', 8, 0],
      ['265-hindi-karaoke', 'Hindi Karaoke', 'Word-level Hindi karaoke highlight.', 'Noto Sans Devanagari', '700', 0, 0, '#CBD5E1', '#FBBF24', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'karaoke-fill', 'karaoke', 0, 0],
      ['266-hinglish-switch', 'Hinglish Switch', 'Mixed Hindi-English text with active-word colour changes.', 'Poppins', '800', 0, 0, '#FFFFFF', '#22D3EE', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['267-matra-safe', 'Matra Safe', 'Carefully spaced Devanagari font with clear glyph rendering.', 'Noto Sans Devanagari', '700', 0, 0, '#FFFFFF', '#34D399', '#000000', 0.65, 1, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'banner', 8, 0.2],
      ['268-desi-podcast', 'Desi Podcast', 'Bold Hinglish podcast captions with active keywords.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#09090B', 0.7, 1, '#000000', '', 'slide-up', 'fade-out', 'spring-pop', 'color', 8, 0],
      ['269-cinema-punch', 'Cinema Punch', 'Large dramatic caption with cinematic emphasis.', 'Oswald', '900', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0, 3, '#000000', '', 'zoom-in', 'fade-out', 'spring-pop', 'scale', 0, 0.5],
      ['270-bazaar-banner', 'Bazaar Banner', 'Colourful Indian poster-inspired caption layout.', 'Poppins', '900', 0, 1, '#FFFFFF', '#FACC15', '#BE123C', 0.92, 0, '#000000', '', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 8, 0.3],
      ['271-saffron-accent', 'Saffron Accent', 'Clean lettering with saffron-coloured active highlights.', 'Noto Sans Devanagari', '800', 0, 0, '#FFFFFF', '#FF9933', '#000000', 0, 2, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['272-indigo-dev', 'Indigo Dev', 'Devanagari text with deep-indigo emphasis.', 'Noto Sans Devanagari', '700', 0, 0, '#FFFFFF', '#FFFFFF', '#4F46E5', 0.92, 0, '#000000', '', 'scale-in', 'fade-out', 'highlight-tracking', 'word-box', 8, 0],
      ['273-mehfil-serif', 'Mehfil Serif', 'Elegant serif-inspired Devanagari caption treatment.', 'Noto Sans Devanagari', '600', 0, 0, '#FDF6E2', '#D4AF37', '#000000', 0, 1, '#000000', '', 'blur-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['274-chai-talk', 'Chai Talk', 'Warm conversational podcast typography.', 'Poppins', '700', 0, 0, '#FEF3C7', '#F59E0B', '#1C1917', 0.72, 0, '#000000', '', 'slide-up', 'fade-out', 'highlight-tracking', 'banner', 10, 0],
      ['275-street-poster', 'Street Poster', 'Bold street-poster typography with staggered entrance.', 'Montserrat', '900', 0, 1, '#FDE047', '#EF4444', '#000000', 0, 3, '#000000', '', 'word-stagger', 'fade-out', 'elastic-bounce', 'scale', 0, 0.3],
      ['276-devanagari-outline', 'Devanagari Outline', 'Readable Devanagari text with an animated outline.', 'Noto Sans Devanagari', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 3, '#000000', '', 'fade-in', 'fade-out', 'highlight-tracking', 'outline', 0, 0.2],
      ['277-mixed-script-duo', 'Mixed Script Duo', 'Distinct visual treatment for Roman Hindi and English.', 'Poppins', '800', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'word-stagger', 'fade-out', 'highlight-tracking', 'color', 0, 0],
      ['278-local-news-strip', 'Local News Strip', 'Regional-news-inspired scrolling caption strip.', 'Noto Sans Devanagari', '700', 0, 0, '#FFFFFF', '#FACC15', '#991B1B', 0.92, 0, '#000000', '', 'slide-left', 'fade-out', 'highlight-tracking', 'banner', 4, 0],
      ['279-desi-glow', 'Desi Glow', 'Warm glowing Hindi and Hinglish keywords.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 1, '#000000', '0 0 14px rgba(251,191,36,0.7)', 'fade-in', 'fade-out', 'glow-pulse', 'glow', 0, 0],
      ['280-bhasha-highlight', 'Bhasha Highlight', 'Dynamic active-word emphasis for multiple supported scripts.', 'Noto Sans Devanagari', '800', 0, 0, '#FFFFFF', '#000000', '#38BDF8', 1, 0, '#000000', '', 'spring-pop', 'fade-out', 'marker-reveal', 'word-box', 8, 0]
    ],
    'Experimental and Advanced Motion': [
      ['281-glitch-cut', 'Glitch Cut', 'Brief controlled digital glitch entrance.', 'Space Grotesk', '800', 0, 1, '#FFFFFF', '#00F5FF', '#000000', 0, 2, '#000000', '-2px 0 #FF0077, 2px 0 #00F5FF', 'glitch', 'fade-out', 'glitch', 'color', 0, 0.4],
      ['282-rgb-split', 'RGB Split', 'Red, green and blue channel separation followed by alignment.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '-3px 0 #EF4444, 3px 0 #22D3EE', 'rgb-split', 'fade-out', 'rgb-split', 'color', 0, 0.3],
      ['283-pixel-burst', 'Pixel Burst', 'Pixel particles assemble into words.', 'JetBrains Mono', '800', 0, 1, '#38BDF8', '#FACC15', '#000000', 0, 2, '#000000', '', 'particle-entrance', 'fade-out', 'spring-pop', 'color', 0, 0.3],
      ['284-signal-noise', 'Signal Noise', 'Subtle signal distortion resolves into text.', 'JetBrains Mono', '700', 0, 1, '#E2E8F0', '#4ADE80', '#09090B', 0.82, 0, '#000000', '', 'scramble-reveal', 'fade-out', 'glitch', 'banner', 4, 0.4],
      ['285-vhs-caption', 'VHS Caption', 'Retro video-style text with controlled scanline movement.', 'Courier New', '700', 0, 1, '#FDE047', '#FB7185', '#000000', 0.72, 0, '#000000', '-2px 0 #EC4899, 2px 0 #06B6D4', 'glitch', 'fade-out', 'rgb-split', 'banner', 2, 0.5],
      ['286-scanline-reveal', 'Scanline Reveal', 'Horizontal scanline uncovers the caption.', 'Space Grotesk', '700', 0, 1, '#22D3EE', '#FFFFFF', '#020617', 0.85, 0, '#000000', '0 0 10px #22D3EE', 'wipe-reveal', 'fade-out', 'highlight-tracking', 'banner', 4, 0.5],
      ['287-liquid-morph', 'Liquid Morph', 'Letters morph into the next caption.', 'Poppins', '800', 0, 0, '#FFFFFF', '#A855F7', '#000000', 0, 1, '#000000', '0 0 12px rgba(168,85,247,0.5)', 'blur-in', 'blur-out', 'wave-movement', 'color', 0, 0],
      ['288-particle-assemble', 'Particle Assemble', 'Text forms from small particles.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '', 'particle-entrance', 'fade-out', 'highlight-tracking', 'color', 0, 0.2],
      ['289-magnetic-words', 'Magnetic Words', 'Individual words attract and settle into position.', 'Inter', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'text-scatter', 'fade-out', 'spring-pop', 'color', 0, 0],
      ['290-gravity-drop', 'Gravity Drop', 'Words fall into place using simulated gravity easing.', 'Oswald', '900', 0, 1, '#FFFFFF', '#F97316', '#000000', 0, 3, '#000000', '', 'slide-down', 'drop-out', 'elastic-bounce', 'scale', 0, 0.4],
      ['291-word-orbit', 'Word Orbit', 'Active word follows an orbital motion path.', 'Space Grotesk', '800', 0, 0, '#FFFFFF', '#22D3EE', '#000000', 0, 2, '#000000', '', 'rotate-in', 'fade-out', 'wave-movement', 'color', 0, 0],
      ['292-waveform-sync', 'Waveform Sync', 'Animated text responds to the audio waveform.', 'Poppins', '800', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, '#000000', '', 'wave-movement', 'fade-out', 'glow-pulse', 'scale', 0, 0],
      ['293-kinetic-scatter', 'Kinetic Scatter', 'Words appear scattered before aligning into a phrase.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#F43F5E', '#000000', 0, 2, '#000000', '', 'text-scatter', 'fade-out', 'spring-pop', 'color', 0, 0],
      ['294-echo-trail', 'Echo Trail', 'Moving text leaves fading visual copies.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#38BDF8', '#000000', 0, 1, '#000000', '0 0 12px rgba(56,189,248,0.65)', 'motion-blur', 'fade-out', 'glow-pulse', 'color', 0, 0.3],
      ['295-mirror-flip', 'Mirror Flip', 'Text enters with a mirrored transformation.', 'Space Grotesk', '800', 0, 1, '#FFFFFF', '#FBBF24', '#000000', 0, 2, '#000000', '', 'flip-in', 'fade-out', 'highlight-tracking', 'color', 0, 0.3],
      ['296-lens-distortion', 'Lens Distortion', 'Controlled spatial distortion resolves into readable text.', 'Inter', '800', 0, 0, '#FFFFFF', '#A855F7', '#000000', 0, 2, '#000000', '', 'zoom-in', 'blur-out', 'rgb-split', 'color', 0, 0],
      ['297-motion-blur-punch', 'Motion Blur Punch', 'Fast movement with directional motion blur.', 'Oswald', '900', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, '#000000', '', 'motion-blur', 'fade-out', 'spring-pop', 'scale', 0, 0.4],
      ['298-split-screen-type', 'Split-Screen Type', 'Multiple text sections animate in separate regions.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#22D3EE', '#09090B', 0.72, 0, '#000000', '', 'slide-left', 'slide-right', 'highlight-tracking', 'banner', 8, 0.3],
      ['299-fragment-assemble', 'Fragment Assemble', 'Broken typographic fragments combine into words.', 'Space Grotesk', '800', 0, 1, '#FFFFFF', '#F472B6', '#000000', 0, 2, '#000000', '', 'text-scatter', 'fade-out', 'glitch', 'color', 0, 0.2],
      ['300-pulse-matrix', 'Pulse Matrix', 'Words appear within a digital matrix-style animation.', 'JetBrains Mono', '800', 0, 1, '#4ADE80', '#FFFFFF', '#022C22', 0.88, 0, '#000000', '0 0 12px #22C55E', 'scramble-reveal', 'fade-out', 'glow-pulse', 'banner', 6, 0.4]
    ]
  };

  function mapAssBase(cat, entryAnim, activeTreatment) {
    if (activeTreatment === 'word-box') return 'yellow-box-highlight';
    if (activeTreatment === 'karaoke' || cat === 'Karaoke and Word-by-Word') return 'yellow-karaoke';
    if (cat === 'Neon, Glow and Cyber') return 'neon-captions';
    if (cat === 'Podcast and Interview') return 'podcast-pro';
    if (cat === 'Cinematic and Editorial') return 'premium-editorial';
    if (cat === 'Indian, Hindi and Hinglish') return 'hinglish-caption';
    if (cat === 'News and Educational') return 'news-broadcast';
    if (entryAnim === 'typewriter') return 'typewriter';
    if (entryAnim === 'elastic-bounce' || entryAnim === 'spring-pop') return 'viral-word-pop';
    return 'minimal-montserrat';
  }

  const TEMPLATES = [];
  let num = 1;
  Object.keys(RAW_CATEGORIES).forEach((category) => {
    RAW_CATEGORIES[category].forEach((row) => {
      const [
        id, name, desc, font, fontWeight, italic, uppercase,
        color, activeColor, bgColor, bgOpacity, outlineWidth,
        outlineColor, glow, entryAnim, exitAnim, highlightAnim,
        activeTreatment, borderRadius, letterSpacing
      ] = row;
      const numStr = String(num).padStart(3, '0');
      const isTrending = num <= 10 || [21, 24, 41, 43, 61, 72, 81, 101, 129, 161, 181, 241, 261, 263, 281].includes(num);
      TEMPLATES.push({
        id,
        num: numStr,
        name,
        category,
        trending: isTrending,
        recommended: [1, 21, 41, 43, 61, 72, 81, 101, 122, 166, 181, 223, 241, 261, 266, 281].includes(num),
        font,
        fontSize: uppercase ? 52 : 46,
        fontWeight,
        fontStyle: italic ? 'italic' : 'normal',
        uppercase: !!uppercase,
        italic: !!italic,
        letterSpacing,
        lineHeight: 1.25,
        color,
        activeColor,
        gradient: activeTreatment === 'gradient' ? `linear-gradient(90deg, ${color}, ${activeColor})` : '',
        outlineColor,
        outlineWidth,
        bgColor,
        bgOpacity,
        borderRadius,
        padding: bgOpacity > 0 ? '6px 14px' : '4px 8px',
        shadow: glow || '0 3px 10px rgba(0,0,0,0.9)',
        glow,
        alignment: 'center',
        anchor: 'bottom',
        maxWordsPerLine: 5,
        maxLines: 2,
        activeTreatment,
        inactiveTreatment: activeTreatment === 'karaoke' ? 'dimmed' : 'normal',
        entryAnim,
        exitAnim,
        highlightAnim,
        anim: entryAnim,
        easing: entryAnim === 'elastic-bounce' ? 'cubic-bezier(0.34,1.56,0.64,1)' : 'ease-out',
        durationMs: 240,
        staggerMs: 45,
        intensity: 1.0,
        safeMargins: { top: 80, bottom: 140, left: 60, right: 60 },
        swatches: SWATCHES,
        desc,
        assBase: mapAssBase(category, entryAnim, activeTreatment),
        preview: {
          bg: '#0c0c12',
          text: color,
          accent: activeColor,
          boxBg: bgOpacity > 0 ? bgColor : '',
          uppercase: !!uppercase,
          italic: !!italic,
          weight: fontWeight,
          stroke: outlineWidth > 0 ? `${outlineWidth}px ${outlineColor}` : '',
          glow
        }
      });
      num++;
    });
  });

  // 25 Cinematic Dynamic & Keyword Emphasis Presets (301 - 325)
  const CINEMATIC_DYNAMIC_SPECS = [
    ['301-cinematic-underline', 'Cinematic Underline', 'Normal white captions with oversized keywords and smooth animated underline.', 'Montserrat', '700', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, 'left-to-right', 1.55, 'fade-in', 'underline-sweep', false],
    ['302-power-word-punch', 'Power Word Punch', 'Important keywords suddenly scale up with a subtle spring animation.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FFE600', '#000000', 0, 3, 'none', 1.75, 'spring-pop', 'spring-pop', false],
    ['303-editorial-emphasis', 'Editorial Emphasis', 'Elegant cinematic typography with large bold keywords and thin underlines.', 'Playfair Display', '700', 0, 0, '#F8FAFC', '#D4AF37', '#000000', 0, 1, 'slow-editorial', 1.6, 'blur-in', 'underline-sweep', false],
    ['304-big-word-reveal', 'Big Word Reveal', 'Normal sentence remains small while important words appear dramatically large.', 'Inter', '800', 0, 0, '#CBD5E1', '#FFFFFF', '#000000', 0, 2, 'none', 1.9, 'scale-in', 'spring-pop', false],
    ['305-yellow-marker-cinematic', 'Yellow Marker Cinematic', 'Large important keywords with yellow animated marker strokes underneath.', 'Montserrat', '800', 0, 1, '#FFFFFF', '#FACC15', '#000000', 0, 2, 'marker', 1.65, 'fade-in', 'marker-reveal', false],
    ['306-signature-podcast', 'Signature Podcast', 'Bold white captions, large highlighted words and clean underline animation.', 'Poppins', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 2, 'center-out', 1.55, 'slide-up', 'underline-sweep', false],
    ['307-minimal-kinetic', 'Minimal Kinetic', 'Small clean text with important words enlarged through smooth transitions.', 'Inter', '600', 0, 0, '#E2E8F0', '#FFFFFF', '#000000', 0, 1, 'fast-cinematic', 1.5, 'fade-in', 'scale-in', false],
    ['308-double-underline', 'Double Underline', 'Important words appear with two animated underline strokes.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, 'dual-stroke', 1.55, 'fade-in', 'underline-sweep', false],
    ['309-word-zoom-cinematic', 'Word Zoom Cinematic', 'Important words zoom in smoothly, settle and return to normal scale.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#22D3EE', '#000000', 0, 2, 'none', 1.7, 'zoom-in', 'zoom-in', false],
    ['310-highlight-and-punch', 'Highlight & Punch', 'Important words receive a background highlight and controlled scale punch.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#000000', '#FACC15', 1, 0, 'highlight-bar', 1.6, 'spring-pop', 'marker-reveal', false],
    ['311-dramatic-serif', 'Dramatic Serif', 'Elegant serif typography with enlarged key phrases and cinematic entrance.', 'Playfair Display', '700', 1, 0, '#FDF6E2', '#F59E0B', '#000000', 0, 1, 'slow-editorial', 1.65, 'blur-in', 'fade-in', false],
    ['312-bold-documentary', 'Bold Documentary', 'Documentary-inspired captions with large important words and fine underlines.', 'Inter', '800', 0, 0, '#F1F5F9', '#FBBF24', '#000000', 0, 2, 'left-to-right', 1.6, 'slide-up', 'underline-sweep', false],
    ['313-white-and-gold', 'White & Gold', 'White sentence text with gold oversized keywords and a gold underline.', 'Playfair Display', '700', 0, 0, '#FFFFFF', '#D4AF37', '#000000', 0, 1, 'gradient', 1.7, 'fade-in', 'underline-sweep', false],
    ['314-split-emphasis', 'Split Emphasis', 'Normal words appear on line 1 while powerful keywords appear larger on line 2.', 'Montserrat', '800', 0, 1, '#CBD5E1', '#FFE600', '#000000', 0, 2, 'center-out', 1.8, 'slide-up', 'spring-pop', true],
    ['315-kinetic-underline', 'Kinetic Underline', 'A line draws itself beneath important words following the spoken timing.', 'Poppins', '700', 0, 0, '#FFFFFF', '#34D399', '#000000', 0, 2, 'elastic', 1.5, 'fade-in', 'underline-sweep', false],
    ['316-focus-word', 'Focus Word', 'Entire sentence stays subtle while one important word gets large central focus.', 'Montserrat', '800', 0, 0, '#94A3B8', '#FFFFFF', '#000000', 0, 2, 'center-out', 1.95, 'blur-in', 'scale-in', false],
    ['317-cinematic-marker', 'Cinematic Marker', 'Large expressive keywords with hand-drawn marker animation.', 'Poppins', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, 'brush-stroke', 1.65, 'fade-in', 'marker-reveal', false],
    ['318-scale-contrast', 'Scale Contrast', 'Alternating small normal words and oversized emphasis words.', 'Oswald', '900', 0, 1, '#CBD5E1', '#FFDE00', '#000000', 0, 3, 'none', 1.85, 'spring-pop', 'spring-pop', false],
    ['319-neon-underline', 'Neon Underline', 'Important words enlarge and receive a subtle animated neon underline.', 'Space Grotesk', '800', 0, 0, '#FFFFFF', '#00F5FF', '#000000', 0, 1, 'neon', 1.6, 'fade-in', 'glow-pulse', false],
    ['320-luxury-podcast', 'Luxury Podcast', 'Premium typography with oversized serif keywords and elegant transitions.', 'Playfair Display', '700', 0, 0, '#F5E6C8', '#D4AF37', '#000000', 0, 1, 'hand-drawn', 1.65, 'blur-in', 'underline-sweep', false],
    ['321-word-drop', 'Word Drop', 'Important words drop into position with controlled cinematic easing.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#F97316', '#000000', 0, 2, 'right-to-left', 1.7, 'slide-down', 'spring-pop', false],
    ['322-progressive-emphasis', 'Progressive Emphasis', 'Important words gradually grow in size while being spoken.', 'Poppins', '800', 0, 0, '#FFFFFF', '#38BDF8', '#000000', 0, 2, 'wavy', 1.6, 'scale-in', 'wave-movement', false],
    ['323-red-accent', 'Red Accent', 'White captions with large red emphasis words and animated red underline.', 'Montserrat', '900', 0, 1, '#FFFFFF', '#EF4444', '#000000', 0, 2, 'fast-cinematic', 1.7, 'spring-pop', 'underline-sweep', false],
    ['324-dramatic-keyword-stack', 'Dramatic Keyword Stack', 'Normal sentence transitions into a large two-line keyword composition.', 'Oswald', '900', 0, 1, '#E2E8F0', '#FACC15', '#000000', 0, 3, 'broken-line', 1.85, 'slide-up', 'spring-pop', true],
    ['325-master-cinematic', 'Master Cinematic', 'Combines large keyword emphasis, underline, scale animation and cinematic fades.', 'Montserrat', '800', 0, 0, '#FFFFFF', '#FBBF24', '#000000', 0, 2, 'left-to-right', 1.75, 'blur-in', 'spring-pop', false]
  ];

  CINEMATIC_DYNAMIC_SPECS.forEach((row) => {
    const [
      id, name, desc, font, fontWeight, italic, uppercase,
      color, activeColor, bgColor, bgOpacity, outlineWidth,
      underlineStyle, scaleContrast, entryAnim, highlightAnim, splitEmphasis
    ] = row;
    const numStr = String(num).padStart(3, '0');
    TEMPLATES.push({
      id,
      num: numStr,
      name,
      category: 'Cinematic Dynamic',
      trending: true,
      recommended: true,
      isCinematicDynamic: true,
      scaleContrast,
      underlineStyle,
      underlineColor: activeColor,
      underlineThickness: 3,
      underlineGap: 4,
      splitEmphasis,
      emphasisLevel: scaleContrast >= 1.75 ? 'high' : 'medium',
      font,
      fontSize: 44,
      fontWeight,
      fontStyle: italic ? 'italic' : 'normal',
      uppercase: !!uppercase,
      italic: !!italic,
      letterSpacing: 0.3,
      lineHeight: 1.3,
      color,
      activeColor,
      gradient: underlineStyle === 'gradient' ? `linear-gradient(90deg, ${color}, ${activeColor})` : '',
      outlineColor: '#000000',
      outlineWidth,
      bgColor,
      bgOpacity,
      borderRadius: bgOpacity > 0 ? 8 : 0,
      padding: bgOpacity > 0 ? '4px 12px' : '4px 8px',
      shadow: underlineStyle === 'neon' ? `0 0 14px ${activeColor}` : '0 3px 12px rgba(0,0,0,0.92)',
      glow: underlineStyle === 'neon' ? `0 0 14px ${activeColor}` : '',
      alignment: 'center',
      anchor: 'bottom',
      maxWordsPerLine: 5,
      maxLines: 2,
      activeTreatment: underlineStyle === 'highlight-bar' ? 'word-box' : (underlineStyle !== 'none' ? 'underline' : 'scale'),
      inactiveTreatment: 'normal',
      entryAnim,
      exitAnim: 'fade-out',
      highlightAnim,
      anim: entryAnim,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      durationMs: 260,
      staggerMs: 40,
      intensity: 1.0,
      safeMargins: { top: 80, bottom: 140, left: 60, right: 60 },
      swatches: SWATCHES,
      desc,
      assBase: underlineStyle === 'highlight-bar' ? 'yellow-box-highlight' : (underlineStyle === 'neon' ? 'neon-captions' : 'minimal-montserrat'),
      preview: {
        bg: '#0b0b11',
        text: color,
        accent: activeColor,
        boxBg: bgOpacity > 0 ? bgColor : '',
        uppercase: !!uppercase,
        italic: !!italic,
        weight: fontWeight,
        stroke: outlineWidth > 0 ? `${outlineWidth}px #000000` : '',
        glow: underlineStyle === 'neon' ? `0 0 12px ${activeColor}` : ''
      }
    });
    num++;
  });

  const UNDERLINE_STYLES = [
    { id: 'none', name: 'None' },
    { id: 'left-to-right', name: '1. Left-to-Right Draw' },
    { id: 'right-to-left', name: '2. Right-to-Left Draw' },
    { id: 'center-out', name: '3. Center-Out Draw' },
    { id: 'dual-stroke', name: '4. Dual-Stroke Double' },
    { id: 'brush-stroke', name: '5. Brush Stroke' },
    { id: 'marker', name: '6. Yellow/Accent Marker' },
    { id: 'hand-drawn', name: '7. Hand-Drawn' },
    { id: 'neon', name: '8. Neon Glow Underline' },
    { id: 'gradient', name: '9. Animated Gradient' },
    { id: 'elastic', name: '10. Elastic Draw' },
    { id: 'wavy', name: '11. Wavy Underline' },
    { id: 'fast-cinematic', name: '12. Fast Cinematic' },
    { id: 'slow-editorial', name: '13. Slow Editorial' },
    { id: 'broken-line', name: '14. Broken Dashed' },
    { id: 'highlight-bar', name: '15. Highlight Bar' }
  ];

  // Dynamic Hinglish + English Keyword Emphasis Analyzer (respects manual overrides!)
  const STOP_WORDS = new Set([
    'aaj', 'kal', 'abhi', 'main', 'mai', 'hum', 'aap', 'aapko', 'aapki', 'aapke', 'apne', 'apna',
    'ek', 'ye', 'yeh', 'woh', 'wo', 'is', 'us', 'toh', 'agar', 'aur', 'ya', 'ke', 'ka', 'ki',
    'me', 'mein', 'par', 'pe', 'se', 'ko', 'hai', 'hain', 'hoon', 'ho', 'tha', 'thi', 'the',
    'kar', 'karo', 'karte', 'sakte', 'sakta', 'sakti', 'wala', 'wale', 'wali', 'raha', 'rahi', 'rhe',
    'guys', 'bhai', 'yaar', 'bahut', 'kaafi', 'bhi', 'nahi', 'haan', 'jo', 'seekhna', 'chahte',
    'the', 'a', 'an', 'and', 'or', 'to', 'for', 'of', 'in', 'on', 'with', 'that', 'this', 'you', 'your', 'can', 'will'
  ]);
  const POWER_WORDS = new Set([
    'ai', 'tool', 'tools', 'important', 'completely', 'change', 'secret', 'trick', 'amazing', 'viral',
    'best', 'fast', 'free', 'pro', 'mistake', 'stop', 'never', 'always', 'productivity', 'system',
    'workflow', 'workflows', 'automation', 'automate', 'agent', 'agents', 'coding', 'langgraph',
    'chatgpt', 'openai', 'claude', 'gemini', 'python', 'api', 'mcp', 'rag', 'money', 'business',
    'growth', 'revenue', 'success', 'crazy', 'insane', 'zaroori', 'zabardast', 'dhamaka', 'khatarnak'
  ]);

  function analyzeWordEmphasis(words, aiMode) {
    const mode = aiMode || 'automatic';
    if (!Array.isArray(words) || words.length === 0) return [];
    const maxAuto = mode === 'minimal' ? 1 : (mode === 'aggressive' ? 4 : 2);
    let autoCount = 0;

    return words.map((w, idx) => {
      // Manual override NEVER overridden by AI
      if (w.manualEmphasis === 'very_important') return { level: 2, isManual: true };
      if (w.manualEmphasis === 'important' || w.emphasis) return { level: 1, isManual: true };
      if (w.manualEmphasis === 'none') return { level: 0, isManual: true };
      if (mode === 'manual') return { level: 0, isManual: false };

      const clean = String(w.word || '').toLowerCase().replace(/[^a-z0-9\u0900-\u097f]/g, '');
      if (!clean) return { level: 0, isManual: false };

      const isNumber = /^\d+[%xkm]?$/i.test(clean);
      const isPower = POWER_WORDS.has(clean);
      const isLongContentWord = !STOP_WORDS.has(clean) && clean.length >= 6;
      const prevClean = idx > 0 ? String(words[idx - 1].word || '').toLowerCase().replace(/[^a-z0-9]/g, '') : '';
      const followsNumber = /^\d+$/.test(prevClean) && !STOP_WORDS.has(clean);

      if (autoCount < maxAuto && (isNumber || isPower || followsNumber || (mode === 'aggressive' && isLongContentWord))) {
        autoCount++;
        const level = (isPower && (mode === 'cinematic' || mode === 'aggressive')) || followsNumber ? 2 : 1;
        return { level, isManual: false };
      }
      return { level: 0, isManual: false };
    });
  }

  window.CAPTION_TEMPLATE_CATEGORIES = CATEGORIES;
  window.CAPTION_ANIMATION_PRIMITIVES = ANIMATION_PRIMITIVES;
  window.UNDERLINE_STYLES = UNDERLINE_STYLES;
  window.analyzeWordEmphasis = analyzeWordEmphasis;
  window.CAPTION_TEMPLATES = TEMPLATES;
})();
