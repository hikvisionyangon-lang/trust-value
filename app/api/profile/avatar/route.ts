import { readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";
import { deleteUpload, getUpload, saveUpload } from "@/lib/upload-storage";

const imageTypes: Record<string, { extension: string; contentType: string }> = {
  "image/jpeg": { extension: "jpg", contentType: "image/jpeg" },
  "image/png": { extension: "png", contentType: "image/png" },
  "image/webp": { extension: "webp", contentType: "image/webp" },
  "image/gif": { extension: "gif", contentType: "image/gif" },
};

export async function GET(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session) return new NextResponse(null, { status: 401 });
  const requestedUserId = request.nextUrl.searchParams.get("userId");
  if (requestedUserId && session.role !== "admin") return new NextResponse(null, { status: 403 });
  const ownerId = requestedUserId || session.userId;
  const result = await db.query<{ avatarFile: string | null }>("SELECT avatar_file AS \"avatarFile\" FROM users WHERE id = $1", [ownerId]);
  const filename = result.rows[0]?.avatarFile;
  const match = typeof filename === "string" && /^([a-f0-9-]{36})\.(jpg|png|webp|gif)$/.exec(filename);
  if (!match) return new NextResponse(null, { status: 404 });
  try {
    const stored = await getUpload(filename, "avatar");
    if (stored) return new NextResponse(new Uint8Array(stored.data), { headers: { "Content-Type": stored.contentType, "Content-Disposition": "inline", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
    const data = await readFile(join(process.cwd(), "data", "uploads", "avatars", filename));
    const type = imageTypes[match[2] === "jpg" ? "image/jpeg" : `image/${match[2]}`];
    return new NextResponse(new Uint8Array(data), { headers: { "Content-Type": type.contentType, "Content-Disposition": "inline", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in before uploading a profile photo." }, { status: 401 });
  const form = await request.formData();
  const file = form.get("image");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose a profile image to upload." }, { status: 400 });
  const image = imageTypes[file.type];
  if (!image) return NextResponse.json({ error: "Use a JPEG, PNG, WebP, or GIF image." }, { status: 400 });
  if (!file.size || file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "Profile images must be 4 MB or smaller." }, { status: 400 });

  const filename = `${randomUUID()}.${image.extension}`;
  try {
    await saveUpload({ filename, category: "avatar", contentType: image.contentType, data: Buffer.from(await file.arrayBuffer()), ownerId: session.userId });
    const previous = await db.query<{ avatarFile: string | null }>("SELECT avatar_file AS \"avatarFile\" FROM users WHERE id = $1", [session.userId]);
    const oldFilename = previous.rows[0]?.avatarFile;
    await db.query("UPDATE users SET avatar_file = $1 WHERE id = $2", [filename, session.userId]);
    if (oldFilename && oldFilename !== filename && /^([a-f0-9-]{36})\.(jpg|png|webp|gif)$/.test(oldFilename)) {
      await deleteUpload(oldFilename, "avatar", session.userId);
      await unlink(join(process.cwd(), "data", "uploads", "avatars", oldFilename)).catch(() => undefined);
    }
  } catch (error) {
    await deleteUpload(filename, "avatar", session.userId).catch(() => undefined);
    console.error("Profile image upload failed:", (error as { code?: string })?.code || "storage error");
    return NextResponse.json({ error: "The profile image could not be saved. Please try again." }, { status: 503 });
  }
  return NextResponse.json({ url: `/api/profile/avatar?v=${Date.now()}` }, { status: 201 });
}
