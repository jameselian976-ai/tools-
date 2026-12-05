import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";
import { z } from "zod";

export const runtime = "nodejs";

const querySchema = z.object({
  modelId: z.enum([
    "bytedance/seedance-2.5/us/text-to-video",
    "bytedance/seedance-2.5/us/image-to-video"
  ])
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ requestId: string }> }
) {
  if (!process.env.FAL_KEY) {
    return NextResponse.json({ error: "FAL_KEY is not configured." }, { status: 503 });
  }

  const parsed = querySchema.safeParse({ modelId: request.nextUrl.searchParams.get("modelId") });
  if (!parsed.success) return NextResponse.json({ error: "Invalid model ID." }, { status: 400 });

  const { requestId } = await context.params;
  fal.config({ credentials: process.env.FAL_KEY });

  try {
    const status = await fal.queue.status(parsed.data.modelId, { requestId, logs: false });
    if (status.status !== "COMPLETED") {
      return NextResponse.json({ status: status.status });
    }

    const result = await fal.queue.result(parsed.data.modelId, { requestId });
    const data = result.data as { video?: { url?: string } };
    return NextResponse.json({ status: "COMPLETED", videoUrl: data.video?.url ?? null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to retrieve generation status.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}