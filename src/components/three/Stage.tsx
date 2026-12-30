"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useStage } from "@/store/stage";
import { Component, useEffect, useState, type ReactNode } from "react";

const Scene = dynamic(() => import("./Scene"), { ssr: false });

function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** The fixed 3D layer behind the page, with a still picture for devices that cannot draw it. */
export function Stage() {
  const mode = useStage((s) => s.drawing);
  const setMode = useStage((s) => s.setDrawing);
  const [drawn, setDrawn] = useState(false);
  const [ready, setReady] = useState(false);
  const begin = () => {
    setDrawn(true);
    setTimeout(() => setReady(true), 800);
  };
  const fail = () => {
    setMode("still");
    setReady(false);
  };

  useEffect(() => {
    // Capability can only be known in the browser, after hydration.
    // The page itself comes first: the scene starts once the browser is free.
    const start = () => setMode(hasWebGL() ? "3d" : "still");
    if (!window.requestIdleCallback) {
      const t = setTimeout(start, 300);
      return () => clearTimeout(t);
    }
    const id = requestIdleCallback(start, { timeout: 1500 });
    return () => cancelIdleCallback(id);
  }, [setMode]);

  return (
    <div className="stage fixed inset-0 z-0 h-lvh bg-obsidian" aria-hidden>
      {/* A picture of the same scene, shown until the real one has been drawn. */}
      {!ready && (
        <>
          <Image src="/assets/scene/poster-wide.webp" alt="" fill preload={false} sizes="100vw" className="hidden object-cover wide:block" />
          <Image src="/assets/scene/poster-tall.webp" alt="" fill sizes="100vw" className="object-cover object-bottom wide:hidden" />
        </>
      )}
      {mode === "3d" && (
        <div className="relative h-full transition-opacity duration-700" style={{ opacity: drawn ? 1 : 0 }}>
          <Guard onError={fail}>
            <Scene onReady={begin} onLost={fail} />
          </Guard>
        </div>
      )}
    </div>
  );
}
