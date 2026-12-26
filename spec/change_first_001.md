Apply the following research-backed ADHD 
design system changes across ALL pages 
in Focura. These are not cosmetic — each 
change addresses a specific neurological 
need of ADHD users.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. TYPOGRAPHY OVERHAUL
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Install via Google Fonts:
  Lexend (weights 400, 500, 600, 700)
  Atkinson Hyperlegible (400, 700)

Replace ALL body text and UI labels 
currently using Space Grotesk with Lexend.
Lexend is specifically designed to reduce 
visual crowding and cognitive load.

Keep:
  Cinzel Decorative: page titles ONLY
    (max 4-6 words, never paragraphs)
  JetBrains Mono: numbers and countdowns
  Quicksand: buttons only

Remove ALL italic usage from:
  - Instructions
  - Task descriptions  
  - Navigation labels
  - Error messages
  - Toast notifications
Keep italic ONLY for:
  - The Sage's quotes (designated quote blocks)
  - Daily motivational quotes in the timer

Global CSS changes:
  body { 
    font-family: 'Lexend', sans-serif;
    line-height: 1.65;
    letter-spacing: 0.01em;
  }
  p, li, .task-description, .label {
    max-width: 65ch; /* max line length */
    line-height: 1.7;
  }
  h1, h2, h3 {
    letter-spacing: -0.02em;
    line-height: 1.2;
  }

Font sizes (replace existing scale):
  xs:  11px (metadata only)
  sm:  13px (secondary text)
  base: 15px (primary body — up from 13px)
  md:  17px (emphasized body)
  lg:  20px (subheadings)
  xl:  26px (headings)
  2xl: 34px (page titles)
  3xl: 48px+ (hero moments only)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
2. COLOR SYSTEM REFINEMENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Update Tailwind config colors:

realm: {
  bg: '#0f0d0b',        // slightly warmer
  surface: '#1c1915',   // warmer surface
  surface2: '#161310',
  border: 'rgba(255,245,235,0.07)',
  text: '#f2ebe2',      // slightly warmer white
  muted: 'rgba(242,235,226,0.45)',
  hint: 'rgba(242,235,226,0.2)',
  gold: '#e8975a',      // less saturated
  'gold-dim': 'rgba(232,151,90,0.12)',
  teal: '#4dd4bf',      // slightly muted
  purple: '#9370f0',    // slightly deeper
  crimson: '#e05959',   // less neon
  cream: '#f0e0cc',
}

ONE ACCENT COLOR RULE:
Each page/screen should use ONE primary
accent color for interactive elements.
All other accents should be at 40% opacity
or replaced with border/outline versions.

War Room: gold is the primary accent
The Scroll (tasks): purple is primary
Focus Timer: changes with phase (correct)
Mastery Paths: teal is primary
Chronicle: gold is primary

Never show gold + teal + purple all at 
full opacity on the same screen.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
3. VARIABLE REWARD SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create src/lib/variableReward.ts:

type RewardTier = 'base' | 'bonus' | 
                  'rare' | 'legendary'

const rollReward = (baseLP: number): {
  tier: RewardTier
  multiplier: number
  message: string
  effect: 'normal' | 'enhanced' | 'spectacular'
} => {
  const roll = Math.random()
  
  // 60% chance: base reward
  if (roll < 0.60) return {
    tier: 'base',
    multiplier: 1,
    message: `+${baseLP} LP`,
    effect: 'normal'
  }
  
  // 25% chance: bonus (1.5x)
  if (roll < 0.85) return {
    tier: 'bonus', 
    multiplier: 1.5,
    message: `+${Math.round(baseLP*1.5)} LP · Bonus!`,
    effect: 'enhanced'
  }
  
  // 12% chance: rare (2x + item drop)
  if (roll < 0.97) return {
    tier: 'rare',
    multiplier: 2,
    message: `+${baseLP*2} LP · Rare drop!`,
    effect: 'spectacular'
  }
  
  // 3% chance: legendary (3x + visual event)
  return {
    tier: 'legendary',
    multiplier: 3,
    message: `+${baseLP*3} LP · LEGENDARY!`,
    effect: 'spectacular'
  }
}

Call rollReward(task.xp_value) on EVERY:
- Task completion
- Focus session completion  
- Boss battle defeat
- Consistency oath daily check-in

For 'normal' effect: existing confetti
For 'enhanced' effect: larger confetti 
  + gold number floats + brief screen glow
For 'spectacular' effect: full-screen 
  gold flash (0.3s) + confetti storm 
  (150 pieces) + Familiar special animation
  + "LEGENDARY VICTORY" in Cinzel Decorative

Store the tier in the completion event 
for Chronicle stats:
"You've had 3 legendary drops this week"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
4. MOTION AS INVITATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Add these subtle ambient animations
using Framer Motion throughout:

