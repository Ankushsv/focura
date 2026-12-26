import { uid, type Subtask } from "./types";
import { getClientAiHeaders } from "@/lib/ai/provider";

export type Granularity = "nano" | "flow" | "deep";

interface CategoryTemplate {
  keywords: string[];
  nano: Array<(t: string) => string>;
  flow: Array<(t: string) => string>;
  deep: Array<(t: string) => string>;
  rescue: Array<(t: string) => string>;
}

const CATEGORIES: CategoryTemplate[] = [
  {
    keywords: ["code", "bug", "feature", "fix", "api", "refactor", "deploy", "test", "build", "component", "script", "app", "frontend", "backend", "git", "pr"],
    nano: [
      (t) => `Open IDE and navigate to the target file for "${t}"`,
      () => "Write a 1-line comment stating the expected behavior",
      () => "Type out the function signature or first variable",
    ],
    flow: [
      (t) => `Open repository & create clean workspace branch for "${t}"`,
      () => "Write pseudocode comments for the core logical steps",
      () => "Implement the primary happy-path code (no premature optimization)",
      () => "Run or test with 1 sample input and log the output",
      () => "Clean up debug logs, format code, and stage commit",
    ],
    deep: [
      (t) => `Review requirements and scope out edge cases for "${t}"`,
      () => "Create branch & locate key files or dependencies",
      () => "Draft initial types / schema / function definitions",
      () => "Implement core logic chunk 1",
      () => "Implement core logic chunk 2",
      () => "Write a quick unit test or run manual verification",
      () => "Refactor for readability and error boundary handling",
      () => "Commit with clear message & celebrate completion",
    ],
    rescue: [
      (t) => `Just open your code editor and look at the file for "${t}". Do not write code for 2 minutes.`,
      () => "Add a single TODO comment describing the very next line you need.",
      () => "Run your dev server or build command to see current state.",
    ],
  },
  {
    keywords: ["write", "draft", "essay", "report", "paper", "doc", "article", "blog", "summary", "notes", "thesis", "outline"],
    nano: [
      (t) => `Open a blank document and write title: "${t}"`,
      () => "Type 3 messy bullet points of whatever comes to mind",
      () => "Write 1 opening sentence. Quality is illegal for 2 minutes.",
    ],
    flow: [
      (t) => `Open editor & gather reference material for "${t}"`,
      () => "Jot down 3 main section headings (outline scaffold)",
      () => "Brain dump messy draft for Section 1 without backspacing",
      () => "Fill in core supporting points for the remaining sections",
      () => "Read through once for flow, fix typos, and mark complete",
    ],
    deep: [
      (t) => `Define single core objective for "${t}"`,
      () => "Gather research tabs, quotes, and key data points",
      () => "Construct structured outline with Roman numerals / H2 headings",
      () => "Draft introduction and hook",
      () => "Draft core argument / body section 1",
      () => "Draft core argument / body section 2",
      () => "Draft conclusion / actionable takeaway",
      () => "Polishing pass: formatting, rhythm, and final export",
    ],
    rescue: [
      (t) => `Open the doc for "${t}" and write one deliberately bad sentence. Lower standards to zero.`,
      () => "Put your hands on the keyboard and write 3 words. Anything counts.",
    ],
  },
  {
    keywords: ["clean", "organize", "declutter", "tidy", "trash", "wash", "room", "desk", "closet", "dishes", "laundry", "fold", "bed"],
    nano: [
      () => "Pick up and throw away 3 obvious pieces of trash",
      () => "Clear exactly one 30cm area on your desk or bed",
      () => "Put 2 items back in their actual home",
    ],
    flow: [
      () => "Grab a trash bag and scan the room for disposable clutter",
      () => "Gather all dirty dishes or cups and move them to sink",
      () => "Collect stray clothes into laundry hamper or one neat pile",
      () => "Wipe down the main flat surface (desk or counter)",
      () => "Step back, take a deep breath, and admire the clear surface",
    ],
    deep: [
      () => "Set 15-minute energetic playlist or brown noise",
      () => "Trash sweep: eliminate all wrappers, bottles, and scrap",
      () => "Dishes & cups: wash or load into dishwasher",
      () => "Laundry triage: separate clean vs dirty clothes",
      () => "Surface clear: remove everything from desk/table",
      () => "Wipe down dust and disinfect primary workspaces",
      () => "Return essential items into designated containers",
      () => "Final sensory check: light candle or open window",
    ],
    rescue: [
      () => "Throw away literally ONE piece of trash. Then stop and celebrate.",
      () => "Pick up one cup and put it by the sink. Micro-momentum unlocked.",
    ],
  },
  {
    keywords: ["study", "read", "learn", "chapter", "exam", "quiz", "course", "lecture", "homework", "prep", "practice", "flashcard"],
    nano: [
      (t) => `Open the book/tab for "${t}" to page 1`,
      () => "Read the headings and bold text only (skim mode)",
      () => "Write down 1 question you want answered",
    ],
    flow: [
      (t) => `Open syllabus / notes for "${t}" and review today's goal`,
      () => "Skim headings, diagrams, and summary paragraphs",
      () => "Read primary section with a highlighter or scratchpad",
      () => "Write 3 bullet points summarizing the core insight in your own words",
      () => "Quick recall check: explain the concept out loud to an imaginary 10-year-old",
    ],
    deep: [
      (t) => `Map out specific chapters/topics covered in "${t}"`,
      () => "Prime your brain: scan table of contents & key terms",
      () => "Deep read Section 1 (take minimal active notes)",
      () => "Create 3 active recall questions / flashcards",
      () => "Deep read Section 2 (draw a mental diagram or mindmap)",
      () => "Work through 2 sample problems or review questions",
      () => "Identify the 1 concept that feels fuzzy and look up a YouTube explanation",
      () => "File notes neatly and log your study streak",
    ],
    rescue: [
      (t) => `Just read one paragraph of "${t}". If your brain rejects it, you are allowed to stop.`,
      () => "Open your notes and read the last line you wrote.",
    ],
  },
  {
    keywords: ["email", "reply", "message", "call", "send", "reach out", "text", "slack", "pitch", "invoice", "client"],
    nano: [
      (t) => `Open email client and find thread for "${t}"`,
      () => "Click Reply and type greeting: 'Hi [Name],'",
      () => "Type 1 raw sentence answering the core question",
    ],
    flow: [
      (t) => `Open thread/draft for "${t}" and note the desired outcome`,
      () => "Draft a 2-sentence direct answer without overthinking tone",
      () => "Add a clear next step or call to action (date/time/question)",
      () => "Quick sanity check: remove unnecessary apologies and hedge words",
      () => "Hit Send immediately — do not reread 10 times",
    ],
    deep: [
      (t) => `Review context and previous correspondences for "${t}"`,
      () => "Identify key constraints, attachments, or links needed",
      () => "Draft raw bullet-point responses to each question",
      () => "Turn bullets into warm, professional prose",
      () => "Attach referenced files / verification links",
      () => "Draft clear subject line / closing call to action",
      () => "Single proofread check and send",
    ],
    rescue: [
      (t) => `Click 'Reply' on "${t}". That is 100% of the mission for now.`,
      () => "Draft a 1-sentence placeholder: 'Taking a look and will reply today!'",
    ],
  },
  {
    keywords: ["tax", "budget", "bill", "pay", "form", "apply", "renew", "schedule", "register", "insurance", "bank", "account"],
    nano: [
      (t) => `Locate the login link or document for "${t}"`,
      () => "Log in to portal or open the form PDF",
      () => "Fill out Field 1 (Name / Date) — momentum started",
    ],
    flow: [
      (t) => `Gather documents, passwords, or receipts for "${t}"`,
      () => "Log in to portal or open required submission form",
      () => "Fill out basic personal and contact details",
      () => "Complete the core financial / informational questions",
      () => "Double-check submission confirmation and save receipt",
    ],
    deep: [
      (t) => `List all required documents and account credentials for "${t}"`,
      () => "Download required forms or navigate to official portal",
      () => "Scan or locate supporting ID / verification receipts",
      () => "Fill Section 1: Personal identification details",
      () => "Fill Section 2: Core numerical / financial entries",
      () => "Review all entries against source receipts",
      () => "Submit form and download confirmation PDF",
      () => "File receipt into Tax/Records folder and log off",
    ],
    rescue: [
      (t) => `Find the website or document for "${t}". Do not fill it out yet, just have it visible.`,
      () => "Write down what password or document is blocking you from starting.",
    ],
  },
];

