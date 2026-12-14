"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, ImagePlus, PackageOpen, PencilLine, Plus, Sparkles, Trash2, UploadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMMK, mmkInputValue } from "@/lib/currency";

type Product = { id: string; title: string; slug: string; excerpt: string; specification: string; price: string; category: string; imageUrl?: string | null; feedSection: "normal" | "hot" | "latest" | "trending" };
const empty = { title: "", excerpt: "", specification: "", price: "", category: "Accessories", imageUrl: "", feedSection: "normal" as Product["feedSection"] };

const sectionLabels = { normal: "Normal", hot: "Hot", latest: "Latest", trending: "Trending" };

export default function AdminProductManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [values, setValues] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/products?sort=all&limit=100", { cache: "no-store" });
      if (response.ok) setProducts(await response.json() as Product[]);
    } catch {
      setMessage("Published products could not be loaded.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  function change(field: Exclude<keyof typeof empty, "feedSection">, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading || saving) return;
    setMessage(""); setSaving(true);
    const wasEditing = Boolean(editing);
    const form = event.currentTarget;
    try {
      const response = await fetch(editing ? `/api/products/${editing}` : "/api/products", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = await response.json().catch(() => ({})) as Partial<Product> & { error?: string };
      if (!response.ok) { setMessage(body.error || "The product could not be saved."); return; }
      if (body.id) {
        setProducts((current) => wasEditing
          ? current.map((item) => item.id === body.id ? { ...item, ...body } as Product : item)
          : [body as Product, ...current.filter((product) => product.id !== body.id)]);
      }
      setValues(empty); setEditing(null); form.reset();
      setMessage(wasEditing ? "Product updated and visible in the shop." : "Product published and visible in the shop.");
      await load();
    } catch {
      setMessage("The product could not be saved. Please try again.");
    } finally { setSaving(false); }
  }

  async function uploadImage(file?: File) {
    if (!file) return;
    setMessage(""); setUploading(true);
    const formData = new FormData(); formData.set("image", file);
    try {
      const response = await fetch("/api/uploads", { method: "POST", body: formData });
      const body = await response.json().catch(() => ({})) as { url?: string; error?: string };
      if (!response.ok || !body.url) { setMessage(body.error || "The image could not be uploaded."); return; }
      change("imageUrl", body.url); setMessage("Image ready. Save the product to publish it.");
    } catch { setMessage("The image could not be uploaded. Please try again."); }
    finally { setUploading(false); }
  }

  function edit(product: Product) {
    setEditing(product.id);
    setValues({ title: product.title, excerpt: product.excerpt, specification: product.specification || "", price: mmkInputValue(product.price), category: ["Accessories", "Battery", "Earphone", "Wifi Router", "CCTV", "Other"].includes(product.category) ? product.category : "Other", imageUrl: product.imageUrl || "", feedSection: product.feedSection || "normal" });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(product: Product) {
    if (!window.confirm(`Remove “${product.title}”?`)) return;
    const response = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
    if (!response.ok) { setMessage("The product could not be removed."); return; }
    await load();
  }

  return <div className="product-manager-layout">
    <Card className="product-editor-card"><CardHeader className="editor-header"><span className="editor-icon"><Sparkles size={18} /></span><div><CardTitle>{editing ? "Edit product" : "Add a product"}</CardTitle><CardDescription>Phone covers, earphones, PC accessories and more.</CardDescription></div></CardHeader>
      <CardContent><form className="admin-form" onSubmit={submit}>
        <label>Product title<Input required maxLength={180} value={values.title} onChange={(event) => change("title", event.target.value)} placeholder="e.g. Shockproof phone case for iPhone 15" /></label>
        <label>Description<textarea required maxLength={3000} value={values.excerpt} onChange={(event) => change("excerpt", event.target.value)} placeholder="Describe compatibility, materials and key features…" /></label>
        <label>Specification<textarea maxLength={5000} value={values.specification} onChange={(event) => change("specification", event.target.value)} placeholder="Model, compatibility, dimensions, battery life..." /></label>
        <div className="form-row"><label>Price (MMK)<span className="price-input"><Input required type="number" min="1" step="1" value={values.price} onChange={(event) => change("price", event.target.value)} placeholder="25000" /><span>MMK</span></span></label><label>Category<select required className="select-control" value={values.category} onChange={(event) => change("category", event.target.value)}>{["Accessories", "Battery", "Earphone", "Wifi Router", "CCTV", "Other"].map((category) => <option key={category} value={category}>{category}</option>)}</select></label></div>
        <label>Feature in<select className="select-control" value={values.feedSection} onChange={(event) => setValues((current) => ({ ...current, feedSection: event.target.value as Product["feedSection"] }))}><option value="normal">Normal</option><option value="hot">Hot</option><option value="latest">Latest</option><option value="trending">Trending</option></select></label>
        <div className="image-editor"><label className="image-dropzone"><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => void uploadImage(event.target.files?.[0])} /><span className="upload-mark"><UploadCloud size={20} /></span><strong>{uploading ? "Uploading your image…" : "Choose a product image"}</strong><small>PNG, JPG, WebP or GIF · up to 5 MB</small></label>
          {values.imageUrl ? <div className="image-preview" role="img" aria-label="Selected product image" style={{ backgroundImage: `url(${values.imageUrl})` }}><button type="button" aria-label="Remove image" onClick={() => change("imageUrl", "")}>×</button></div> : <div className="image-empty"><ImagePlus size={25} /><span>Image preview</span></div>}
        </div>
        {message && <p className="form-message" role="status">{message}</p>}
        <div className="editor-actions"><Button type="submit" size="lg" disabled={uploading || saving}>{saving ? "Saving…" : editing ? "Save product" : <><Plus size={16} />Publish product</>}</Button>{editing && <Button type="button" variant="ghost" onClick={() => { setEditing(null); setValues(empty); setMessage(""); }}>Cancel</Button>}</div>
      </form></CardContent>
    </Card>

    <section className="published-section"><div className="published-heading"><div><p className="eyebrow">YOUR CATALOGUE</p><h2>Published products <Badge variant="secondary">{products.length}</Badge></h2></div></div>
      {isLoading ? <div className="admin-product-list">{Array.from({ length: 4 }, (_, index) => <Skeleton className="h-[82px] rounded-2xl" key={index} />)}</div> : products.length ? <div className="admin-product-list">{products.map((product) => <Card className="admin-product-card" key={product.id}><div className="admin-product-thumb" style={product.imageUrl ? { backgroundImage: `url(${product.imageUrl})` } : undefined}>{!product.imageUrl && <ImagePlus size={22} />}</div><div className="admin-product-info"><div className="admin-product-topline"><Badge variant={product.feedSection === "hot" ? "warning" : product.feedSection === "trending" ? "success" : "secondary"}>{sectionLabels[product.feedSection || "normal"]}</Badge><strong>{formatMMK(product.price)}</strong></div><h3>{product.title}</h3><p>{product.category}</p></div><div className="admin-product-actions"><Link className="admin-product-view" href={`/shop/${product.slug}`} aria-label={`View ${product.title}`}><ExternalLink size={15} /></Link><Button variant="ghost" size="icon" aria-label={`Edit ${product.title}`} onClick={() => edit(product)}><PencilLine size={16} /></Button><Button variant="ghost" size="icon" aria-label={`Remove ${product.title}`} onClick={() => void remove(product)}><Trash2 size={16} /></Button></div></Card>)}</div> : <Card className="admin-empty"><PackageOpen size={26} /><strong>Your collection starts here</strong><p>Create your first product using the form.</p></Card>}
    </section>
  </div>;
}
