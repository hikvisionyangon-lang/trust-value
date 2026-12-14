"use client";

import { FormEvent, useEffect, useState } from "react";
import { Heart, Pencil, Trash2, X, Check } from "lucide-react";

type Comment = { id: string; content: string; createdAt: string; name: string; userId: string; reactionCount: number; reacted: boolean };

export default function ProductDiscussion({ productId, slug }: { productId: string; slug: string }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [message, setMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [editing, setEditing] = useState("");
  const [editText, setEditText] = useState("");
  const productPath = `/shop/${slug}`;
  async function refresh() {
    const response = await fetch(`/api/products/${productId}/comments`, { cache: "no-store" });
    if (!response.ok) return;
    const result = await response.json() as { comments: Comment[]; currentUserId: string };
    setComments(result.comments);
    setCurrentUserId(result.currentUserId);
  }
  useEffect(() => { void refresh(); }, [productId]);

  async function comment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage("");
    const form = event.currentTarget;
    const content = String(new FormData(form).get("content") || "");
    const response = await fetch(`/api/products/${productId}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
    if (response.status === 401) { window.location.assign(`/login?next=${encodeURIComponent(productPath)}`); return; }
    const result = await response.json().catch(() => ({})) as Comment & { error?: string };
    if (!response.ok) { setMessage(result.error || "We couldn't add your comment. Please try again."); return; }
    setComments((current) => [{ ...result, name: "You" }, ...current]); setCurrentUserId(result.userId); form.reset();
  }

  async function edit(item: Comment) {
    const response = await fetch(`/api/products/${productId}/comments/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "edit", content: editText }) });
    const result = await response.json().catch(() => ({})) as { content?: string; error?: string };
    if (!response.ok) { setMessage(result.error || "Comment could not be updated."); return; }
    setComments((items) => items.map((row) => row.id === item.id ? { ...row, content: result.content || row.content } : row)); setEditing("");
  }

  async function remove(item: Comment) {
    const response = await fetch(`/api/products/${productId}/comments/${item.id}`, { method: "DELETE" });
    if (response.ok) setComments((items) => items.filter((row) => row.id !== item.id));
    else setMessage("Comment could not be deleted. Please try again.");
  }

  async function react(item: Comment) {
    const response = await fetch(`/api/products/${productId}/comments/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "react" }) });
    if (response.status === 401) { window.location.assign(`/login?next=${encodeURIComponent(productPath)}`); return; }
    if (!response.ok) return;
    const result = await response.json() as { reacted: boolean; reactionCount: number };
    setComments((items) => items.map((row) => row.id === item.id ? { ...row, ...result } : row));
  }

  return <section className="product-discussion">
    <h2>Customer reviews</h2>
    <form className="comment-form" onSubmit={comment}><label className="sr-only" htmlFor="product-comment">Comment</label><input id="product-comment" name="content" required maxLength={1000} placeholder="Sign in to leave a review..." /><button type="submit">Add a comment</button></form>
    {message && <p className="feed-notice" role="alert">{message}</p>}
    <div className="comment-list">{comments.length ? comments.map((item) => <article key={item.id}>
      <header><strong>{item.name}</strong>{item.userId === currentUserId && <span className="comment-owner-actions">{editing === item.id ? <><button type="button" onClick={() => void edit(item)} aria-label="Save comment"><Check size={14} /></button><button type="button" onClick={() => setEditing("")} aria-label="Cancel edit"><X size={14} /></button></> : <><button type="button" onClick={() => { setEditing(item.id); setEditText(item.content); }} aria-label="Edit comment"><Pencil size={14} /></button><button type="button" onClick={() => void remove(item)} aria-label="Delete comment"><Trash2 size={14} /></button></>}</span>}</header>
      {editing === item.id ? <textarea className="comment-edit-input" value={editText} onChange={(event) => setEditText(event.target.value)} maxLength={1000} /> : <p>{item.content}</p>}
      <button type="button" className={`comment-react${item.reacted ? " is-reacted" : ""}`} onClick={() => void react(item)} aria-pressed={item.reacted}><Heart size={14} fill={item.reacted ? "currentColor" : "none"} />{item.reactionCount || "Like"}</button>
    </article>) : <p className="muted">Be the first to review this product.</p>}</div>
  </section>;
}
