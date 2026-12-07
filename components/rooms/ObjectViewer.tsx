"use client";
import { Suspense, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Canvas } from "@react-three/fiber";
import { Bounds, Center, ContactShadows, OrbitControls, useProgress } from "@react-three/drei";
import { WORK_MODELS } from "./RoomScene";

function Loading() {
  const { progress, active } = useProgress();
  if (!active) return null;
  return <div className="viewer-loading mono">Loading {Math.round(progress)}%</div>;
}

/** One work's 3D object, on its own, in a full-screen dialog: drag to turn it, scroll or pinch to zoom. */
export default function ObjectViewer({ slug, title, onClose }: { slug: string; title: string; onClose: () => void }) {
  const Model = WORK_MODELS[slug];
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.documentElement.classList.add("viewer-open");
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("viewer-open");
      before?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div className="viewer" role="dialog" aria-modal="true" aria-label={`${title} in 3D`}>
      <div className="viewer-bar mono">
        <span><strong>{title}</strong> <span className="muted">— drag to turn, scroll to zoom</span></span>
        <button ref={close} type="button" onClick={onClose}>Close ✕</button>
      </div>
      <div className="viewer-stage">
        {Model ? (
          <>
            <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 40, 120], fov: 30, near: 0.5, far: 8000 }} gl={{ antialias: true }}>
              <color attach="background" args={["#f4f3f1"]} />
              <ambientLight intensity={1.1} color="#fff8ef" />
              <hemisphereLight args={["#fffaf2", "#a89f92", 1.1]} />
              <directionalLight position={[60, 120, 90]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
              <directionalLight position={[-80, 40, -60]} intensity={0.6} />
              <Suspense fallback={null}>
                <Bounds fit clip observe margin={0.95}>
                  <Center top>
                    <Model />
                  </Center>
                </Bounds>
                <ContactShadows position={[0, -0.01, 0]} opacity={0.35} scale={400} blur={2.4} far={120} />
              </Suspense>
              <OrbitControls makeDefault enableDamping minPolarAngle={0} maxPolarAngle={Math.PI / 2 - 0.05} />
            </Canvas>
            <Loading />
          </>
        ) : (
          <p className="viewer-empty mono">No 3D model for this work yet.</p>
        )}
      </div>
    </div>,
    document.body,
  );
}