IDLE TASK PULSE (tasks untouched 2+ hours):
  Check task's last_worked_at timestamp
  If > 2 hours ago AND task is incomplete:
  
  <motion.div
    animate={{ 
      scale: [1, 1.004, 1],
      boxShadow: [
        '0 0 0 0 transparent',
        '0 0 0 3px rgba(232,151,90,0.08)',
        '0 0 0 0 transparent'
      ]
    }}
    transition={{ 
      duration: 4, 
      repeat: Infinity,
      ease: "easeInOut"
    }}
  />
  
  Very subtle. The user shouldn't notice
  it consciously — just feel drawn to it.

FOCUS TIMER START BUTTON BREATHING:
  When on War Room and no session active:
  The "Start Mission" or main CTA button
  has a breathing glow:
  
  animate={{
    boxShadow: [
      '0 0 12px rgba(232,151,90,0.2)',
      '0 0 24px rgba(232,151,90,0.4)',
      '0 0 12px rgba(232,151,90,0.2)'
    ]
  }}
  transition={{ duration: 3, repeat: Infinity }}

FAMILIAR ANTICIPATION DOT:
  When the Familiar has a time-sensitive 
  message (deadline approaching, streak at 
  risk, pattern detected):
  
  Show a small warm-colored dot (6px, 
  amber, rounded) on the Familiar widget
  BEFORE the message is visible.
  
  Dot pulses slowly (opacity 0.6 → 1 → 0.6)
  
  User taps Familiar → dot disappears → 
  message revealed.
  
  This creates the "I wonder what it says"
  curiosity pull — same mechanism as 
  notification dots, but warm not alarming.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
5. WAR ROOM SINGLE NEXT ACTION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

At the very top of the War Room content
(above everything else, including the 
Day Vessel and morning briefing):

Add a "The One Thing" strip:

Logic for what to show:
  1. If session is active → 
     "Currently in battle: {task}" 
     + link back to timer
  
  2. If main quest set and not done →
     "{task name} · {HP remaining}" 
     + "Continue →" button
  
  3. If no main quest but tasks due today →
     "Due today: {task name}" 
     + "Start this →" button
  
  4. If nothing urgent → 
     AI picks the best next task based on 
     energy time of day and patterns
     "{task name} · Recommended" 
     + "Start →" button

Design: 
  Full-width, subtle gold border,
  very minimal — just text + one button
  No card, no elevation, no heavy styling
  The simplicity IS the design
  
  User should be able to open the app and 
  tap this strip within 2 seconds without 
  reading anything else.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
6. FAMILIAR PROACTIVE MESSAGES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Create src/lib/familiarIntelligence.ts

The Familiar should proactively message 
the user based on patterns. Check these 
conditions on every War Room load 
(use cached data, no extra DB calls):

const getFamiliarMessage = (context: {
  currentHour: number
  lastSessionEndedHoursAgo: number
  streakDays: number
  tasksDueToday: number
  userTypicalFocusHour: number // from stats
  lastFamiliarMessageShownAt: Date
}): string | null => {

  // Don't show if shown in last 2 hours
  const hoursSinceLastMessage = 
    hoursDiff(context.lastFamiliarMessageShownAt, 
              new Date())
  if (hoursSinceLastMessage < 2) return null

  // Pre-peak window message
  const minutesToPeak = 
    (context.userTypicalFocusHour * 60) - 
    (context.currentHour * 60)
  if (minutesToPeak > 0 && minutesToPeak <= 30) {
    return `Your peak window opens in 
    ${minutesToPeak} minutes. 
    The battlefield will be ready.`
  }

  // Post long gap
  if (context.lastSessionEndedHoursAgo > 6) {
    return `It has been ${Math.round(
      context.lastSessionEndedHoursAgo
    )} hours. The realm waits, knight.`
  }

  // Streak at risk (past 9pm, no session today)
  if (context.currentHour >= 21 && 
      context.lastSessionEndedHoursAgo > 20) {
    return `The Oath Fire needs one more 
    session to survive tonight.`
  }

  // Deadline today with no progress
  if (context.tasksDueToday > 0 && 
      context.lastSessionEndedHoursAgo > 4) {
    return `${context.tasksDueToday} quest 
    must be answered today. I am with you.`
  }

  return null
}

Show the message via the anticipation dot
mechanic described in Section 4.
Store last_familiar_message_shown_at in 
user_stats after showing.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DO NOT CHANGE:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

- The Focus Timer vessel design and phases
- The boss battle / task system logic
- The pet evolution thresholds
- The knight theme naming
- The Supabase schema (except additions)
- Any existing functionality

This is a DESIGN SYSTEM pass, not a 
feature rebuild. Only typography, 
color refinement, motion additions, 
and the variable reward system are new.
Everything functional stays identical.