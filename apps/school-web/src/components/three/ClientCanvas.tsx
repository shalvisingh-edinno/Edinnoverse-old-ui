'use client';

import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Canvas } from '@react-three/fiber';
import {
  DIY_CANVAS_PERFORMANCE,
  DiyCanvasRuntime,
} from '@/features/diy/shared/simulation/DiyCanvasRuntime';
import {
  getDiyShadowsEnabled,
  resolveDiyCanvasDpr,
} from '@/features/diy/shared/simulation/devicePerformanceTier';

export type ClientCanvasProps = ComponentProps<typeof Canvas> & {
  fallback?: ReactNode;
  containerClassName?: string;
  containerStyle?: CSSProperties;
};

/**
 * Mounts R3F only after the container is in the DOM with non-zero size and
 * wires pointer events to that container (avoids null addEventListener crashes).
 *
 * Once mounted, the WebGL canvas is never torn down on brief layout shifts —
 * only the render loop pauses. Remounting Canvas repeatedly exhausts browser
 * WebGL context limits and causes blink/freeze.
 *
 * DPR / shadows are clamped to the device performance tier so low-spec
 * Chromebooks stay interactive without changing simulation logic.
 */
export function ClientCanvas({
  children,
  fallback = null,
  containerClassName = 'h-full w-full min-h-0 min-w-0',
  containerStyle,
  style,
  frameloop: frameloopProp,
  dpr: dprProp,
  shadows: shadowsProp,
  performance: performanceProp,
  ...canvasProps
}: ClientCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);
  const [eventSource, setEventSource] = useState<HTMLElement | null>(null);
  const [canvasMounted, setCanvasMounted] = useState(false);
  const [renderActive, setRenderActive] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const sync = () => {
      setEventSource(el);
      const { width, height } = el.getBoundingClientRect();
      const sized = width > 0 && height > 8;

      if (sized) {
        if (!mountedRef.current) {
          mountedRef.current = true;
          setCanvasMounted(true);
        }
        setRenderActive(true);
        return;
      }

      if (mountedRef.current) {
        // Pause rendering but keep the single WebGL context alive.
        setRenderActive(false);
      }
    };

    sync();
    requestAnimationFrame(sync);

    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const frameloop =
    frameloopProp ?? (renderActive ? 'always' : 'never');
  const dpr = resolveDiyCanvasDpr(dprProp as number | [number, number] | undefined);
  const shadows =
    shadowsProp === true ? getDiyShadowsEnabled() : shadowsProp;

  return (
    <div
      ref={containerRef}
      className={containerClassName}
      style={containerStyle}
    >
      {canvasMounted && eventSource ? (
        <Canvas
          {...canvasProps}
          dpr={dpr}
          shadows={shadows}
          frameloop={frameloop}
          performance={performanceProp ?? DIY_CANVAS_PERFORMANCE}
          eventSource={eventSource}
          style={{
            width: '100%',
            height: '100%',
            display: renderActive ? 'block' : 'none',
            ...style,
          }}
        >
          <DiyCanvasRuntime />
          {children}
        </Canvas>
      ) : (
        fallback
      )}
    </div>
  );
}
