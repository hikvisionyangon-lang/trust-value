import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActiveRequestSession } from "@/lib/auth";

function chatStorageError(error: unknown) {
  const code = (error as { code?: string })?.code;
  console.error("Chat storage operation failed:", code || "unknown database error");
  if (code === "42P01" || code === "42703") return NextResponse.json({ error: "Chat storage is out of date. Run npm run db:setup against the development database, then try again." }, { status: 503 });
  return NextResponse.json({ error: "Chat storage is unavailable. Please try again shortly." }, { status: 503 });
}

export async function GET(request: NextRequest) {
  try {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to open chat." }, { status: 401 });
  const userId = request.nextUrl.searchParams.get("userId");
  if (session.role === "admin" && !userId) {
    const conversations = await db.query(
      `SELECT u.id AS "userId", u.name, u.email,
         CASE WHEN u.avatar_file IS NOT NULL THEN '/api/profile/avatar?userId=' || u.id::text ELSE NULL END AS "avatarUrl",
         COALESCE(NULLIF(latest.content, ''), CASE WHEN latest.id IS NULL THEN 'No messages yet' ELSE 'Attachment' END) AS "lastMessage",
         latest.created_at AS "lastMessageAt",
         (SELECT COUNT(*)::int FROM chat_messages unread JOIN users sender ON sender.id = unread.sender_id WHERE unread.user_id = u.id AND sender.role = 'user' AND unread.read_at IS NULL) AS "unreadCount"
       FROM users u
       LEFT JOIN LATERAL (
         SELECT m.id, m.content, m.created_at FROM chat_messages m
         WHERE m.user_id = u.id AND NOT EXISTS (SELECT 1 FROM chat_message_hides h WHERE h.message_id = m.id AND h.user_id = $1)
         ORDER BY m.created_at DESC LIMIT 1
       ) latest ON TRUE
       WHERE u.role = 'user'
       ORDER BY latest.created_at DESC NULLS LAST, u.created_at DESC`,
      [session.userId],
    );
    return NextResponse.json(conversations.rows);
  }
  const ownerId = session.role === "admin" ? userId : session.userId;
  if (!ownerId) return NextResponse.json({ error: "Choose a member conversation." }, { status: 400 });
  if (session.role === "admin") {
    const member = await db.query("SELECT id FROM users WHERE id = $1 AND role = 'user'", [ownerId]);
    if (!member.rowCount) return NextResponse.json({ error: "Member account not found." }, { status: 404 });
  }
  await db.query(
    `UPDATE chat_messages m SET read_at = NOW()
     FROM users sender WHERE sender.id = m.sender_id AND m.user_id = $1
       AND sender.role = $2 AND m.read_at IS NULL`,
    [ownerId, session.role === "admin" ? "user" : "admin"],
  );
  const messages = await db.query(
    `SELECT m.id, m.user_id AS "userId", m.sender_id AS "senderId", m.content, m.attachments, m.created_at AS "createdAt", m.read_at AS "readAt", m.edited_at AS "editedAt", u.name AS "senderName", u.email AS "senderEmail", CASE WHEN u.avatar_file IS NOT NULL THEN '/api/profile/avatar?userId=' || u.id::text ELSE NULL END AS "senderAvatarUrl",
        reply.id AS "replyToId", reply.content AS "replyToContent", reply_sender.name AS "replyToName"
     FROM chat_messages m JOIN users u ON u.id = m.sender_id
     LEFT JOIN chat_messages reply ON reply.id = m.reply_to_id
     LEFT JOIN users reply_sender ON reply_sender.id = reply.sender_id
     WHERE m.user_id = $1 AND NOT EXISTS (SELECT 1 FROM chat_message_hides h WHERE h.message_id = m.id AND h.user_id = $2)
     ORDER BY m.created_at ASC LIMIT 500`,
    [ownerId, session.userId],
  );
  return NextResponse.json(messages.rows, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return chatStorageError(error); }
}

export async function POST(request: NextRequest) {
  const session = await getActiveRequestSession(request);
  if (!session) return NextResponse.json({ error: "Please log in to send a message." }, { status: 401 });
  const body = await request.json() as { content?: string; userId?: string; replyToId?: string; attachments?: { url: string; name: string; type: string; size: number }[] };
  const content = body.content?.trim();
  const attachments = Array.isArray(body.attachments) ? body.attachments : [];
  if (attachments.length > 5 || (!content && !attachments.length) || (content?.length ?? 0) > 2000) return NextResponse.json({ error: "Add a message or up to five files. Text messages can be up to 2,000 characters." }, { status: 400 });
  const validAttachments = attachments.every((file) => Boolean(file) && typeof file.url === "string" && /^\/api\/chat\/files\/[a-f0-9-]{36}\.(jpg|png|webp|gif|pdf|txt|csv|zip|docx|xlsx|pptx)$/.test(file.url) && typeof file.name === "string" && file.name.length <= 120 && typeof file.type === "string" && file.type.length <= 120 && Number.isInteger(file.size) && file.size > 0 && file.size <= 10 * 1024 * 1024);
  if (!validAttachments) return NextResponse.json({ error: "One of the attachments is invalid." }, { status: 400 });
  const ownerId = session.role === "admin" ? body.userId : session.userId;
  if (!ownerId) return NextResponse.json({ error: "Choose a member conversation." }, { status: 400 });
  if (session.role === "admin") {
    const member = await db.query("SELECT id FROM users WHERE id = $1 AND role = 'user'", [ownerId]);
    if (!member.rowCount) return NextResponse.json({ error: "Member account not found." }, { status: 404 });
  }
  let replyTo: { content: string; name: string } | null = null;
  if (body.replyToId) {
    const reply = await db.query<{ content: string; name: string }>("SELECT COALESCE(NULLIF(m.content, ''), 'Attachment') AS content, u.name FROM chat_messages m JOIN users u ON u.id = m.sender_id WHERE m.id = $1 AND m.user_id = $2", [body.replyToId, ownerId]);
    if (!reply.rowCount) return NextResponse.json({ error: "The message you are replying to is no longer available." }, { status: 404 });
    replyTo = { content: reply.rows[0].content, name: reply.rows[0].name };
  }
  try {
    const result = await db.query(
      `INSERT INTO chat_messages (user_id, sender_id, content, attachments, reply_to_id) VALUES ($1, $2, $3, $4::jsonb, $5)
       RETURNING id, user_id AS "userId", sender_id AS "senderId", content, attachments, created_at AS "createdAt", read_at AS "readAt", edited_at AS "editedAt"`,
      [ownerId, session.userId, content || "", JSON.stringify(attachments), body.replyToId || null],
    );
    const senderAvatar = await db.query<{ avatarUrl: string | null }>(
      `SELECT CASE WHEN avatar_file IS NOT NULL THEN '/api/profile/avatar?userId=' || id::text ELSE NULL END AS "avatarUrl" FROM users WHERE id = $1`,
      [session.userId],
    );
    return NextResponse.json({ ...result.rows[0], senderName: session.name, senderEmail: session.email, senderAvatarUrl: senderAvatar.rows[0]?.avatarUrl ?? null, replyToId: body.replyToId || null, replyToContent: replyTo?.content || null, replyToName: replyTo?.name || null }, { status: 201 });
  } catch (error) {
    const databaseError = error as { code?: string };
    if (databaseError.code === "42P01" || databaseError.code === "42703") {
      return NextResponse.json({ error: "Chat storage is out of date. Run npm run db:setup against the development database, then try again." }, { status: 503 });
    }
    console.error("Chat message could not be saved:", error);
    return NextResponse.json({ error: "Your message could not be saved. Please try again." }, { status: 500 });
  }
}
