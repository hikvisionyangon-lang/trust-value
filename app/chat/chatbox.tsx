"use client";

import { FormEvent, ClipboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, CheckCheck, Copy, FileText, Forward, Headphones, PanelLeftClose, PanelLeftOpen, Paperclip, Pencil, Reply as ReplyIcon, Search, Send, Trash2, X } from "lucide-react";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Attachment = { url: string; name: string; type: string; size: number };
type Conversation = { userId: string; name: string; email: string; avatarUrl: string | null; lastMessage: string; lastMessageAt: string | null; unreadCount: number };
type Message = { id: string; userId: string; senderId: string; content: string; attachments: Attachment[]; createdAt: string; readAt: string | null; editedAt?: string | null; replyToId?: string | null; replyToContent?: string | null; replyToName?: string | null; senderName?: string; senderEmail?: string; senderAvatarUrl?: string | null };

function formatMessageTime(value: string) {
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function attachmentSize(size: number) {
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function lastMessagePreview(message?: Message) {
  if (!message) return "No messages yet";
  if (message.content.trim()) return message.content.trim();
  if (message.attachments.length) return message.attachments.length === 1 ? "Sent an attachment" : `Sent ${message.attachments.length} attachments`;
  return "No messages yet";
}

function CustomerAvatar({ name, src }: { name: string; src: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return <span className="customer-avatar">{src && failedSrc !== src ? <Image src={src} width={42} height={42} unoptimized alt="" onError={() => setFailedSrc(src)} /> : name.slice(0, 1).toUpperCase()}</span>;
}

function MessageList({ messages, currentUserId, isAdmin, emptyLabel, editingId, editText, setEditText, onEdit, onSaveEdit, onCancelEdit, onDelete, onForward, onReply, onCopy }: {
  messages: Message[]; currentUserId: string; isAdmin: boolean; emptyLabel: string; editingId: string; editText: string; setEditText: (value: string) => void;
  onEdit: (message: Message) => void; onSaveEdit: (message: Message) => void; onCancelEdit: () => void;
  onDelete: (message: Message, scope: "self" | "everyone") => void; onForward: (message: Message) => void; onReply: (message: Message) => void; onCopy: (message: Message) => void;
}) {
  const historyRef = useRef<HTMLDivElement>(null);
  const lastMessageId = useRef("");
  const followLatest = useRef(true);
  const [contextMenu, setContextMenu] = useState<{ id: string; left: number; top: number } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | number | null>(null);
  const holdPoint = useRef({ x: 0, y: 0 });
  useIsomorphicLayoutEffect(() => {
    const latest = messages[messages.length - 1]?.id || "";
    if (!latest) { followLatest.current = true; lastMessageId.current = ""; return; }
    const previousLatest = lastMessageId.current;
    if (latest !== previousLatest) {
      const history = historyRef.current;
      const isNewConversation = !previousLatest;
      if (history && (isNewConversation || followLatest.current)) history.scrollTo({ top: history.scrollHeight, behavior: isNewConversation ? "auto" : "smooth" });
      lastMessageId.current = latest;
    }
  }, [messages]);
  function handleHistoryScroll() {
    const history = historyRef.current;
    if (!history) return;
    followLatest.current = history.scrollHeight - history.scrollTop - history.clientHeight <= 80;
  }
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      const target = event.target as HTMLElement;
      if (target.closest(".message-context-menu")) return;
      const row = target.closest<HTMLElement>(".message-row");
      if (!row || row.dataset.messageId !== contextMenu?.id) setContextMenu(null);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [contextMenu]);
  function clearHold() { if (holdTimer.current) window.clearTimeout(holdTimer.current); holdTimer.current = null; }
  function openContextMenu(id: string, x: number, y: number) {
    const menuHeight = 220;
    setContextMenu({ id, left: Math.max(8, Math.min(x, window.innerWidth - 190)), top: Math.max(8, Math.min(y, window.innerHeight - menuHeight)) });
  }
  function keepAtLatest() {
    const history = historyRef.current;
    if (history && followLatest.current) history.scrollTo({ top: history.scrollHeight, behavior: "auto" });
  }
  return <div ref={historyRef} className="messenger-history" aria-live="polite" onScroll={handleHistoryScroll}>
    {!messages.length && <div className="messenger-empty"><span className="support-avatar"><Headphones size={21} /></span><strong>{emptyLabel}</strong><p>{isAdmin ? "Messages from this customer will appear here." : "Messages are private between you and the store team."}</p></div>}
    {messages.map((message) => {
      const own = message.senderId === currentUserId;
      return <article key={message.id} data-message-id={message.id} className={`message-row${own ? " is-own" : ""}`} tabIndex={0} onKeyDown={(event) => { if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) { event.preventDefault(); const rect = event.currentTarget.getBoundingClientRect(); openContextMenu(message.id, rect.right, rect.bottom); } }} onContextMenu={(event) => { event.preventDefault(); openContextMenu(message.id, event.clientX, event.clientY); }} onTouchStart={(event) => { clearHold(); holdPoint.current = { x: event.touches[0]?.clientX || 0, y: event.touches[0]?.clientY || 0 }; holdTimer.current = window.setTimeout(() => openContextMenu(message.id, holdPoint.current.x, holdPoint.current.y), 550); }} onTouchEnd={clearHold} onTouchMove={clearHold} onTouchCancel={clearHold}>
        {!own && (isAdmin ? <CustomerAvatar name={message.senderName || "C"} src={message.senderAvatarUrl || null} /> : <span className="message-avatar support-avatar"><Headphones size={15} /></span>)}
        <div className="message-bubble"><div className="message-sender">{own ? "You" : message.senderName || "Store support"}{isAdmin && !own && message.senderEmail && <small>{message.senderEmail}</small>}</div>
          {message.replyToContent && <blockquote className="message-reply-quote"><strong>{message.replyToName || "Message"}</strong><span>{message.replyToContent}</span></blockquote>}
          {editingId === message.id ? <div className="message-editing"><textarea aria-label="Edit message" value={editText} maxLength={2000} onChange={(event) => setEditText(event.target.value)} /><div><button type="button" onClick={() => onSaveEdit(message)}>Save</button><button type="button" onClick={onCancelEdit}>Cancel</button></div></div> : message.content && <p>{message.content}{message.editedAt && <small className="message-edited"> · edited</small>}</p>}
          {!!message.attachments?.length && <div className="message-attachments">{message.attachments.map((file) => file.type.startsWith("image/") ? <a href={file.url} target="_blank" rel="noreferrer" className="message-image-attachment" key={file.url}><Image src={file.url} width={600} height={400} unoptimized alt={file.name} onLoad={keepAtLatest} /><span>{file.name}</span></a> : <a className="message-file-attachment" href={file.url} download={file.name} key={file.url}><FileText size={18} /><span><strong>{file.name}</strong><small>{attachmentSize(file.size)}</small></span></a>)}</div>}
          <footer><time>{formatMessageTime(message.createdAt)}</time>{own && <span className={`message-read-status${message.readAt ? " is-read" : ""}`} title={message.readAt ? "Seen by recipient" : "Sent"} aria-label={message.readAt ? "Seen by recipient" : "Sent"}>{message.readAt ? <CheckCheck size={14} /> : <Check size={14} />}</span>}</footer>
          {contextMenu?.id === message.id && <nav className="message-context-menu" style={{ left: contextMenu.left, top: contextMenu.top }} aria-label="Message actions">
            {own && editingId !== message.id && <button type="button" onClick={() => { onEdit(message); setContextMenu(null); }}><Pencil size={14} />Edit message</button>}
            <button type="button" onClick={() => { onReply(message); setContextMenu(null); }}><ReplyIcon size={14} />Reply</button>
            <button type="button" onClick={() => { onForward(message); setContextMenu(null); }}><Forward size={14} />Forward</button>
            <button type="button" onClick={() => { onCopy(message); setContextMenu(null); }}><Copy size={14} />Copy</button>
            <button type="button" onClick={() => { onDelete(message, "self"); setContextMenu(null); }}><Trash2 size={14} />Delete for me</button>
            {own && <button type="button" onClick={() => { onDelete(message, "everyone"); setContextMenu(null); }}><X size={14} />Delete for everyone</button>}
          </nav>}
        </div>
      </article>;
    })}
  </div>;
}

function ChatComposer({ content, setContent, attachments, removeAttachment, uploadFiles, uploading, sending, error, onSubmit, placeholder, replyTo, clearReply }: {
  content: string; setContent: (value: string) => void; attachments: Attachment[]; removeAttachment: (index: number) => void;
  uploadFiles: (files: File[]) => void; uploading: boolean; sending: boolean; error: string; onSubmit: (event: FormEvent<HTMLFormElement>) => void; placeholder: string; replyTo: Message | null; clearReply: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  function paste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const files = Array.from(event.clipboardData.files);
    if (files.length) { event.preventDefault(); uploadFiles(files); }
  }
  return <form className="messenger-composer" onSubmit={onSubmit}>
    {replyTo && <div className="messenger-replying"><span><strong>Replying to {replyTo.senderName || "message"}</strong><small>{replyTo.content || "Attachment"}</small></span><button type="button" onClick={clearReply} aria-label="Cancel reply"><X size={15} /></button></div>}
    {attachments.length > 0 && <div className="pending-attachments">{attachments.map((file, index) => <div className="pending-attachment" key={file.url}>{file.type.startsWith("image/") ? <Image src={file.url} width={28} height={28} unoptimized alt="" /> : <FileText size={16} />}<span>{file.name}</span><button type="button" onClick={() => removeAttachment(index)} aria-label={`Remove ${file.name}`}><X size={14} /></button></div>)}</div>}
    {error && <p className="messenger-error" role="alert">{error}</p>}
    <div className="messenger-compose-row">
      <input ref={fileInput} className="messenger-file-input" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,text/csv,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation" onChange={(event) => { uploadFiles(Array.from(event.target.files || [])); event.currentTarget.value = ""; }} />
      <button className="messenger-attach-button" type="button" onClick={() => fileInput.current?.click()} disabled={uploading || attachments.length >= 5} aria-label="Attach files" title="Attach files"><Paperclip size={18} /></button>
      <textarea aria-label="Message" value={content} onChange={(event) => setContent(event.target.value)} onPaste={paste} maxLength={2000} placeholder={uploading ? "Uploading attachment…" : placeholder} />
      <button className="messenger-send-button" aria-label="Send message" disabled={sending || uploading || (!content.trim() && attachments.length === 0)}><Send size={18} /></button>
    </div>
    <p className="messenger-caption">Attach up to five files, 10 MB each. You can also paste an image from your clipboard.</p>
  </form>;
}

export default function Chatbox({ isAdmin, currentUserId, initialMessage = "" }: { isAdmin: boolean; currentUserId: string; initialMessage?: string }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [content, setContent] = useState(initialMessage);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingMessage, setEditingMessage] = useState("");
  const [editText, setEditText] = useState("");
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  const [forwardTarget, setForwardTarget] = useState("");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const load = useCallback(async () => {
    if (isAdmin) {
      const response = await fetch("/api/chat", { cache: "no-store" });
      if (response.ok) {
        const data = await response.json() as Conversation[];
        setConversations(data);
        setSelected((active) => active || data[0]?.userId || "");
      }
    }
    const thread = isAdmin ? selected : currentUserId;
    if (thread) {
      const response = await fetch(`/api/chat?userId=${encodeURIComponent(thread)}`, { cache: "no-store" });
      if (response.ok) setMessages(await response.json() as Message[]);
    }
  }, [currentUserId, isAdmin, selected]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 5000);
    return () => { window.clearTimeout(initialLoad); window.clearInterval(timer); };
  }, [load]);

  function beginEdit(message: Message) { setEditingMessage(message.id); setEditText(message.content); }

  async function saveEdit(message: Message) {
    const response = await fetch(`/api/chat/${message.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: editText }) });
    const result = await response.json().catch(() => ({})) as { error?: string; content?: string; editedAt?: string };
    if (!response.ok) { setError(result.error || "Message could not be edited."); return; }
    setMessages((items) => items.map((item) => item.id === message.id ? { ...item, content: result.content || editText, editedAt: result.editedAt || new Date().toISOString() } : item));
    setEditingMessage(""); setError("");
  }

  async function deleteMessage(message: Message, scope: "self" | "everyone") {
    const response = await fetch(`/api/chat/${message.id}`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope }) });
    const result = await response.json().catch(() => ({})) as { error?: string };
    if (!response.ok) { setError(result.error || "Message could not be deleted."); return; }
    setMessages((items) => items.filter((item) => item.id !== message.id));
    if (replyTo?.id === message.id) setReplyTo(null);
    setError("");
  }

  async function copyMessage(message: Message) {
    const text = [message.content, ...message.attachments.map((file) => file.url)].filter(Boolean).join("\n");
    try { await navigator.clipboard.writeText(text); setError(""); }
    catch { setError("Clipboard access is unavailable in this browser."); }
  }

  async function forwardMessage() {
    if (!forwardingMessage) return;
    const targetUserId = isAdmin ? forwardTarget : currentUserId;
    if (!targetUserId) { setError("Choose a conversation to forward this message to."); return; }
    const original = forwardingMessage.content.trim() || forwardingMessage.attachments.map((file) => file.name).join(", ") || "message";
    setSending(true); setError("");
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: `Forwarded message:\n${original}`, ...(isAdmin ? { userId: targetUserId } : {}) }) });
      const result = await response.json().catch(() => ({})) as Message & { error?: string };
      if (!response.ok) { setError(result.error || "Message could not be forwarded."); return; }
      if (!isAdmin || targetUserId === selected) setMessages((items) => [...items, { ...result, senderName: isAdmin ? "Store support" : "You" }]);
      setForwardingMessage(null); setForwardTarget("");
    } catch { setError("Connection lost. Please try forwarding again."); }
    finally { setSending(false); }
  }

  const uploadFiles = useCallback(async (files: File[]) => {
    const accepted = files.slice(0, Math.max(0, 5 - attachments.length));
    if (!accepted.length) { setError("A message can include up to five attachments."); return; }
    setUploading(true); setError("");
    const uploaded: Attachment[] = [];
    try {
      for (const file of accepted) {
        const form = new FormData(); form.set("purpose", "chat"); form.set("file", file);
        const response = await fetch("/api/uploads", { method: "POST", body: form });
        const result = await response.json().catch(() => ({})) as Attachment & { error?: string };
        if (!response.ok || !result.url) { setError(result.error || `${file.name} could not be attached.`); break; }
        uploaded.push({ url: result.url, name: result.name, type: result.type, size: result.size });
      }
      if (uploaded.length) setAttachments((current) => [...current, ...uploaded].slice(0, 5));
    } catch { setError("The attachment could not be uploaded. Please try again."); }
    finally { setUploading(false); }
  }, [attachments.length]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = content.trim();
    if ((!text && attachments.length === 0) || sending || uploading || (isAdmin && !selected)) return;
    setSending(true);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: text, attachments, ...(replyTo ? { replyToId: replyTo.id } : {}), ...(isAdmin ? { userId: selected } : {}) }) });
      if (!response.ok) {
        const result = await response.json().catch(() => ({})) as { error?: string };
        setError(result.error || "Your message could not be sent. Please try again.");
        return;
      }
      const added = await response.json() as Message;
      setMessages((current) => [...current, { ...added, senderName: isAdmin ? "Store support" : "You" }]);
      setContent(""); setAttachments([]); setReplyTo(null); setError("");
    } catch { setError("Connection lost. Check your internet and try again."); }
    finally { setSending(false); }
  }

  const filtered = conversations.filter((item) => `${item.name} ${item.email}`.toLowerCase().includes(search.toLowerCase()));
  if (!isAdmin) return <div className="messenger-page-wrap"><section className="messenger-shell messenger-customer">
    <header className="messenger-topbar"><span className="support-avatar"><Headphones size={19} /></span><div><strong>Trust &amp; Value</strong><small><i />Store support · here to help</small></div><span className="messenger-secure">Private chat</span></header>
    <MessageList messages={messages} currentUserId={currentUserId} isAdmin={false} emptyLabel="Welcome to store support" editingId={editingMessage} editText={editText} setEditText={setEditText} onEdit={beginEdit} onSaveEdit={(message) => void saveEdit(message)} onCancelEdit={() => setEditingMessage("")} onDelete={(message, scope) => void deleteMessage(message, scope)} onForward={setForwardingMessage} onReply={setReplyTo} onCopy={(message) => void copyMessage(message)} />
    {forwardingMessage && <div className="message-forward-panel"><strong>Forward this message to store support?</strong><button type="button" onClick={() => void forwardMessage()} disabled={sending}>Forward</button><button type="button" onClick={() => setForwardingMessage(null)}>Cancel</button></div>}
    <ChatComposer content={content} setContent={setContent} attachments={attachments} removeAttachment={(index) => setAttachments((items) => items.filter((_, itemIndex) => itemIndex !== index))} uploadFiles={(files) => void uploadFiles(files)} uploading={uploading} sending={sending} error={error} onSubmit={send} placeholder="Message the store…" replyTo={replyTo} clearReply={() => setReplyTo(null)} />
  </section><div className="messenger-last-message"><strong>Last message</strong><span>{lastMessagePreview(messages[messages.length - 1])}</span></div></div>;

  const active = conversations.find((item) => item.userId === selected);
  return <div className="messenger-page-wrap admin-messenger-wrap"><section className={`messenger-shell messenger-admin${sidebarCollapsed ? " is-sidebar-collapsed" : ""}`}>
    <aside className="inbox-sidebar"><div className="inbox-heading"><div><p className="eyebrow">STORE MESSAGES</p><h2>Inbox</h2></div><span className="inbox-count">{conversations.length}</span><button type="button" className="inbox-sidebar-toggle" onClick={() => setSidebarCollapsed((collapsed) => !collapsed)} aria-label={sidebarCollapsed ? "Expand conversation sidebar" : "Minimize conversation sidebar"} aria-expanded={!sidebarCollapsed} title={sidebarCollapsed ? "Expand sidebar" : "Minimize sidebar"}>{sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}</button></div>
      <label className="inbox-search"><Search size={16} /><input aria-label="Search conversations" placeholder="Search people" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <div className="inbox-list">{filtered.length ? filtered.map((item) => <button type="button" key={item.userId} className={`inbox-person${selected === item.userId ? " is-selected" : ""}`} onClick={() => { setSelected(item.userId); setMessages([]); setAttachments([]); setReplyTo(null); setForwardingMessage(null); setEditingMessage(""); setError(""); }} title={`${item.name} · ${item.email}`}><CustomerAvatar name={item.name} src={item.avatarUrl} /><span className="inbox-person-copy"><strong>{item.name}</strong><small>{item.email}</small><span>{item.lastMessage}</span></span>{item.unreadCount > 0 && <span className="inbox-unread-count" aria-label={`${item.unreadCount} unread messages`}>{item.unreadCount}</span>}{item.lastMessageAt && <time>{formatMessageTime(item.lastMessageAt)}</time>}</button>) : <div className="inbox-empty">{search ? "No customers match that search." : "Customer accounts will appear here."}</div>}</div>
    </aside>
    <div className="inbox-thread">
      {active ? <><header className="messenger-topbar"><CustomerAvatar name={active.name} src={active.avatarUrl} /><div><strong>{active.name}</strong><small>{active.email}</small></div><span className="messenger-secure">Customer account</span></header>
        <MessageList messages={messages} currentUserId={currentUserId} isAdmin emptyLabel={`Conversation with ${active.name}`} editingId={editingMessage} editText={editText} setEditText={setEditText} onEdit={beginEdit} onSaveEdit={(message) => void saveEdit(message)} onCancelEdit={() => setEditingMessage("")} onDelete={(message, scope) => void deleteMessage(message, scope)} onForward={(message) => { setForwardingMessage(message); setForwardTarget(""); }} onReply={setReplyTo} onCopy={(message) => void copyMessage(message)} />
        {forwardingMessage && <div className="message-forward-panel"><strong>Forward this message</strong><select aria-label="Forward to conversation" value={forwardTarget} onChange={(event) => setForwardTarget(event.target.value)}><option value="">Choose customer</option>{conversations.map((item) => <option key={item.userId} value={item.userId}>{item.name}</option>)}</select><button type="button" onClick={() => void forwardMessage()} disabled={sending || !forwardTarget}>Forward</button><button type="button" onClick={() => setForwardingMessage(null)}>Cancel</button></div>}
        <ChatComposer content={content} setContent={setContent} attachments={attachments} removeAttachment={(index) => setAttachments((items) => items.filter((_, itemIndex) => itemIndex !== index))} uploadFiles={(files) => void uploadFiles(files)} uploading={uploading} sending={sending} error={error} onSubmit={send} placeholder={`Reply to ${active.name}…`} replyTo={replyTo} clearReply={() => setReplyTo(null)} />
      </> : <div className="inbox-welcome"><span className="support-avatar"><Headphones size={24} /></span><h2>Your support inbox</h2><p>Select a customer to view the conversation and reply.</p></div>}
    </div>
  </section><div className="messenger-last-message"><strong>Last message{active ? ` Â· ${active.name}` : ""}</strong><span>{lastMessagePreview(messages[messages.length - 1])}</span></div></div>;
}
