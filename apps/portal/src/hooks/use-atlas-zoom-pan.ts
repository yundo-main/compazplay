"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  RefObject,
  WheelEvent as ReactWheelEvent,
} from "react";

export interface AtlasPanOffset {
  x: number;
  y: number;
}

export interface UseAtlasZoomPanOptions {
  minZoom?: number;
  maxZoom?: number;
  wheelFactor?: number;
  doubleClickZoom?: number;
  doubleClickResetThreshold?: number;
  dragThreshold?: number;
}

export interface AtlasZoomPanHandlers {
  onWheel: (e: ReactWheelEvent<HTMLElement>) => void;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void;
  onDoubleClick: (e: ReactMouseEvent<HTMLElement>) => void;
}

export interface UseAtlasZoomPanResult {
  viewportRef: RefObject<HTMLElement | null>;
  zoom: number;
  pan: AtlasPanOffset;
  isPanning: boolean;
  clampPan: (x: number, y: number, targetZoom: number) => AtlasPanOffset;
  applyZoom: (
    nextRawZoom: number,
    focalClientX?: number,
    focalClientY?: number,
  ) => void;
  resetView: () => void;
  focusPoint: (pctX: number, pctY: number, targetZoom: number) => void;
  wasDragged: () => boolean;
  handlers: AtlasZoomPanHandlers;
}

export function useAtlasZoomPan(
  options: UseAtlasZoomPanOptions = {},
): UseAtlasZoomPanResult {
  const {
    minZoom = 1,
    maxZoom = 2.5,
    wheelFactor = 1.15,
    doubleClickZoom = 1.75,
    doubleClickResetThreshold = 1.15,
    dragThreshold = 5,
  } = options;

  const [zoom, setZoom] = useState(minZoom);
  const [pan, setPan] = useState<AtlasPanOffset>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const viewportRef = useRef<HTMLElement | null>(null);
  const panDragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
  });

  const clampPan = useCallback(
    (x: number, y: number, targetZoom: number): AtlasPanOffset => {
      if (targetZoom <= minZoom) return { x: 0, y: 0 };
      const rect = viewportRef.current?.getBoundingClientRect();
      const w = rect?.width ?? 1280;
      const h = rect?.height ?? 800;
      const maxX = (w * (targetZoom - 1)) / 2;
      const maxY = (h * (targetZoom - 1)) / 2;
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
      };
    },
    [minZoom],
  );

  const applyZoom = useCallback(
    (nextRawZoom: number, focalClientX?: number, focalClientY?: number) => {
      const nextZoom =
        Math.round(Math.max(minZoom, Math.min(maxZoom, nextRawZoom)) * 100) /
        100;
      setZoom((prevZoom) => {
        if (nextZoom <= minZoom) {
          setPan({ x: 0, y: 0 });
          return minZoom;
        }
        const rect = viewportRef.current?.getBoundingClientRect();
        if (rect && focalClientX !== undefined && focalClientY !== undefined) {
          const cx = focalClientX - rect.left - rect.width / 2;
          const cy = focalClientY - rect.top - rect.height / 2;
          setPan((prevPan) => {
            const nx = cx - ((cx - prevPan.x) / prevZoom) * nextZoom;
            const ny = cy - ((cy - prevPan.y) / prevZoom) * nextZoom;
            return clampPan(nx, ny, nextZoom);
          });
        } else {
          setPan((prevPan) => {
            const ratio = nextZoom / prevZoom;
            return clampPan(prevPan.x * ratio, prevPan.y * ratio, nextZoom);
          });
        }
        return nextZoom;
      });
    },
    [clampPan, maxZoom, minZoom],
  );

  const resetView = useCallback(() => {
    setZoom(minZoom);
    setPan({ x: 0, y: 0 });
  }, [minZoom]);

  const focusPoint = useCallback(
    (pctX: number, pctY: number, targetZoom: number) => {
      if (targetZoom <= minZoom + 0.01) {
        setZoom(minZoom);
        setPan({ x: 0, y: 0 });
        return;
      }
      const rect = viewportRef.current?.getBoundingClientRect();
      const w = rect?.width ?? 1280;
      const h = rect?.height ?? 800;
      const clampedZoom = Math.max(
        minZoom,
        Math.min(maxZoom, Number(targetZoom.toFixed(2))),
      );
      const rawX = ((50 - pctX) / 100) * w * clampedZoom;
      const rawY = ((50 - pctY) / 100) * h * clampedZoom;
      setZoom(clampedZoom);
      setPan(clampPan(rawX, rawY, clampedZoom));
    },
    [clampPan, maxZoom, minZoom],
  );

  const wasDragged = useCallback(() => panDragRef.current.moved, []);

  const handleWheel = useCallback(
    (e: ReactWheelEvent<HTMLElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? wheelFactor : 1 / wheelFactor;
      applyZoom(zoom * factor, e.clientX, e.clientY);
    },
    [applyZoom, wheelFactor, zoom],
  );

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0 || zoom <= minZoom) return;
      panDragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
        moved: false,
      };
    },
    [minZoom, pan.x, pan.y, zoom],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!panDragRef.current.active) return;
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      if (!panDragRef.current.moved) {
        if (Math.hypot(dx, dy) <= dragThreshold) return;
        panDragRef.current.moved = true;
        setIsPanning(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      setPan(
        clampPan(
          panDragRef.current.origX + dx,
          panDragRef.current.origY + dy,
          zoom,
        ),
      );
    },
    [clampPan, dragThreshold, zoom],
  );

  const handlePointerUp = useCallback((e: ReactPointerEvent<HTMLElement>) => {
    if (!panDragRef.current.active) return;
    panDragRef.current.active = false;
    setIsPanning(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    window.setTimeout(() => {
      panDragRef.current.moved = false;
    }, 0);
  }, []);

  const handleDoubleClick = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest("button")) return;
      if (zoom > doubleClickResetThreshold) {
        resetView();
      } else {
        applyZoom(doubleClickZoom, e.clientX, e.clientY);
      }
    },
    [applyZoom, doubleClickResetThreshold, doubleClickZoom, resetView, zoom],
  );

  const handlers = useMemo<AtlasZoomPanHandlers>(
    () => ({
      onWheel: handleWheel,
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerUp,
      onDoubleClick: handleDoubleClick,
    }),
    [
      handleDoubleClick,
      handlePointerDown,
      handlePointerMove,
      handlePointerUp,
      handleWheel,
    ],
  );

  return {
    viewportRef,
    zoom,
    pan,
    isPanning,
    clampPan,
    applyZoom,
    resetView,
    focusPoint,
    wasDragged,
    handlers,
  };
}
