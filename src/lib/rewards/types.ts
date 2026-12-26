export type RewardCategory = "pass" | "real_life" | "title" | "theme" | "cosmetic" | "pet";

export interface Reward {
  id: string;
  name: string;
  description: string;
  category: RewardCategory;
  icon: string;
  cost: number; // XP cost
  restCost?: number; // Guilt-free Rest Token minutes cost (for passes)
  durationMinutes?: number; // Duration of guilt-free pass
  unlocked: boolean;
  equipped: boolean;
  isCustom?: boolean;
}

export const CATEGORY_LABELS: Record<RewardCategory, string> = {
  pass: "Rest Pass",
  real_life: "Real Life",
  title: "Title",
  theme: "Theme",
  cosmetic: "Cosmetic",
  pet: "Pet Skin",
};

export const DEFAULT_REWARDS: Reward[] = [
  // ─── ADHD Guilt-Free Rest Passes ───
  {
    id: "pass-1",
    name: "30m Gaming Pass",
    description: "Play your favorite game without anxiety or guilt. You earned this uninterrupted leisure block.",
    category: "pass",
    icon: "🎮",
    cost: 200,
    restCost: 30,
    durationMinutes: 30,
    unlocked: false,
    equipped: false,
  },
  {
    id: "pass-2",
    name: "Guilt-Free Episode",
    description: "Watch 1 episode of anime or Netflix with a 100% clear conscience.",
    category: "pass",
    icon: "🍿",
    cost: 160,
    restCost: 25,
    durationMinutes: 25,
    unlocked: false,
    equipped: false,
  },
  {
    id: "pass-3",
    name: "15m Social Scroll",
    description: "Free uninterrupted scrolling. Mona suspends alerts for 15 minutes.",
    category: "pass",
    icon: "📱",
    cost: 100,
    restCost: 15,
    durationMinutes: 15,
    unlocked: false,
    equipped: false,
  },
  {
    id: "pass-4",
    name: "Power Nap Pass",
    description: "A 20-minute restorative power nap with zero guilt.",
    category: "pass",
    icon: "😴",
    cost: 120,
    restCost: 20,
    durationMinutes: 20,
    unlocked: false,
    equipped: false,
  },

  // ─── Real-Life Tangible Discipline Unlocks ───
  {
    id: "real-1",
    name: "Specialty Coffee / Boba",
    description: "Treat yourself to your favorite cafe beverage or boba drink.",
    category: "real_life",
    icon: "🧋",
    cost: 350,
    unlocked: false,
    equipped: false,
  },
  {
    id: "real-2",
    name: "Takeout / Cheat Meal",
    description: "Order your favorite takeout dinner — sushi, pizza, or burger — earned through focus.",
    category: "real_life",
    icon: "🍕",
    cost: 750,
    unlocked: false,
    equipped: false,
  },
  {
    id: "real-3",
    name: "New Book / Game",
    description: "Buy the novel, manga, or indie game on your wishlist as a milestone victory.",
    category: "real_life",
    icon: "📚",
    cost: 1500,
    unlocked: false,
    equipped: false,
  },
  {
    id: "real-4",
    name: "Tech Gear / Upgrade",
    description: "A major milestone reward for serious consistency (headphones, desk upgrade, gadget).",
    category: "real_life",
    icon: "🎧",
    cost: 3500,
    unlocked: false,
    equipped: false,
  },

  // ─── Digital Badges & Cosmetics ───
  {
    id: "r1",
    name: "Night Owl",
    description: "A mysterious purple aura for Mona",
    category: "pet",
    icon: "🦉",
    cost: 100,
    unlocked: false,
    equipped: false,
  },
  {
    id: "r2",
    name: "Quest Master",
    description: "Show off your quest-crushing title",
    category: "title",
    icon: "🏆",
    cost: 150,
    unlocked: false,
    equipped: false,
  },
  {
    id: "r3",
    name: "Emerald Theme",
    description: "Swap the purple accent for emerald green",
    category: "theme",
    icon: "💚",
    cost: 200,
    unlocked: false,
    equipped: false,
  },
  {
    id: "r4",
    name: "Rainbow Trail",
    description: "XP orbs leave a rainbow trail",
    category: "cosmetic",
    icon: "🌈",
    cost: 120,
    unlocked: false,
    equipped: false,
  },
  {
    id: "r5",
    name: "The Relentless",
    description: "A title for those who never quit",
    category: "title",
    icon: "⚡",
    cost: 250,
    unlocked: false,
    equipped: false,
  },
  {
    id: "r6",
    name: "Golden Pet",
    description: "Your desk companion shines in gold",
    category: "pet",
    icon: "✨",
    cost: 300,
    unlocked: false,
    equipped: false,
  },
  {
    id: "r7",
    name: "Sunset Theme",
    description: "Warm orange and rose tones for the app",
    category: "theme",
    icon: "🌅",
    cost: 200,
    unlocked: false,
    equipped: false,
  },
  {
    id: "r8",
    name: "Focus Halo",
    description: "A glowing ring around your avatar in the sidebar",
    category: "cosmetic",
    icon: "👑",
    cost: 180,
    unlocked: false,
    equipped: false,
  },
];
