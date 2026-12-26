import "server-only";
import { db } from "@/lib/db";

export type UploadCategory = "product" | "chat" | "avatar";
export type StoredUpload = { contentType: string; data: Buffer };

export async function saveUpload(input: {
  filename: string;
  category: UploadCategory;
  contentType: string;
  data: Buffer;
  ownerId: string;
}) {
  await db.query(
    "INSERT INTO file_uploads (filename, category, content_type, data, owner_id) VALUES ($1, $2, $3, $4, $5)",
    [input.filename, input.category, input.contentType, input.data, input.ownerId],
  );
}

export async function getUpload(filename: string, category: UploadCategory): Promise<StoredUpload | null> {
  const result = await db.query<{ contentType: string; data: Buffer }>(
    "SELECT content_type AS \"contentType\", data FROM file_uploads WHERE filename = $1 AND category = $2",
    [filename, category],
  );
  return result.rows[0] ?? null;
}

export async function deleteUpload(filename: string, category: UploadCategory, ownerId: string) {
  await db.query("DELETE FROM file_uploads WHERE filename = $1 AND category = $2 AND owner_id = $3", [filename, category, ownerId]);
}
