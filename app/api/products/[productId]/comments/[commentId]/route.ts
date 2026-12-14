import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

type Context = { params: Promise<{ productId: string; commentId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to update comments." }, { status: 401 });
  const { commentId } = await context.params;
  const { action, content } = await request.json() as { action?: string; content?: string };
  if (action === "react") {
    const existing = await db.query("DELETE FROM product_comment_reactions WHERE comment_id = $1 AND user_id = $2 RETURNING comment_id", [commentId, session.userId]);
    if (!existing.rowCount) await db.query("INSERT INTO product_comment_reactions (comment_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [commentId, session.userId]);
    const count = await db.query("SELECT COUNT(*)::int AS count FROM product_comment_reactions WHERE comment_id = $1", [commentId]);
    return NextResponse.json({ reacted: !existing.rowCount, reactionCount: count.rows[0].count });
  }
  const message = content?.trim();
  if (action !== "edit" || !message || message.length > 1000) return NextResponse.json({ error: "Comments must be between 1 and 1,000 characters." }, { status: 400 });
  const result = await db.query("UPDATE product_comments SET content = $1 WHERE id = $2 AND user_id = $3 RETURNING content", [message, commentId, session.userId]);
  if (!result.rowCount) return NextResponse.json({ error: "You can only edit your own comments." }, { status: 403 });
  return NextResponse.json({ content: result.rows[0].content });
}

export async function DELETE(request: NextRequest, context: Context) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to delete comments." }, { status: 401 });
  const { commentId } = await context.params;
  const result = await db.query("DELETE FROM product_comments WHERE id = $1 AND user_id = $2", [commentId, session.userId]);
  if (!result.rowCount) return NextResponse.json({ error: "You can only delete your own comments." }, { status: 403 });
  return new NextResponse(null, { status: 204 });
}
