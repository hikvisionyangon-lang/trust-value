"use client";

import { useEffect, useState } from "react";

export default function StoreAvatar({ name, src }: { name: string; src: string | null }) {
  const [image, setImage] = useState(src);
  useEffect(() => {
    function update(event: Event) {
      const url = (event as CustomEvent<string>).detail;
      if (typeof url === "string") setImage(url);
    }
    window.addEventListener("profile-avatar-updated", update);
    return () => window.removeEventListener("profile-avatar-updated", update);
  }, []);
  return <span className="profile-avatar">{image ? <img src={image} alt="" /> : name.slice(0, 1).toUpperCase()}</span>;
}
