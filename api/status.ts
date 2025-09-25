// pages/api/status.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { setCors } from "../../lib/cors";
import { getJobStatus } from "../../lib/replicate";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (setCors(req, res)) return;

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const id = (req.query.jobId as string) || "";
  if (!id) {
    return res.status(400).json({ error: "Missing jobId" });
  }

  const st = await getJobStatus(id);
  return res.status(200).json(st);
}
