"use client";

import { FormEvent, useEffect, useState } from "react";
import { Search } from "lucide-react";

export default function StoreSearch({ initialValue = "", inputId = "store-search" }: { initialValue?: string; inputId?: string }) {
  const [value, setValue] = useState(initialValue);
  useEffect(() => setValue(initialValue), [initialValue]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (value.trim()) params.set("q", value.trim());
    window.location.assign(`/shop${params.size ? `?${params}` : ""}`);
  }

  return <form className="header-search" onSubmit={submit} role="search"><label className="sr-only" htmlFor={inputId}>Search products</label><input id={inputId} type="search" name="q" placeholder="Search products" value={value} onChange={(event) => setValue(event.target.value)} /><button aria-label="Search products"><Search size={16} /></button></form>;
}
