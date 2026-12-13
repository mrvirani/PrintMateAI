import { NextResponse } from "next/server";
import { Client, handle_file } from "@gradio/client";

export const maxDuration = 120; // 2 minutes max for neural 3D synthesis

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { image, hfToken } = body;

    if (!image) {
      return NextResponse.json({ error: "No input image provided" }, { status: 400 });
    }

    const token = (hfToken || process.env.HF_TOKEN || "").trim() || undefined;

    // Connect to Hugging Face Free InstantMesh Space
    console.log("Connecting to Hugging Face TencentARC/InstantMesh...");
    const clientOptions: Record<string, string> = {};
    if (token) {
      clientOptions.hf_token = token.startsWith("Bearer ") ? token : (token.startsWith("hf_") ? token : `Bearer ${token}`);
    }
    const client = await Client.connect("TencentARC/InstantMesh", clientOptions);

    // Convert data URL or HTTP URL to handle_file argument
    let fileInput: any;
    if (typeof image === "string" && image.startsWith("data:")) {
      const parts = image.split(",");
      const mime = parts[0]?.match(/:(.*?);/)?.[1] || "image/png";
      const buffer = Buffer.from(parts[1] || "", "base64");
      const blob = new Blob([buffer], { type: mime });
      fileInput = handle_file(blob);
    } else {
      fileInput = handle_file(image);
    }

    console.log("Running preprocess step...");
    // 1. Preprocess & isolate background
    const prepResult = (await client.predict("/preprocess", [fileInput, true])) as { data: [any] };
    const processedImg = prepResult.data[0];

    console.log("Running multi-view synthesis...");
    // 2. Generate Multi-views (35 diffusion steps, seed 42)
    await client.predict("/generate_mvs", [processedImg, 35, 42]);

    console.log("Reconstructing full 360° 3D mesh...");
    // 3. Make 3D Model
    const make3dResult = (await client.predict("/make3d", [])) as { data: [any, any] };

    // make3dResult.data[0] is OBJ, [1] is GLB
    const objOutput = make3dResult.data[0];
    const glbOutput = make3dResult.data[1];

    let objUrl = "";
    if (typeof objOutput === "string") {
      objUrl = objOutput;
    } else if (objOutput && objOutput.url) {
      objUrl = objOutput.url;
    }

    // Fetch the OBJ text if available
    let objText = "";
    if (objUrl) {
      const resp = await fetch(objUrl);
      if (resp.ok) {
        objText = await resp.text();
      }
    }

    return NextResponse.json({
      success: true,
      objText,
      objUrl,
      glbUrl: typeof glbOutput === "string" ? glbOutput : glbOutput?.url || "",
    });
  } catch (err: unknown) {
    console.error("AI 3D generation error:", err);
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      {
        error: msg,
        hint: "ZeroGPU spaces on Hugging Face require a free Hugging Face token. You can get one free at https://huggingface.co/settings/tokens (no credit card required).",
      },
      { status: 500 }
    );
  }
}
