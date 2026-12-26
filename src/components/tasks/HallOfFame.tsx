"use client";

import type { Task } from "@/lib/tasks/types";
import { IconCheck, IconBook } from "@tabler/icons-react";

export default function HallOfLegends({ tasks }: { tasks: Task[] }) {
  const completed = tasks
    .filter((t) => t.done)
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
    .slice(0, 8);

  return (
    <div className="rounded-2xl border border-[#2F372B] bg-[#1F241C] p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-[#2F372B] pb-3">
        <h3 className="text-xs font-display font-bold uppercase tracking-widest text-[#98A869] flex items-center gap-1.5">
          <IconCheck size={14} />
          <span>Recently Completed</span>
        </h3>
        <span className="text-[10px] font-mono tabular-nums text-[#848F7F]">{completed.length} tasks</span>
      </div>

      {completed.length === 0 ? (
        <p className="text-xs text-[#848F7F] leading-relaxed font-sans">
          Your finished tasks will appear here. Complete a task to start your completion log.
        </p>
      ) : (
        <ul className="space-y-2.5">
          {completed.map((t) => (
            <li
              key={t.id}
              className="relative border-l-2 border-[#98A869] bg-[#161A14] border border-[#2F372B] rounded-r-xl p-3 shadow-sm space-y-1"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-[10px] font-mono text-[#98A869] font-bold uppercase">
                  {t.isBoss ? "Milestone" : "Finished"}
                </span>
                <span className="font-mono tabular-nums text-[10px] text-[#A794C8] font-bold">
                  +{t.xp} XP
                </span>
              </div>
              <p className="font-display font-bold text-xs text-[#ECEFE8] truncate">
                {t.title}
              </p>
              {t.memoryNote && (
                <p className="text-[11px] text-[#848F7F] border-t border-[#2F372B] pt-1.5 flex items-start gap-1 font-sans">
                  <IconBook size={12} className="shrink-0 text-[#A794C8] mt-0.5" />
                  <span className="truncate">&ldquo;{t.memoryNote}&rdquo;</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
