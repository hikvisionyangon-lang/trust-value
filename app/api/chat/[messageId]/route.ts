import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

type Context = { params: Promise<{ messageId: string }> };

export async function PATCH(request: NextRequest, context: Context) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to edit messages." }, { status: 401 });
  const { messageId } = await context.params;
  const { content } = await request.json() as { content?: string };
  const text = content?.trim();
  if (!text || text.length > 2000) return NextResponse.json({ error: "Messages must be between 1 and 2,000 characters." }, { status: 400 });
  const result = await db.query(
    `UPDATE chat_messages SET content = $1, edited_at = NOW()
     WHERE id = $2 AND sender_id = $3 AND ($4 = 'admin' OR user_id = $3)
     RETURNING id, content, edited_at AS "editedAt"`,
    [text, messageId, session.userId, session.role],
  );
  if (!result.rowCount) return NextResponse.json({ error: "You can only edit messages you sent." }, { status: 403 });
  return NextResponse.json(result.rows[0]);
}

export async function DELETE(request: NextRequest, context: Context) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to delete messages." }, { status: 401 });
  const { messageId } = await context.params;
  const { scope } = await request.json() as { scope?: "self" | "everyone" };
  if (scope === "everyone") {
    const removed = await db.query(
      "DELETE FROM chat_messages WHERE id = $1 AND sender_id = $2 AND ($3 = 'admin' OR user_id = $2) RETURNING id",
      [messageId, session.userId, session.role],
    );
    if (!removed.rowCount) return NextResponse.json({ error: "You can only delete messages you sent for everyone." }, { status: 403 });
    return NextResponse.json({ deleted: true, scope });
  }
  if (scope !== "self") return NextResponse.json({ error: "Choose whether to delete this message for yourself or everyone." }, { status: 400 });
  const hidden = await db.query(
    `INSERT INTO chat_message_hides (message_id, user_id)
     SELECT m.id, $2 FROM chat_messages m WHERE m.id = $1 AND ($3 = 'admin' OR m.user_id = $2)
     ON CONFLICT DO NOTHING RETURNING message_id`,
    [messageId, session.userId, session.role],
  );
  if (!hidden.rowCount) {
    const exists = await db.query("SELECT id FROM chat_messages WHERE id = $1 AND ($2 = 'admin' OR user_id = $3)", [messageId, session.role, session.userId]);
    if (!exists.rowCount) return NextResponse.json({ error: "This message is no longer available." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true, scope });
}
