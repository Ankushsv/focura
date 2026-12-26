import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  enqueueOutbox,
  getOutbox,
  removeOutboxEntry,
  clearOutbox,
  flushOutbox,
  sessionSyncKey,
  OUTBOX_MAX_ENTRIES,
} from "../supabase/outbox";
import { installMockWindowLocalStorage } from "./mockStorage";

describe("sessionSyncKey", () => {
  it("normalizes +00:00 and Z ISO timestamps within the same 10s bucket", () => {
    const a = new Date("2026-12-26T10:00:02.000Z").getTime();
    const b = new Date("2026-12-26T10:00:08.500+00:00").getTime();
    expect(sessionSyncKey("task-1", a, 25)).toBe(sessionSyncKey("task-1", b, 25));
  });

  it("separates sessions across different tasks or durations", () => {
    const ts = new Date("2026-12-26T10:00:05.000Z").getTime();
    expect(sessionSyncKey("task-1", ts, 25)).not.toBe(sessionSyncKey("task-2", ts, 25));
    expect(sessionSyncKey("task-1", ts, 25)).not.toBe(sessionSyncKey("task-1", ts, 50));
    expect(sessionSyncKey(null, ts, 25)).toBe(sessionSyncKey(undefined, ts, 25));
  });
});

describe("offline sync outbox", () => {
  let mock: ReturnType<typeof installMockWindowLocalStorage>;

  beforeEach(() => {
    mock = installMockWindowLocalStorage();
  });

  afterEach(() => {
    mock.cleanup();
  });

  it("queues entries and coalesces repeated updates by dedupeKey", () => {
    const first = enqueueOutbox({
      dedupeKey: "task:u1:t1",
      op: "upsert_task",
      userId: "u1",
      payload: { title: "Draft v1" },
    });
    const second = enqueueOutbox({
      dedupeKey: "task:u1:t1",
      op: "upsert_task",
      userId: "u1",
      payload: { title: "Draft v2" },
    });

    const outbox = getOutbox();
    expect(outbox).toHaveLength(1);
    expect(second.id).toBe(first.id);
    expect(outbox[0].payload.title).toBe("Draft v2");
  });

  it("removes and clears entries cleanly", () => {
    const entry = enqueueOutbox({
      dedupeKey: "session:u1:s1",
      op: "upsert_session",
      userId: "u1",
      payload: { actualMinutes: 25 },
    });
    expect(getOutbox()).toHaveLength(1);

    removeOutboxEntry(entry.id);
    expect(getOutbox()).toHaveLength(0);

    enqueueOutbox({
      dedupeKey: "session:u1:s2",
      op: "upsert_session",
      userId: "u1",
      payload: { actualMinutes: 50 },
    });
    clearOutbox();
    expect(getOutbox()).toHaveLength(0);
  });

  it("enforces OUTBOX_MAX_ENTRIES cap", () => {
    for (let i = 0; i < OUTBOX_MAX_ENTRIES + 10; i++) {
      enqueueOutbox({
        dedupeKey: `task:u1:${i}`,
        op: "upsert_task",
        userId: "u1",
        payload: { i },
      });
    }
    expect(getOutbox()).toHaveLength(OUTBOX_MAX_ENTRIES);
  });

  it("flushes succeeded entries and retains failed entries with incremented attempts and error", async () => {
    enqueueOutbox({
      dedupeKey: "task:u1:ok",
      op: "upsert_task",
      userId: "u1",
      payload: { shouldFail: false },
    });
    enqueueOutbox({
      dedupeKey: "task:u1:fail",
      op: "upsert_task",
      userId: "u1",
      payload: { shouldFail: true },
    });
    enqueueOutbox({
      dedupeKey: "task:other:skip",
      op: "upsert_task",
      userId: "u2",
      payload: { shouldFail: false },
    });

    const result = await flushOutbox(async (entry) => {
      if (entry.payload.shouldFail) {
        throw new Error("Network offline");
      }
    }, "u1");

    expect(result).toEqual({ flushed: 1, failed: 1, remaining: 2 });

    const remaining = getOutbox();
    const failed = remaining.find((e) => e.dedupeKey === "task:u1:fail");
    const otherUser = remaining.find((e) => e.dedupeKey === "task:other:skip");

    expect(failed).toBeDefined();
    expect(failed?.attempts).toBe(1);
    expect(failed?.lastError).toBe("Network offline");
    expect(otherUser).toBeDefined();
    expect(otherUser?.attempts).toBe(0);
  });
});
