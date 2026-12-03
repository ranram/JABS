import {
  useEffect,
  useLayoutEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
  type RefObject,
  type KeyboardEvent,
  type PointerEvent
} from 'react';
import { clampMediaTransform, toggleMediaFlip, sameMediaTransform, type MediaTransform } from '@shared/mediaPlacement';
import { mediaCanvasSelector, mediaOffsetHeightRatio, mediaOffsetWidthRatio } from '../mediaTransformCss';
import { dragGeometry, dragGeometryChanged, useDragInterruption, type DragGeometry } from '../useDragInterruption';

type DragStartEvent = Pick<PointerEvent, 'button' | 'pointerId' | 'clientX' | 'clientY' | 'preventDefault'>;
export type MediaImageControls = {
  flush(): MediaTransform;
  preview(transform: MediaTransform): void;
  startDrag(event: DragStartEvent): void;
};
type MediaElement = HTMLElement | SVGElement;
type Options<T extends MediaElement> = {
  elementRef: RefObject<T | null>;
  controlsRef?: Ref<MediaImageControls>;
  transform: MediaTransform;
  selected: boolean;
  onSelect(): void;
  onChange(transform: MediaTransform): void;
  preview(transform: MediaTransform): void;
  dragSize?(element: T): { width: number; height: number };
  interactionKey?: unknown;
  clampTransform?(transform: MediaTransform): MediaTransform;
  zoomAroundCenter?: boolean;
};

