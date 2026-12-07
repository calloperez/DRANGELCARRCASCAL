"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Eraser } from "lucide-react";

export type SignaturePadHandle = { isEmpty: () => boolean; toDataURL: () => string; clear: () => void };

/** Firma con el dedo, lápiz o mouse. Exporta PNG con fondo blanco. */
export const SignaturePad = forwardRef<SignaturePadHandle, { label: string; onChange?: (empty: boolean) => void }>(function SignaturePad(
  { label, onChange },
  ref,
) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const [empty, setEmpty] = useState(true);

  const setup = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    c.width = r.width * dpr;
    c.height = r.height * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, r.width, r.height);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0b1626";
  }, []);

  useEffect(() => {
    setup();
  }, [setup]);

  const clear = () => {
    setup();
    setEmpty(true);
    onChange?.(true);
  };

  useImperativeHandle(ref, () => ({
    isEmpty: () => empty,
    toDataURL: () => canvas.current!.toDataURL("image/png"),
    clear,
  }));

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-medium text-graphite">{label}</span>
        <button type="button" onClick={clear} className="inline-flex items-center gap-1 text-[12px] text-stone hover:text-ink">
          <Eraser className="size-3.5" /> Borrar
        </button>
      </div>
      <canvas
        ref={canvas}
        aria-label={label}
        className="mt-1.5 h-36 w-full touch-none rounded-lg border border-line bg-white"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = true;
          last.current = pos(e);
        }}
        onPointerMove={(e) => {
          if (!drawing.current || !last.current) return;
          const p = pos(e);
          const ctx = canvas.current!.getContext("2d")!;
          ctx.beginPath();
          ctx.moveTo(last.current.x, last.current.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          last.current = p;
          if (empty) {
            setEmpty(false);
            onChange?.(false);
          }
        }}
        onPointerUp={() => {
          drawing.current = false;
          last.current = null;
        }}
        onPointerLeave={() => {
          drawing.current = false;
          last.current = null;
        }}
      />
      <span className="mt-1 block text-[11.5px] text-stone">Firme dentro del recuadro</span>
    </div>
  );
});
