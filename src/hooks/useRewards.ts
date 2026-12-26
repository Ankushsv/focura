"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { type Reward, DEFAULT_REWARDS } from "@/lib/rewards/types";

const CUSTOM_REWARDS_KEY = "focura.custom_rewards";

function getStoredCustomRewards(): Reward[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_REWARDS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setStoredCustomRewards(list: Reward[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(CUSTOM_REWARDS_KEY, JSON.stringify(list));
}

export function useRewards() {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load rewards from Supabase + local custom rewards
  useEffect(() => {
    let active = true;

    async function loadRewards() {
      const custom = getStoredCustomRewards();
      const allCatalog = [...DEFAULT_REWARDS, ...custom];

      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (user) {
          const { data: dbRewards, error } = await supabase
            .from("user_rewards")
            .select("*")
            .eq("user_id", user.id);

          if (!error && dbRewards) {
            const unlockedMap = new Map(dbRewards.map((r) => [r.reward_id, r]));
            if (active) {
              const mapped = allCatalog.map((r) => {
                const dbReward = unlockedMap.get(r.id);
                return {
                  ...r,
                  unlocked: Boolean(dbReward),
                  equipped: dbReward?.equipped || false,
                };
              });
              setRewards(mapped);
              setLoaded(true);
              return;
            }
          }
        }
      } catch (err) {
        console.warn("Failed to load rewards from Supabase:", err);
      }

      if (active) {
        // Fallback or offline state
        setRewards(allCatalog);
        setLoaded(true);
      }
    }

    loadRewards();

    return () => {
      active = false;
    };
  }, []);

  const saveRewardToDb = useCallback(async (rewardId: string, unlocked: boolean, equipped: boolean) => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (unlocked) {
        await supabase.from("user_rewards").upsert({
          user_id: user.id,
          reward_id: rewardId,
          equipped: equipped,
          unlocked_at: new Date().toISOString(),
        });
      } else {
        await supabase.from("user_rewards").delete().eq("user_id", user.id).eq("reward_id", rewardId);
      }
    } catch (err) {
      console.warn("Failed to save reward state to Supabase:", err);
    }
  }, []);

  /** Purchase a reward with XP. */
  const purchaseReward = useCallback(
    (rewardId: string, currentXp: number): boolean => {
      const reward = rewards.find((r) => r.id === rewardId);
      if (!reward || reward.unlocked || currentXp < reward.cost) return false;

      setRewards((prev) =>
        prev.map((r) => (r.id === rewardId ? { ...r, unlocked: true } : r))
      );
      void saveRewardToDb(rewardId, true, false);
      return true;
    },
    [rewards, saveRewardToDb]
  );

  /** Unlock a rest pass with Rest Minutes. */
  const purchaseWithRestTokens = useCallback(
    (rewardId: string, availableRestMins: number): boolean => {
      const reward = rewards.find((r) => r.id === rewardId);
      const reqMins = reward?.restCost || reward?.durationMinutes || 0;
      if (!reward || reward.unlocked || availableRestMins < reqMins) return false;

      setRewards((prev) =>
        prev.map((r) => (r.id === rewardId ? { ...r, unlocked: true } : r))
      );
      void saveRewardToDb(rewardId, true, false);
      return true;
    },
    [rewards, saveRewardToDb]
  );

  /** Add a custom user reward */
  const addCustomReward = useCallback((newReward: Omit<Reward, "id" | "unlocked" | "equipped">) => {
    const id = `custom-${Date.now()}`;
    const reward: Reward = {
      ...newReward,
      id,
      unlocked: false,
      equipped: false,
      isCustom: true,
    };

    setRewards((prev) => {
      const updated = [...prev, reward];
      const customOnly = updated.filter((r) => r.isCustom);
      setStoredCustomRewards(customOnly);
      return updated;
    });
  }, []);

  /** Delete a custom user reward */
  const deleteCustomReward = useCallback((rewardId: string) => {
    setRewards((prev) => {
      const updated = prev.filter((r) => r.id !== rewardId);
      const customOnly = updated.filter((r) => r.isCustom);
      setStoredCustomRewards(customOnly);
      return updated;
    });
  }, []);

  const equipReward = useCallback(
    (rewardId: string) => {
      setRewards((prev) => {
        const target = prev.find((r) => r.id === rewardId);
        if (!target || !target.unlocked) return prev;

        const nextRewards = prev.map((r) => {
          if (r.category !== target.category) return r;
          const isEquipped = r.id === rewardId ? !r.equipped : false;

          if (r.id === rewardId || r.equipped) {
            void saveRewardToDb(r.id, true, isEquipped);
          }

          return { ...r, equipped: isEquipped };
        });

        setTimeout(() => {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("focura:rewards-updated"));
          }
        }, 100);

        return nextRewards;
      });
    },
    [saveRewardToDb]
  );

  const unlockedRewards = rewards.filter((r) => r.unlocked);
  const shopRewards = rewards.filter((r) => !r.unlocked);

  return {
    rewards,
    unlockedRewards,
    shopRewards,
    loaded,
    purchaseReward,
    purchaseWithRestTokens,
    addCustomReward,
    deleteCustomReward,
    equipReward,
  };
}
