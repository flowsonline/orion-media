// lib/replicate.ts (stub seam you can swap later)
import { randomUUID } from "crypto";

export type RenderStatus =
  | { status: "starting"; url?: string | null; error?: string }
  | { status: "processing"; url?: string | null; error?: string }
  | { status: "succeeded"; url: string; error?: string }
  | { status: "failed"; url?: string | null; error: string };

type StartArgs = {
  prompt?: string;
  aspect?: "9:16" | "1:1" | "16:9";
  tone?: string;
};

// extremely simple in-memory job table (fine for MVP on a single lambda)
const jobs = new Map<string, number>(); // id -> created timestamp (ms)

export async function startReplicateJob(_args: StartArgs): Promise<{ id: string }> {
  const id = randomUUID();
  jobs.set(id, Date.now());
  return { id };
}

export async function getJobStatus(id: string): Promise<RenderStatus> {
  const created = jobs.get(id);
  if (!created) {
    return { status: "failed", error: "Unknown job id" };
  }
  const elapsed = (Date.now() - created) / 1000;

  if (elapsed < 1.0) return { status: "starting" };
  if (elapsed < 3.0) return { status: "processing" };

  // Simulate success with a small CC0 video clip
  const url = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";
  return { status: "succeeded", url };
}
