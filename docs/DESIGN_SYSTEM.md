# LearnMalayLah — Visual Design System

## 1. Brand Personality

LearnMalayLah blends **warm Malaysian cultural craft** (tropical botanicals, batik linework, Bunga Raya hibiscus, Malayan tiger warmth) with **crisp, adult-friendly editorial clarity**.

- **Tone**: Warm, observant, locally knowledgeable, encouraging, never condescending or childish.
- **Anti-Cliché Rules**:
  - No Duolingo owl/UI cloning.
  - No purple-on-dark generic SaaS themes.
  - No pulsing neon "AI" biscuit pills, gradient headline gimmicks, or icon-stuffed clutter.
  - No over-nested cards or decorative noise competing with learning focus.

## 2. Color Palette & Contrast Rules

Grounded in Deep Research Deliverable 15 with verified WCAG AA contrast pairings:

### Light Mode (Default Canvas)
| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#FFF9EC` | Warm cream primary background |
| `--bg-surface` | `#FFFFFF` | Elevated cards, lesson stage, inputs |
| `--bg-subtle` | `#F5EDD8` | Secondary containers, warm dividers, hover fills |
| `--text-primary` | `#1F2937` | Charcoal primary copy (contrast > 13:1 on cream/white) |
| `--text-secondary` | `#4B5563` | Muted metadata and helper copy (> 6.8:1) |
| `--brand-primary` | `#0F6B4F` | Deep Jungle Green primary CTAs & active navigation (> 6.1:1 with white text) |
| `--brand-primary-hover` | `#0B523C` | Deepened forest green hover state |
| `--brand-gold` | `#F4B942` | Warm Gold celebration, mastery badges, highlights (paired with `#1F2937` ink) |
| `--brand-gold-ink` | `#8A5A00` | Accessible deep ochre for small text/badges on cream/white |
| `--accent-hibiscus` | `#C83E4D` | Restrained Bunga Raya hibiscus accent & gentle error indicators (> 5.1:1 with white) |

### Dark Mode (Tropical Forest Night)
| Token | Hex | Role |
| :--- | :--- | :--- |
| `--bg-canvas` | `#0E1A16` | Deep tropical forest slate |
| `--bg-surface` | `#152620` | Elevated card surface |
| `--bg-subtle` | `#1E352D` | Interactive subtle fill & borders |
| `--text-primary` | `#F5F2E9` | Warm parchment off-white |
| `--text-secondary` | `#B2C2BC` | Muted sage-neutral secondary copy |
| `--brand-primary` | `#2AA87B` | Luminous emerald primary CTA (paired with `#081C15` dark ink for high contrast) |
| `--brand-gold` | `#F6C55A` | Warm lantern gold |
| `--accent-hibiscus` | `#E46472` | High-contrast coral-hibiscus on dark surfaces |

> **Accessibility Rule**: Never use light gold (`#F4B942`) for small text on white/cream surfaces. Never convey correct/incorrect states by color alone — always pair color with explicit icons and labels (`Correct` / `Keep practicing`).

## 3. Typography

- **Display / Headings**: `'Outfit', system-ui, -apple-system, sans-serif` — friendly geometric clarity with tight editorial tracking (`-0.02em`).
- **Body / UI**: `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif` — highly legible across Latin/Malay text and mobile screens.
- **Offline Fallback**: Clean system sans-serif stack guarantees crisp layout even completely offline before web fonts cache.

## 4. Mascot — Rimau the Malayan Tiger

- **Asset**: Original flat-editorial portrait (`public/assets/rimau-mascot.jpg`) depicting a friendly Malayan tiger cub wearing a deep jungle green batik neckerchief with gold leaf accents, reading a notebook beside a Malaysian hibiscus flower.
- **Usage**: Hero welcome on Landing, onboarding encouragement, lesson completion celebration, and subtle guide notes ("Rimau's Culture Tip"). Keep decorative placement restrained so exercise screens remain distraction-free.

## 5. Layout, Spacing & Accessibility

- **Mobile-first Information Architecture**:
  - Bottom navigation bar on mobile (`Learn`, `Review`, `Reference`, `Settings`) with >= 44px touch targets.
  - Clean sticky top bar on desktop; focused full-bleed distractor-free chrome during active lessons.
- **Dominant Action**: The Learning Dashboard highlights one clear primary action — **Continue Learning** — rather than burying learners under noisy widgets.
- **Motion**: Smooth, lightweight CSS transitions (`150ms–240ms cubic-bezier(0.2, 0.8, 0.2, 1)`) respecting `prefers-reduced-motion: reduce`.
