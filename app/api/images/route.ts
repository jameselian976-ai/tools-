import { NextRequest, NextResponse } from "next/server";
import { fal } from "@fal-ai/client";
import { z } from "zod";

export const runtime = "nodejs";

const schema = z.object({
  prompt: z.string().trim().min(3).max(2500),
  imageSize: z.enum(["landscape_4_3", "landscape_16_9", "portrait_4_3", "portrait_16_9", "square"]).default("landscape_4_3")
});

export async function POST(request: NextRequest) {
  if (!process.env.FAL_KEY) {
    return NextResponse.json({ error: "Image generation is not configured yet. Add FAL_KEY in your Vercel environment variables." }, { status: 503 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a prompt and choose a valid image format." }, { status: 400 });

  try {
    fal.config({ credentials: process.env.FAL_KEY });
    const result = await fal.subscribe("fal-ai/flux/dev", {
      input: {
        prompt: parsed.data.prompt,
        image_size: parsed.data.imageSize,
        num_images: 1,
        enable_safety_checker: true
      },
      logs: false
    });
    const data = result.data as { images?: Array<{ url?: string }> };
    const imageUrl = data.images?.[0]?.url;
    if (!imageUrl) return NextResponse.json({ error: "The image provider returned no image. Please try again." }, { status: 502 });
    return NextResponse.json({ imageUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to generate image.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
