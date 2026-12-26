import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getActiveRequestSession } from "@/lib/auth";
import { saveUpload } from "@/lib/upload-storage";

const imageTypes: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const chatFileTypes: Record<string, string> = {
  ...imageTypes,
  "application/pdf": "pdf",
  "text/plain": "txt",
  "text/csv": "csv",
  "application/zip": "zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
};
const maxImageSize = 4 * 1024 * 1024;
const maxChatFileSize = 4 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in before uploading a file." }, { status: 401 });

  const form = await request.formData();
  if (form.get("purpose") === "chat") {
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a file to attach." }, { status: 400 });
    const extension = chatFileTypes[file.type];
    if (!extension) return NextResponse.json({ error: "Use an image, PDF, text, CSV, ZIP, DOCX, XLSX, or PPTX file." }, { status: 400 });
    if (!file.size || file.size > maxChatFileSize) return NextResponse.json({ error: "Chat attachments must be 4 MB or smaller." }, { status: 400 });
    const filename = `${randomUUID()}.${extension}`;
    try {
      await saveUpload({ filename, category: "chat", contentType: file.type, data: Buffer.from(await file.arrayBuffer()), ownerId: session.userId });
    } catch (error) {
      console.error("Chat attachment upload failed:", (error as { code?: string })?.code || "storage error");
      return NextResponse.json({ error: "The attachment could not be saved. Please try again." }, { status: 503 });
    }
    const name = file.name.replace(/[^a-zA-Z0-9._ -]/g, "_").slice(0, 120) || `attachment.${extension}`;
    return NextResponse.json({ url: `/api/chat/files/${filename}`, name, type: file.type, size: file.size }, { status: 201 });
  }

  if (session.role !== "admin") {
    return NextResponse.json({ error: "Administrator access is required." }, { status: 403 });
  }

  const file = form.get("image");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  }
  const extension = imageTypes[file.type];
  if (!extension) {
    return NextResponse.json({ error: "Use a PNG, JPEG, WebP, or GIF image." }, { status: 400 });
  }
  if (file.size === 0 || file.size > maxImageSize) {
    return NextResponse.json({ error: "Images must be 4 MB or smaller." }, { status: 400 });
  }

  const filename = `${randomUUID()}.${extension}`;
  try {
    await saveUpload({ filename, category: "product", contentType: file.type, data: Buffer.from(await file.arrayBuffer()), ownerId: session.userId });
  } catch (error) {
    console.error("Product image upload failed:", (error as { code?: string })?.code || "storage error");
    return NextResponse.json({ error: "The image could not be saved. Please try again." }, { status: 503 });
  }
  return NextResponse.json({ url: `/api/uploads/${filename}` }, { status: 201 });
}
