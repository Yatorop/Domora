"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-[2rem] bg-accent-soft text-accent/40">
        <Home className="size-16" strokeWidth={1.25} aria-hidden="true" />
      </div>
    );
  }

  const go = (d: number) => setIndex((i) => (i + d + images.length) % images.length);

  return (
    <div
      tabIndex={0}
      role="group"
      aria-roledescription="Галерея"
      aria-label={`Фотографії: ${title}`}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      className="rounded-[2rem] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[2rem] bg-accent-soft">
        <Image
          key={images[index]}
          src={images[index]}
          alt={`${title}, фото ${index + 1} з ${images.length}`}
          fill
          priority={index === 0}
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="object-cover"
        />
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Попереднє фото" className="absolute left-4 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 backdrop-blur transition-transform hover:scale-105">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Наступне фото" className="absolute right-4 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 backdrop-blur transition-transform hover:scale-105">
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute bottom-4 right-4 rounded-full bg-black/55 px-3 py-1 text-xs text-white">
              {index + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <li key={src} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Показати фото ${i + 1}`}
                aria-current={i === index}
                className={cn("relative block h-16 w-24 overflow-hidden rounded-xl transition-opacity", i === index ? "ring-2 ring-accent" : "opacity-60 hover:opacity-100")}
              >
                <Image src={src} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
