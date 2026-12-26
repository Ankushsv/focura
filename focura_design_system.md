# DESIGN.md — Focura Calm Focus & ADHD-Friendly Design System

## 1. Design Philosophy & Core Principles
Focura’s design system is built around a **muted dark sage-green foundation** grounded by **deep forest-charcoal**, accented with **dusty lavender** as the primary focal spotlight and supported by **calm earthy semantic tones** (warm sand, muted terracotta, and twilight slate). It is engineered to eliminate visual clutter, cognitive overload, and eye fatigue for ADHD minds and deep-focus sessions.

- **Restrained Spotlight Effect (60-30-10 Rule):**
  - **60% Dominant Canvas:** Deep forest-charcoal (`#161A14`) keeps the workspace quiet and glare-free.
  - **30% Secondary Surfaces:** Muted sage-charcoal cards, sidebars, and dividers (`#1F241C`, `#282F24`) establish clear spatial grouping.
  - **10% Focal Accent:** Dusty lavender (`#A794C8`) is reserved strictly for primary calls-to-action, active focus cues, and progress indicators so your eye immediately locks onto the next step.
- **Hierarchy Through Value, Not Noise:** Containers are separated with subtle lightness shifts and `1px` borders rather than heavy drop shadows or competing bright hues.
- **Situational Typography:** Four distinct, neuro-inclusive fonts give each type of information (greetings, UI controls, deep reading, and live timers/data) an unmistakable visual identity.
- **Low-Stimulation Motion:** No pulsing dots, bouncy animations, or auto-playing distractions. All transitions stay calm and predictable (`150ms–200ms ease-out`).

---

## 2. Color System (Dark Sage + Dusty Lavender)

### 2.1 Surface & Background Tokens (60% / 30%)
| Token Name | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#161A14` | Primary application background (deep forest charcoal) |
| `--bg-surface` | `#1F241C` | Elevated cards (`Focus Next`, `Tasks`, `Today's capacity`, right rail) |
| `--bg-surface-muted` | `#282F24` | Sidebar, secondary buttons, input fields, hover states |
| `--bg-sage-tint` | `#2D3628` | Active sidebar item (`Dashboard`), subtle structural highlights |
| `--bg-overlay` | `rgba(22, 26, 20, 0.55)` | Modal & command palette backdrop |

### 2.2 Primary Focal Accent — Dusty Lavender (10% Spotlight)
| Token Name | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--lavender-primary` | `#A794C8` | Primary CTA buttons (`Start Focus Block`, `Start focus →`), paired with `#161A14` text |
| `--lavender-hover` | `#B8A6D9` | Hover/pressed state for primary CTAs |
| `--lavender-muted` | `#8E7AA6` | Active task dots, progress bar fill, subtle focus icons |
| `--lavender-tint` | `rgba(167, 148, 200, 0.12)` | Soft pill backgrounds (`Spotlight`), active focus ring glow |

### 2.3 Earthy Semantic & Secondary Accents
Used sparingly so every color communicates a clear, non-alarming meaning:
| Token Name | Hex | Tint (`12%`) | Usage |
| :--- | :--- | :--- | :--- |
| `--accent-sand` | `#C8AE7D` | `rgba(200, 174, 125, 0.12)` | `Gentle` mode pill, in-progress nudges, soft warnings |
| `--accent-terracotta` | `#D4846A` | `rgba(212, 132, 106, 0.12)` | Overdue tasks, destructive actions, gentle priority alerts (no harsh red) |
| `--accent-slate` | `#5C728E` | `rgba(92, 114, 142, 0.12)` | Passive filters, `Soundscapes`, `Overlay HUD`, calm background trackers |
| `--accent-sage` | `#98A869` | `rgba(152, 168, 105, 0.12)` | Completed tasks, saved states, `Deep in focus` online dot |

### 2.4 Typography & Ink Tokens
| Token Name | Hex | Usage |
| :--- | :--- | :--- |
| `--text-primary` | `#ECEFE8` | Headings, task titles, primary copy (high contrast off-white) |
| `--text-secondary` | `#B4BDB0` | Sidebar navigation, card subtitles, secondary labels |
| `--text-muted` | `#848F7F` | Timestamps, metadata (`medium energy · +25 XP`), placeholders |
| `--text-accent` | `#D6C7EB` | Greeting username (`ankushsinghv77`), active inline links |
| `--text-on-accent` | `#161A14` | Dark high-contrast ink inside solid `--lavender-primary` buttons |

