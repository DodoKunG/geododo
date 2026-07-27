"use client";

import { useEffect, useRef } from "react";
import "@photo-sphere-viewer/core/index.css";
import type { Viewer } from "@photo-sphere-viewer/core";

/**
 * Wraps @photo-sphere-viewer/core to render a look-around-able 360 panorama.
 * The library touches the DOM at construction time, so the Viewer class is
 * imported dynamically inside the effect (client-only, never during SSR).
 */
export function PanoramaViewer({ panoramaUrl, heading = 0 }: { panoramaUrl: string; heading?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);

  useEffect(() => {
    let disposed = false;

    (async () => {
      const { Viewer } = await import("@photo-sphere-viewer/core");
      if (disposed || !containerRef.current) return;

      viewerRef.current = new Viewer({
        container: containerRef.current,
        panorama: panoramaUrl,
        defaultYaw: `${heading}deg`,
        navbar: ["zoom", "fullscreen"],
        loadingTxt: "Loading panorama…",
      });
    })();

    return () => {
      disposed = true;
      viewerRef.current?.destroy();
      viewerRef.current = null;
    };
  }, [panoramaUrl, heading]);

  return <div ref={containerRef} className="h-full w-full bg-black" />;
}