const DEFAULT_CATEGORY: CategoryTemplate = {
  keywords: [],
  nano: [
    (t) => `Open workspace, browser tabs, or tools needed for "${t}"`,
    () => "Write 1 clear sentence defining what 'Done' looks like",
    () => "Do the easiest visible 2-minute starter action",
  ],
  flow: [
    (t) => `Clear distractions and set up workspace for "${t}"`,
    () => "Define the single most important output of this session",
    () => "Execute the first progressive phase without interruptions",
    () => "Push through the middle stretch (momentum zone)",
    () => "Review work, tidy up loose ends, and claim victory",
  ],
  deep: [
    (t) => `Define success criteria and gather materials for "${t}"`,
    () => "Break into physical work area / open required tabs",
    () => "Phase 1: Setup and initial draft structure",
    () => "Phase 2: Core execution — heavy lifting",
    () => "Phase 3: Deep refinement and error checking",
    () => "Phase 4: Final formatting and validation",
    () => "Wrap up: Save, archive, and record victory in Chronicle",
  ],
  rescue: [
    (t) => `Set a 2-minute timer and just touch "${t}". Zero performance pressure.`,
    () => "Write down the single reason your brain is hesitating right now.",
  ],
};

function detectCategory(title: string): CategoryTemplate {
  const lower = title.toLowerCase();
  for (const cat of CATEGORIES) {
    if (cat.keywords.some((kw) => lower.includes(kw))) {
      return cat;
    }
  }
  return DEFAULT_CATEGORY;
}

export async function generateBreakdown(
  title: string,
  granularity: Granularity = "flow"
): Promise<Subtask[]> {
  try {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getClientAiHeaders() },
      body: JSON.stringify({ type: "breakdown", title, granularity }),
    });

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.subtasks) && data.subtasks.length > 0) {
        return data.subtasks.map((st: any) => ({
          id: uid(),
          text: st.text,
          xp: st.xp || 15,
          done: false,
        }));
      }
    }
  } catch {
    // API failed or offline - fall through to smart cognitive heuristics
  }

  // Smart Local Cognitive Heuristic Engine
  const category = detectCategory(title);
  const generators =
    granularity === "nano"
      ? category.nano
      : granularity === "deep"
      ? category.deep
      : category.flow;

  const baseXP = granularity === "nano" ? 10 : granularity === "deep" ? 25 : 15;

  return generators.map((fn, idx) => ({
    id: uid(),
    text: fn(title),
    xp: baseXP + (idx * 2), // Progressive dopamine curve
    done: false,
  }));
}

export async function generateMicroStep(title: string): Promise<string> {
  try {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getClientAiHeaders() },
      body: JSON.stringify({ type: "rescue", title }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.step) return data.step;
    }
  } catch {
    // Fall through
  }

  const category = detectCategory(title);
  const options = category.rescue.length > 0 ? category.rescue : DEFAULT_CATEGORY.rescue;
  return options[Math.floor(Math.random() * options.length)](title);
}
