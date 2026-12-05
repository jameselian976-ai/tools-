import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";
import { z } from "zod";

export const runtime = "nodejs";

const durations = ["auto", ...Array.from({ length: 27 }, (_, index) => String(index + 4))] as [string, ...string[]];
const schema = z.object({
  mode: z.enum(["text", "image"]),
  prompt: z.string().trim().min(3).max(2500),
  imageUrl: z.string().url().optional(),
  aspectRatio: z.enum(["16:9", "9:16", "1:1"]).default("16:9"),
  duration: z.enum(durations).default("5")
});

export async function POST(request: NextRequest) {
  if (!process.env.FAL_KEY) {
    return NextResponse.json(
      { error: "FAL_KEY is not configured. Add your fal.ai key to the server environment to enable generation." },
      { status: 503 }
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please enter a prompt and check your generation settings." }, { status: 400 });
  }

  const { mode, prompt, imageUrl, aspectRatio, duration } = parsed.data;
  if (mode === "image" && !imageUrl) {
    return NextResponse.json({ error: "Image-to-video requires a publicly accessible image URL." }, { status: 400 });
  }

  const modelId = mode === "image"
    ? "bytedance/seedance-2.5/us/image-to-video"
    : "bytedance/seedance-2.5/us/text-to-video";

  try {
    fal.config({ credentials: process.env.FAL_KEY });
    const input: Record<string, unknown> = {
      prompt,
      resolution: "720p",
      duration,
      aspect_ratio: mode === "image" ? "auto" : aspectRatio,
      generate_audio: true,
      output_format: "mp4"
    };
    if (mode === "image" && imageUrl) input.image_url = imageUrl;

    // The model endpoint accepts different input shapes for text-to-video and image-to-video.
    // The runtime payload is validated above; this assertion bridges the SDK's model-specific union.
    const queued = await fal.queue.submit(modelId, { input: input as never });
    return NextResponse.json({ requestId: queued.request_id, modelId, status: "IN_QUEUE" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit generation request.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
