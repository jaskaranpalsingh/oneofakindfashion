"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Google Maps iframe embed.
 * Never gate visibility on iframe onLoad alone — that event is often missed
 * (cached loads / cross-origin), which left users stuck on “Loading map…”.
 */
export function StoreMap({
  title,
  embedUrl,
  directionsUrl,
  className,
}: {
  title: string;
  embedUrl: string;
  directionsUrl: string;
  className?: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const origins = [
      "https://www.google.com",
      "https://maps.google.com",
      "https://maps.gstatic.com",
    ];
    const links: HTMLLinkElement[] = [];
    for (const href of origins) {
      const pre = document.createElement("link");
      pre.rel = "preconnect";
      pre.href = href;
      pre.crossOrigin = "anonymous";
      document.head.appendChild(pre);
      links.push(pre);
    }
    return () => {
      for (const link of links) link.remove();
    };
  }, []);

  useEffect(() => {
    setShowHint(true);
    // Brief overlay only — always reveal the iframe whether or not onLoad fires.
    const hide = window.setTimeout(() => setShowHint(false), 900);
    return () => window.clearTimeout(hide);
  }, [embedUrl]);

  return (
    <div className={cn("w-full", className)}>
      <div
        className="relative overflow-hidden rounded-[8px] border border-[#E4DDD1] bg-[#E8E2D8]"
        style={{ minHeight: 300 }}
      >
        {showHint ? (
          <div
            className="pointer-events-none absolute inset-0 z-[1] flex flex-col items-center justify-center gap-3 bg-[#E8E2D8]/90 px-6 text-center transition-opacity duration-300"
            aria-hidden
          >
            <MapPin
              className="h-7 w-7 text-[#003F2D]/70"
              strokeWidth={1.4}
            />
            <p className="text-[13px] text-[#003F2D]/80">Loading map…</p>
          </div>
        ) : null}

        <iframe
          ref={iframeRef}
          key={embedUrl}
          title={title}
          src={embedUrl}
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          onLoad={() => setShowHint(false)}
          className="relative z-0 h-[300px] w-full border-0 sm:h-[380px] lg:h-[430px]"
        />
      </div>

      <p className="mt-3 text-[12px] text-[#687170]">
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#003F2D] underline-offset-4 transition hover:underline"
        >
          Open in Google Maps
        </a>
      </p>
    </div>
  );
}
