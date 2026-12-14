"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Camera, Check, LoaderCircle, UserRound, Sun, Moon, KeyRound, LogOut } from "lucide-react";

type Profile = { name: string; email: string; role: "user" | "admin"; avatarFile: string | null };

export default function ProfileEditor({ profile }: { profile: Profile }) {
  const input = useRef<HTMLInputElement>(null);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarFile ? "/api/profile/avatar" : "");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [theme, setTheme] = useState("light");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  useEffect(() => { const saved = localStorage.getItem("trust-value-theme") || "light"; setTheme(saved); document.documentElement.dataset.theme = saved; }, []);

  function chooseTheme(value: "light" | "dark") { setTheme(value); localStorage.setItem("trust-value-theme", value); document.documentElement.dataset.theme = value; }
  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setPasswordError(""); setPasswordMessage(""); setChangingPassword(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/auth/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") }) });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) { setPasswordError(result.error || "Password could not be changed."); return; }
      formElement.reset(); setPasswordMessage("Your password has been changed.");
    } catch { setPasswordError("Connection lost. Please try again."); }
    finally { setChangingPassword(false); }
  }

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true); setMessage(""); setError("");
    const form = new FormData(); form.set("image", file);
    try {
      const response = await fetch("/api/profile/avatar", { method: "POST", body: form });
      const result = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !result.url) { setError(result.error || "Your profile photo could not be uploaded."); return; }
      setAvatarUrl(result.url); window.dispatchEvent(new CustomEvent("profile-avatar-updated", { detail: result.url })); setMessage("Profile photo updated.");
    } catch {
      setError("Connection lost. Please try uploading your photo again.");
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

  return <section className="profile-card">
    <div className="profile-photo-area"><span className="profile-page-avatar">{avatarUrl ? <img src={avatarUrl} alt={`${profile.name}'s profile`} /> : <UserRound size={43} />}</span><div><h2>{profile.name}</h2><p>{profile.email}</p><span className="profile-role">{profile.role === "admin" ? "Store administrator" : "Customer account"}</span></div><input ref={input} className="profile-file-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => void upload(event.currentTarget.files?.[0])} /><button type="button" className="profile-upload-button" onClick={() => input.current?.click()} disabled={uploading} aria-label="Update profile photo">{uploading ? <LoaderCircle size={16} className="spin" /> : <Camera size={16} />}{uploading ? "Uploading…" : "Update photo"}</button></div>
    <section className="profile-setting"><div><h3>Appearance</h3><p>Choose the theme for your profile and account pages.</p></div><div className="theme-switch"><button type="button" className={theme === "light" ? "is-active" : ""} onClick={() => chooseTheme("light")}><Sun size={15} />Light</button><button type="button" className={theme === "dark" ? "is-active" : ""} onClick={() => chooseTheme("dark")}><Moon size={15} />Dark</button></div></section>
    <section className="profile-setting password-setting"><div><h3><KeyRound size={15} />Change password</h3><p>Use at least 8 characters for your new password.</p></div><form onSubmit={changePassword}><input type="password" name="currentPassword" placeholder="Current password" autoComplete="current-password" required /><input type="password" name="newPassword" placeholder="New password" autoComplete="new-password" minLength={8} required /><button className="profile-upload-button" disabled={changingPassword}>{changingPassword ? "Saving…" : "Update password"}</button></form></section>
    <section className="profile-setting"><div><h3>Sign out</h3><p>Log out of your Trust &amp; Value account on this device.</p></div><form action="/api/auth/logout" method="post"><button className="profile-upload-button profile-logout-button" type="submit"><LogOut size={15} />Log out</button></form></section>
    {message && <p className="profile-success" role="status"><Check size={15} />{message}</p>}
    {error && <p className="profile-error" role="alert">{error}</p>}
    {passwordMessage && <p className="profile-success" role="status"><Check size={15} />{passwordMessage}</p>}{passwordError && <p className="profile-error" role="alert">{passwordError}</p>}
  </section>;
}
