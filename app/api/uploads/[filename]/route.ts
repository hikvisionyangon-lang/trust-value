import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { getUpload } from "@/lib/upload-storage";

const imageTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(_request: Request, context: { params: Promise<{ filename: string }> }) {
  const { filename } = await context.params;
  const match = /^([a-f0-9-]+)\.(jpg|png|webp|gif)$/.exec(filename);
  if (!match) return new NextResponse(null, { status: 404 });

  try {
    const stored = await getUpload(filename, "product");
    if (stored) return new NextResponse(new Uint8Array(stored.data), {
      headers: {
        "Content-Type": stored.contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
    const image = await readFile(join(process.cwd(), "data", "uploads", filename));
    return new NextResponse(new Uint8Array(image), {
      headers: {
        "Content-Type": imageTypes[match[2]],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
