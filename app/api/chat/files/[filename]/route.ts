import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";
import { getUpload } from "@/lib/upload-storage";

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", pdf: "application/pdf",
  txt: "text/plain; charset=utf-8", csv: "text/csv; charset=utf-8", zip: "application/zip",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export async function GET(request: NextRequest, context: { params: Promise<{ filename: string }> }) {
  const session = await getActiveRequestSession(request);
  if (!session) return new NextResponse(null, { status: 401 });
  const { filename } = await context.params;
  const match = /^([a-f0-9-]{36})\.(jpg|png|webp|gif|pdf|txt|csv|zip|docx|xlsx|pptx)$/.exec(filename);
  if (!match) return new NextResponse(null, { status: 404 });
  const url = `/api/chat/files/${filename}`;
  const permission = await db.query(
    "SELECT 1 FROM chat_messages WHERE attachments @> $1::jsonb AND (user_id = $2 OR $3::boolean) LIMIT 1",
    [JSON.stringify([{ url }]), session.userId, session.role === "admin"],
  );
  if (!permission.rowCount) return new NextResponse(null, { status: 404 });
  try {
    const stored = await getUpload(filename, "chat");
    if (stored) {
      const extension = match[2];
      const image = ["jpg", "png", "webp", "gif"].includes(extension);
      return new NextResponse(new Uint8Array(stored.data), {
        headers: {
          "Content-Type": stored.contentType,
          "Content-Disposition": `${image ? "inline" : "attachment"}; filename="${filename}"`,
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    const data = await readFile(join(process.cwd(), "data", "uploads", "chat", filename));
    const extension = match[2];
    const image = ["jpg", "png", "webp", "gif"].includes(extension);
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": contentTypes[extension],
        "Content-Disposition": `${image ? "inline" : "attachment"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
