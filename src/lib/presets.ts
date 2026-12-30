import type { MemoryPreset } from '../types/katran';

export const REFERENCE_FRAMES = [
  {
    id: 'aloo-tikki',
    title: 'Aloo Tikki Tawa Macro',
    ratio: '9:16',
    image: '/src/assets/images/reel_aloo_tikki_1798641629970.jpg',
    caption: 'Crispy golden crust, cast-iron sizzle, dual chutney ribbon',
  },
  {
    id: 'paneer-sabji',
    title: 'Copper Handi Paneer',
    ratio: '9:16',
    image: '/src/assets/images/reel_paneer_sabji_1798641628445.jpg',
    caption: 'Charred paneer, glossy saffron gravy, rising steam particles',
  },
  {
    id: 'masala-chai',
    title: 'Kulhad Masala Chai',
    ratio: '9:16',
    image: '/src/assets/images/reel_masala_chai_1798641629835.jpg',
    caption: 'Slow-pour golden arc, floating spice dust, warm rim light',
  },
];

export const DEFAULT_PRESETS: MemoryPreset[] = [
  {
    id: 'cgi-indian-food',
    label: '3D CGI Indian Food',
    pageOrNiche: '3D CGI Indian Food / Aloo Tikki / Paneer Sabji',
    languageAndTone: 'Hinglish — crisp, playful, sensory ASMR-first narrator with tight 3–6 word lines',
    memoryGuidelines:
      'Visual lock: photorealistic macro 3D CGI food on dark cast-iron or hammered copper cookware with moody amber tungsten rim light and steam. Never show brand logos, watermarks, or real celebrity likenesses. Avoid repeating plain "cheese pull" hooks from last week. Keep cooking claims grounded—no fake health/miracle claims. Target 35–48s vertical 9:16 loopable ending.',
    sources: ['YouTube', 'Instagram Trends', 'Google News', 'X / Twitter', 'Reddit'],
    sampleMetrics: `Reel 1: "Sizzling Aloo Tikki Mint Chutney Slow-Mo" | Views: 84,200 | Avg Watch: 29s/34s (85%) | Shares: 2,410 | Saves: 1,890
Reel 2: "Copper Handi Paneer Butter Tadka ASMR" | Views: 61,500 | Avg Watch: 26s/38s (68%) | Shares: 1,540 | Saves: 2,120
Reel 3: "5 Mistakes Making Crispy Pakora" | Views: 9,800 | Avg Watch: 11s/45s (24%) | Shares: 85 | Saves: 140
Reel 4: "History of Samosa in 40 Seconds" | Views: 6,200 | Avg Watch: 9s/42s (21%) | Shares: 42 | Saves: 65`,
    referenceImage: '/src/assets/images/reel_aloo_tikki_1798641629970.jpg',
  },
  {
    id: 'tech-explainers',
    label: 'Everyday Tech Breakdown',
    pageOrNiche: 'Everyday Consumer Tech & Hidden Phone Features',
    languageAndTone: 'English — sharp, calm, zero-hype explainer tone',
    memoryGuidelines:
      'Never recommend sketchy APKs, piracy apps, or unverified battery hacks. Avoid clickbait "delete this right now" urgency. No competitor brand logo close-ups as primary hero frame. Prefer clean desk overhead 9:16 lighting with clear captions.',
    sources: ['YouTube', 'Google News', 'X / Twitter', 'LinkedIn', 'Reddit'],
    sampleMetrics: '',
  },
  {
    id: 'finance-habits',
    label: 'Personal Finance Micro-Stories',
    pageOrNiche: 'Personal Finance Habits for Young Professionals in India',
    languageAndTone: 'Hinglish — grounded, practical, relatable big-sibling tone',
    memoryGuidelines:
      'No guaranteed return claims, no stock tips, no crypto hype, no fake urgency. Always frame as general education, never personalized financial advice. Keep visuals clean editorial motion cards and everyday objects.',
    sources: ['YouTube', 'Instagram Trends', 'Google News', 'LinkedIn', 'Reddit'],
    sampleMetrics: '',
  },
];