export function useMediaAdjustment<T extends MediaElement>(options: Options<T>) {
  const { elementRef, controlsRef, transform, selected } = options;
  const latest = useRef(options);
  latest.current = options;
  const liveTransform = useRef(transform);
  const lastSubmittedTransform = useRef(transform);
  const pendingTransform = useRef<MediaTransform | undefined>(undefined);
  const saveTimer = useRef<number | undefined>(undefined);
  const drag = useRef<
    | {
        pointer: number;
        x: number;
        y: number;
        width: number;
        height: number;
        geometry: DragGeometry;
        start: MediaTransform;
      }
    | undefined
  >(undefined);
  const [dragging, setDragging] = useState(false);

  function flush() {
    if (saveTimer.current !== undefined) window.clearTimeout(saveTimer.current);
    saveTimer.current = undefined;
    const next = pendingTransform.current;
    pendingTransform.current = undefined;
    if (next) {
      lastSubmittedTransform.current = next;
      latest.current.onChange(next);
    }
    return liveTransform.current;
  }
  function cancel() {
    if (saveTimer.current !== undefined) window.clearTimeout(saveTimer.current);
    saveTimer.current = undefined;
    pendingTransform.current = undefined;
    const pointer = drag.current?.pointer;
    drag.current = undefined;
    const element = elementRef.current;
    if (pointer !== undefined && element?.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
    setDragging(false);
  }
  function finishDrag() {
    const pointer = drag.current?.pointer;
    drag.current = undefined;
    flush();
    setDragging(false);
    const element = elementRef.current;
    if (pointer !== undefined && element?.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
  }
  useDragInterruption(finishDrag);
  useImperativeHandle(controlsRef, () => ({ flush, preview, startDrag }), []);
  useEffect(() => {
    if (selected) elementRef.current?.focus({ preventScroll: true });
  }, [elementRef, selected]);
  useLayoutEffect(() => {
    // An earlier save can finish while the user is still moving or resizing the image.
    if (pendingTransform.current && sameMediaTransform(lastSubmittedTransform.current, transform)) return;
    if (!sameMediaTransform(liveTransform.current, transform)) cancel();
    liveTransform.current = transform;
    lastSubmittedTransform.current = transform;
    latest.current.preview(transform);
  }, [transform]);
  useLayoutEffect(() => {
    cancel();
    liveTransform.current = latest.current.transform;
    lastSubmittedTransform.current = liveTransform.current;
    latest.current.preview(liveTransform.current);
  }, [options.interactionKey]);
  useEffect(() => {
    const element = elementRef.current;
    return () => {
      if (saveTimer.current !== undefined) window.clearTimeout(saveTimer.current);
      pendingTransform.current = undefined;
      const pointer = drag.current?.pointer;
      drag.current = undefined;
      if (pointer !== undefined && element?.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
    };
  }, [elementRef]);

  function preview(next: MediaTransform) {
    liveTransform.current = (latest.current.clampTransform ?? clampMediaTransform)(next);
    pendingTransform.current = liveTransform.current;
    latest.current.preview(liveTransform.current);
    if (saveTimer.current !== undefined) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(flush, 90);
  }
  function finish(event: PointerEvent<T>) {
    if (drag.current?.pointer !== event.pointerId) return;
    finishDrag();
  }
  function zoomOffsets(element: T, current: MediaTransform, ratio: number) {
    const frame = element.closest('.top8-media-frame, .top8-primary-art');
    if (!frame) return { x: current.x, y: current.y };
    const style = getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    const visible = frame.getBoundingClientRect();
    if (!style.transform.startsWith('matrix') || !bounds.width || !bounds.height || !visible.width || !visible.height) {
      return { x: current.x * ratio, y: current.y * ratio };
    }
    const matrix = new DOMMatrixReadOnly(style.transform);
    const [originX, originY] = style.transformOrigin.split(' ').map(Number.parseFloat);
    // The artwork's transform origin can sit away from the frame center. Account for that gap when scaling.
    const pivotX = bounds.left + bounds.width / 2 - matrix.a * (bounds.width / (2 * Math.abs(matrix.a)) - originX);
    const pivotY = bounds.top + bounds.height / 2 - matrix.d * (bounds.height / (2 * Math.abs(matrix.d)) - originY);
    const stageWidth = element.closest('.top8-canvas')?.getBoundingClientRect().width ?? visible.width;
    const size = latest.current.dragSize?.(element) ?? {
      width: stageWidth * mediaOffsetWidthRatio,
      height: stageWidth * mediaOffsetHeightRatio
    };
    return {
      x: current.x + (ratio - 1) * (pivotX - visible.left - visible.width / 2) / Math.max(1, size.width),
      y: current.y + (ratio - 1) * (pivotY - visible.top - visible.height / 2) / Math.max(1, size.height)
    };
  }
  function startDrag(event: DragStartEvent) {
    const element = elementRef.current;
    if (!element || event.button !== 0 || drag.current || element.closest('fieldset[disabled]')) return;
    latest.current.onSelect();
    element.focus({ preventScroll: true });
    element.setPointerCapture(event.pointerId);
    const canvas = element.closest(mediaCanvasSelector);
    const width = Math.max(1, canvas?.getBoundingClientRect().width ?? 1);
    const size = latest.current.dragSize?.(element) ?? {
      width: width * mediaOffsetWidthRatio,
      height: width * mediaOffsetHeightRatio
    };
    drag.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width: Math.max(1, size.width),
      height: Math.max(1, size.height),
      geometry: dragGeometry(element),
      start: liveTransform.current
    };
    setDragging(true);
    event.preventDefault();
  }
  return {
    dragging,
    onFocus: options.onSelect,
    onBlur: finishDrag,
    onPointerDown: startDrag,
    onPointerMove(event: PointerEvent<T>) {
      const current = drag.current;
      if (!current || current.pointer !== event.pointerId) return;
      if (dragGeometryChanged(event.currentTarget, current.geometry)) {
        finishDrag();
        return;
      }
      preview({
        ...current.start,
        x: current.start.x + (event.clientX - current.x) / current.width,
        y: current.start.y + (event.clientY - current.y) / current.height
      });
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onLostPointerCapture: finish,
    onKeyDown(event: KeyboardEvent<T>) {
      if (
        drag.current ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.currentTarget.closest('fieldset[disabled]')
      )
        return;
      const movement = event.shiftKey ? 0.05 : 0.012;
      const scale = event.shiftKey ? 0.1 : 0.04;
      const current = liveTransform.current;
      let next: MediaTransform | undefined;
      if (event.key === 'ArrowLeft') next = { ...current, x: current.x - movement };
      if (event.key === 'ArrowRight') next = { ...current, x: current.x + movement };
      if (event.key === 'ArrowUp') next = { ...current, y: current.y - movement };
      if (event.key === 'ArrowDown') next = { ...current, y: current.y + movement };
      if (event.key === '+' || event.key === '=' || event.key === '-' || event.key === '_') {
        const increment = event.key === '+' || event.key === '=' ? scale : -scale;
        const resized = (latest.current.clampTransform ?? clampMediaTransform)({ ...current, scale: current.scale + increment });
        next = latest.current.zoomAroundCenter
          ? { ...resized, ...zoomOffsets(event.currentTarget, current, resized.scale / current.scale) }
          : resized;
      }
      if (event.key.toLowerCase() === 'f') next = toggleMediaFlip(current);
      if (!next) return;
      event.preventDefault();
      preview(next);
      // Save a tap immediately; held keys update the image until release or a pause.
      if (!event.repeat) flush();
    },
    onKeyUp(event: KeyboardEvent<T>) {
      if (!drag.current && /^(Arrow(Left|Right|Up|Down)|[+=\-_fF])$/.test(event.key)) flush();
    }
  };
}
