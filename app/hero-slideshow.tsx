"use client";

import { useCallback, useEffect, useState } from "react";

const slides = [
  { src: "https://images.unsplash.com/photo-1713470995189-31461925b54c?auto=format&fit=crop&w=1920&q=90", alt: "Smartphone held in hand" },
  { src: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=1920&q=90", alt: "Wireless earphones" },
  { src: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1920&q=90", alt: "Wireless headphones" },
  { src: "https://images.unsplash.com/photo-1655958370938-a960fe73abb4?auto=format&fit=crop&w=1920&q=90", alt: "Smartphone and fast charging technology" },
  { src: "https://images.unsplash.com/photo-1541140532154-b024d705b90a?auto=format&fit=crop&w=1920&q=90", alt: "Laptop and PC accessories" },
];
const INTERVAL = 5000;

export default function HeroSlideshow() {
  const [index, setIndex] = useState(0);

  const goTo = useCallback((next: number) => setIndex((next + slides.length) % slides.length), []);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((prev) => (prev + 1) % slides.length), INTERVAL);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="hero-slides" aria-hidden="true">
      {slides.map((slide, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={slide.src} src={slide.src} alt={slide.alt} className={`hero-slide${i === index ? " is-active" : ""}`} loading={i === 0 ? "eager" : "lazy"} />
      ))}
      <div className="hero-dots">
        {slides.map((slide, i) => (
          <button key={slide.src} type="button" aria-label={`Show slide ${i + 1}`} aria-current={i === index} className={`hero-dot${i === index ? " is-active" : ""}`} onClick={() => goTo(i)} />
        ))}
      </div>
    </div>
  );
}