### 2.5 Border & Divider Tokens
| Token Name | Hex | Usage |
| :--- | :--- | :--- |
| `--border-subtle` | `#2F372B` | Card outlines, section dividers, sidebar separator |
| `--border-default` | `#3E4839` | Secondary buttons (`Focus`), inputs, interactive card hover borders |
| `--border-focus` | `#A794C8` | Keyboard focus ring (`2px solid #A794C8; outline-offset: 2px;`) |

---

## 3. Situational Typography System (Sora Edition)

Instead of using one font everywhere, Focura assigns **four specialized fonts** to four distinct cognitive jobs. Your brain recognizes whether it is looking at a heading, a control, reading material, or live data before even processing the words.

### 3.1 Font Roles & Assignments
| Role / Situation | Font Family | Why It Works Here | Where to Use in Focura |
| :--- | :--- | :--- | :--- |
| **1. Display & Greetings** | **`Sora`** | Clean geometric proportions with a sharp, engineered identity at `22px+`. | `Good evening, ankushsinghv77`, active hero task (`INS`), Mastery Path titles. |
| **2. UI Navigation & Controls** | **`Inter`** | Neutral, compact, and razor-sharp at `12px–15px` (with stylistic sets enabled for distinct `I / l / 1`). | Sidebar links, buttons (`Start Focus Block`, `Focus`), card headers (`Tasks`, `Today's capacity`), pills. |
| **3. Deep Reading & Notes** | **`Atkinson Hyperlegible`** | Asymmetrical, unmistakably distinct letterforms (`I/l/1`, `b/d/p/q`) eliminate visual fatigue during long sessions. | Task descriptions, `Focus Memory` notes, `AI Sage` responses, study panes. |
| **4. Timers, Stats & Metadata** | **`IBM Plex Mono`** | Refined monospace with `tabular-nums` keeps countdowns and metrics aligned without horizontal jitter. | Live timer (`234:03`), date (`WED, NOV 25, 2026`), capacity (`0.0h / 3.0h`), streak/hours, `+25 XP`. |

### 3.2 Type Scale
| Token | Font | Size / Line Height | Weight | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `display` | `Sora` | `28px / 36px` | `600` | `-0.025em` | Page greeting (`Good evening, ...`), hero focus title |
| `h1` | `Sora` | `20px / 28px` | `600` | `-0.02em` | Major section headers |
| `h2` | `Inter` | `16px / 24px` | `600` | `-0.01em` | Card headers (`Tasks`, `Today's capacity`) |
| `body-reading` | `Atkinson Hyperlegible` | `16px / 26px` | `400` | `0.01em` | Long-form notes, `AI Sage` chat, study content |
| `body-ui` | `Inter` | `14px / 20px` | `500` | `0` | Task list titles, sidebar items, standard UI copy |
| `label` | `Inter` | `13px / 18px` | `600` | `0.01em` | Buttons, status pills (`Gentle`, `Spotlight`) |
| `mono-stat` | `IBM Plex Mono` | `22px / 28px` | `500` | `-0.02em` | Dashboard counters (`0`, `3.0`) |
| `mono-meta` | `IBM Plex Mono` | `12px / 16px` | `400` | `0.04em` | Uppercase dates, timers (`234:03`), `+25 XP`, `0.0h / 3.0h` |

### 3.3 ADHD Reading & Formatting Rules
- **Strict Left Alignment:** Never justify body text (prevents distracting "rivers of whitespace").
- **Reading Measure:** Cap long-form reading blocks (`AI Sage`, `Focus Memory`) at `60ch – 68ch`.
- **No Italics for Emphasis:** Italics soften letter shapes and slow scanning; use **bold weight** or `--text-accent` (`#D6C7EB`) instead.
- **Never Mix Fonts Inside One Control:** Keep a button or pill strictly in a single font (`Inter` for actions, `IBM Plex Mono` for pure timer pills).

---

## 4. Layout, Spacing & Elevation
- **Grid Unit:** Strict `4px` base scale (`4, 8, 12, 16, 24, 32, 48px`).
- **Card Padding:** `20px 24px` inside primary dashboard cards; `16px` gap between stacked cards.
- **Border Radius:**
  - `6px` — Small tags, checkboxes, inner list buttons
  - `8px` — Primary/secondary buttons, inputs
  - `12px` — Dashboard cards, task rows
  - `9999px` — Status pills (`Gentle`, `Focus · 234:03`, `Spotlight`)
- **Elevation (Flat-First):** Rely on `1px solid var(--border-subtle)` + background value steps. Reserve soft shadows (`0 8px 24px rgba(0, 0, 0, 0.28)`) strictly for floating modals and the `Overlay HUD`.

---

## 5. Component Specifications (Focura UI)

