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
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Capability can only be known in the browser, after hydration.
    setMode(hasWebGL() ? "3d" : "still");
  }, [setMode]);

  return (
    <div className="fixed inset-0 z-0 h-lvh bg-obsidian" aria-hidden>
      {mode === "still" && (
        <>
          <Image src="/assets/scene/still-wide.webp" alt="" fill sizes="100vw" className="hidden object-cover wide:block" />
          <Image src="/assets/scene/still-tall.webp" alt="" fill sizes="100vw" className="object-cover object-bottom wide:hidden" />
        </>
      )}
      {mode === "3d" && (
        <div className="h-full transition-opacity duration-[1400ms]" style={{ opacity: ready ? 1 : 0 }}>
          <Guard onError={() => setMode("still")}>
            <Scene onReady={() => setReady(true)} onLost={() => setMode("still")} />
          </Guard>
        </div>
      )}
    </div>
  );
}