### 5.1 Buttons
- **Primary CTA (Max 1 per focal card / 2 per screen):**
  - Examples: `Start Focus Block`, `Start focus →`
  - Background: `--lavender-primary` (`#A794C8`), Hover: `--lavender-hover` (`#B8A6D9`)
  - Text: `--text-on-accent` (`#161A14`), `Inter 13px / 600`
  - Padding: `10px 18px`, Radius: `8px`
- **Secondary Action Button:**
  - Examples: Row-level `Focus` buttons, `Overlay HUD`
  - Background: `--bg-surface-muted` (`#282F24`), Border: `1px solid var(--border-default)`
  - Text: `--text-primary` (`#ECEFE8`), Hover border: `--lavender-muted`

### 5.2 Hero `Focus Next` Card
- Background: `--bg-surface` (`#1F241C`) with subtle top-left sage-to-surface tone
- Border: `1px solid var(--border-default)`, Radius: `12px`, Padding: `24px`
- Left indicator dot: `8px` circle in `--lavender-primary` (`#A794C8`)
- Task title (`INS`): `Sora 24px / 600` in `--text-primary`
- Estimate (`~73 min`): `IBM Plex Mono 12px` in `--text-muted`

### 5.3 Task Rows
- Background: `--bg-surface-muted` (`#282F24`) inside the `Tasks` card
- Border: `1px solid var(--border-subtle)`, Radius: `10px`, Padding: `14px 16px`
- Active/Focused Row: `3px solid var(--lavender-primary)` left accent bar + `--lavender-tint` subtle fill.
- Metadata (`medium energy · +25 XP`): `IBM Plex Mono 12px` in `--text-muted`.

### 5.4 Capacity Progress Bar
- Track: `--bg-surface-muted` (`#282F24`), Height: `8px`, Radius: `9999px`
- Fill: `--lavender-muted` (`#8E7AA6`) to `--lavender-primary` (`#A794C8`)
- Readout (`0.0h / 3.0h`): `IBM Plex Mono 13px` with `tabular-nums`.

### 5.5 Focus Mode Rules
- Collapse or dim the left sidebar when a focus timer is running.
- Keep visible primary actions to **3 or fewer** per screen.
- Keep `Overlay HUD` compact with high-contrast `IBM Plex Mono` numbers so a quick glance never breaks flow.

---

## 6. Ready-to-Use CSS Tokens (`tokens.css`)

```css
/* Google Fonts — Sora Situational Stack */
@import url('https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&family=Sora:wght@500;600;700&display=swap');

:root {
  /* 60% / 30% Dark Sage Surfaces */
  --bg-canvas: #161A14;
  --bg-surface: #1F241C;
  --bg-surface-muted: #282F24;
  --bg-sage-tint: #2D3628;
  --bg-overlay: rgba(22, 26, 20, 0.55);

  /* 10% Dusty Lavender Focal Accent */
  --lavender-primary: #A794C8;
  --lavender-hover: #B8A6D9;
  --lavender-muted: #8E7AA6;
  --lavender-tint: rgba(167, 148, 200, 0.12);

  /* Calm Earthy Semantic Accents */
  --accent-sand: #C8AE7D;
  --accent-sand-hover: #B79A63;
  --accent-sand-tint: rgba(200, 174, 125, 0.12);

  --accent-terracotta: #D4846A;
  --accent-terracotta-hover: #B45D43;
  --accent-terracotta-tint: rgba(212, 132, 106, 0.12);

  --accent-slate: #5C728E;
  --accent-slate-hover: #43526E;
  --accent-slate-tint: rgba(92, 114, 142, 0.12);

  --accent-sage: #98A869;
  --accent-sage-tint: rgba(152, 168, 105, 0.12);

  /* Typography & Ink */
  --text-primary: #ECEFE8;
  --text-secondary: #B4BDB0;
  --text-muted: #848F7F;
  --text-accent: #D6C7EB;
  --text-on-accent: #161A14;

  /* Borders */
  --border-subtle: #2F372B;
  --border-default: #3E4839;
  --border-focus: #A794C8;

  /* Situational Font Stacks */
  --font-display: 'Sora', sans-serif;
  --font-ui: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-reading: 'Atkinson Hyperlegible', sans-serif;
  --font-mono: 'IBM Plex Mono', monospace;

  /* Geometry & Measure */
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 9999px;
  --reading-measure: 65ch;
  --transition-calm: 180ms ease-out;
}

/* Situational Typography Utility Classes */
.text-display {
  font-family: var(--font-display);
  letter-spacing: -0.025em;
}

.text-ui {
  font-family: var(--font-ui);
  font-feature-settings: "cv02", "cv03", "cv04", "cv11";
}

.text-reading {
  font-family: var(--font-reading);
  line-height: 1.65;
  max-width: var(--reading-measure);
}

.text-data {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
```