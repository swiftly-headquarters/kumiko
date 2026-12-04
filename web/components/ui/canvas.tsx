"use client"

import {
  createContext,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
} from "react"
import { motion, useReducedMotion } from "motion/react"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { Maximize, Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { withAnimated } from "@/lib/motion"
import { Button } from "@/components/ui/button"

type Box = { x: number; y: number; w: number; h: number }
type View = { x: number; y: number; k: number }

const MIN_ZOOM = 0.25
const MAX_ZOOM = 2
const GRID = 20 // dot spacing in px at 100% zoom
const FIT_PADDING = 48
// A press on these belongs to the node's own content, not to a drag.
const INTERACTIVE = "a,button,input,textarea,select,[data-no-drag]"

const clamp = (v: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v))

const CanvasContext = createContext<{
  zoom: number
  nodes: Record<string, Box>
  patch: (id: string, box: Partial<Box> | null) => void
} | null>(null)

function useCanvas() {
  const ctx = use(CanvasContext)
  if (!ctx) throw new Error("CanvasNode and CanvasEdge go inside <Canvas>.")
  return ctx
}

function CanvasBase({
  controls = true,
  zoomOnScroll = false,
  className,
  children,
  ...props
}: ComponentProps<"div"> & {
  controls?: boolean
  zoomOnScroll?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const pan = useRef<{ px: number; py: number; x: number; y: number } | null>(
    null
  )
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 })
  const [nodes, setNodes] = useState<Record<string, Box>>({})

  const patch = (id: string, box: Partial<Box> | null) =>
    setNodes((prev) => {
      if (!box)
        return Object.fromEntries(
          Object.entries(prev).filter(([k]) => k !== id)
        )
      return { ...prev, [id]: { ...prev[id], ...box } }
    })

  // Zoom keeping the point (cx, cy), in canvas pixels, fixed on screen.
  const zoomAt = (cx: number, cy: number, factor: number) =>
    setView((v) => {
      const k = clamp(v.k * factor)
      const r = k / v.k
      return { k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r }
    })

  const zoomBy = (factor: number) => {
    const el = ref.current
    if (el) zoomAt(el.clientWidth / 2, el.clientHeight / 2, factor)
  }

  const fit = () => {
    const el = ref.current
    const boxes = Object.values(nodes).filter((b) => b.w)
    if (!el || !boxes.length) return
    const x1 = Math.min(...boxes.map((b) => b.x))
    const y1 = Math.min(...boxes.map((b) => b.y))
    const x2 = Math.max(...boxes.map((b) => b.x + b.w))
    const y2 = Math.max(...boxes.map((b) => b.y + b.h))
    const k = clamp(
      Math.min(
        (el.clientWidth - FIT_PADDING * 2) / (x2 - x1),
        (el.clientHeight - FIT_PADDING * 2) / (y2 - y1)
      )
    )
    setView({
      k,
      x: (el.clientWidth - (x2 - x1) * k) / 2 - x1 * k,
      y: (el.clientHeight - (y2 - y1) * k) / 2 - y1 * k,
    })
  }

  // React registers wheel listeners as passive, so this one is native.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!zoomOnScroll && !e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.002))
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [zoomOnScroll])

  // Nodes and controls stop their pointerdown, so a press that reaches here is on the background.
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pan.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const p = pan.current
    if (p)
      setView((v) => ({
        ...v,
        x: p.x + e.clientX - p.px,
        y: p.y + e.clientY - p.py,
      }))
  }
  const endPan = () => (pan.current = null)

  return (
    <CanvasContext value={{ zoom: view.k, nodes, patch }}>
      <div
        ref={ref}
        data-slot="canvas"
        className={cn(
          "relative h-112 w-full cursor-grab touch-none overflow-hidden rounded-xl border bg-background select-none active:cursor-grabbing",
          className
        )}
        style={{
          backgroundImage:
            "radial-gradient(circle, color-mix(in oklab, var(--muted-foreground) 35%, transparent) 1px, transparent 1px)",
          backgroundSize: `${GRID * view.k}px ${GRID * view.k}px`,
          backgroundPosition: `${view.x}px ${view.y}px`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        {...props}
      >
        <div
          data-slot="canvas-viewport"
          className="absolute top-0 left-0 origin-top-left"
          style={{
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
          }}
        >
          {children}
        </div>
        {controls && (
          <div
            data-slot="canvas-controls"
            className="absolute bottom-3 left-3 flex cursor-default items-center gap-0.5 rounded-lg border bg-card p-1 text-card-foreground shadow-xs"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Zoom out"
              onClick={() => zoomBy(1 / 1.25)}
            >
              <Minus />
            </Button>
            <span className="w-11 text-center text-xs text-muted-foreground tabular-nums">
              {Math.round(view.k * 100)}%
            </span>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Zoom in"
              onClick={() => zoomBy(1.25)}
            >
              <Plus />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Fit to view"
              onClick={fit}
            >
              <Maximize />
            </Button>
          </div>
        )}
      </div>
    </CanvasContext>
  )
}

// `x` and `y` are the starting position; after that the canvas owns it
// (shortcut: no controlled position, add one when state must live in the parent).
function CanvasNode({
  id,
  x = 0,
  y = 0,
  draggable = true,
  onMove,
  className,
  render,
  ...props
}: useRender.ComponentProps<"div"> & {
  id: string
  x?: number
  y?: number
  draggable?: boolean
  onMove?: (position: { x: number; y: number }) => void
}) {
  const { zoom, nodes, patch } = useCanvas()
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(
    null
  )
  const [dragging, setDragging] = useState(false)
  const pos = nodes[id] ?? { x, y }

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const size = () => ({ w: el.offsetWidth, h: el.offsetHeight })
    patch(id, { x, y, ...size() })
    const ro = new ResizeObserver(() => patch(id, size()))
    ro.observe(el)
    return () => {
      ro.disconnect()
      patch(id, null)
    }
    // Only the first x/y count, see above.
  }, [id])

  return useRender({
    defaultTagName: "div",
    ref,
    props: mergeProps<"div">(
      {
        "data-slot": "canvas-node",
        "data-dragging": dragging ? "" : undefined,
        className: cn(
          "absolute top-0 left-0",
          draggable && "cursor-grab active:cursor-grabbing",
          dragging && "z-10",
          // A custom `render` owns the whole look.
          !render &&
            "rounded-lg border bg-card px-3 py-2 text-sm text-card-foreground shadow-xs",
          className
        ),
        style: { transform: `translate(${pos.x}px, ${pos.y}px)` },
        onPointerDown(e: PointerEvent<HTMLDivElement>) {
          if (e.button !== 0) return
          // Content presses must not start a canvas pan either.
          if ((e.target as Element).closest(INTERACTIVE))
            return e.stopPropagation()
          if (!draggable) return
          e.stopPropagation()
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { px: e.clientX, py: e.clientY, x: pos.x, y: pos.y }
          setDragging(true)
        },
        onPointerMove(e: PointerEvent<HTMLDivElement>) {
          const d = drag.current
          if (d)
            patch(id, {
              x: d.x + (e.clientX - d.px) / zoom,
              y: d.y + (e.clientY - d.py) / zoom,
            })
        },
        onPointerUp() {
          if (!drag.current) return
          drag.current = null
          setDragging(false)
          onMove?.({ x: pos.x, y: pos.y })
        },
        onPointerCancel() {
          drag.current = null
          setDragging(false)
        },
      } as ComponentProps<"div">,
      props
    ),
    render,
  })
}

// Leaves `a` and enters `b` on the sides facing each other, so the line
// re-routes as nodes move. The curve leaves and enters each side square.
function edgePath(a: Box, b: Box) {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2)
  const dy = b.y + b.h / 2 - (a.y + a.h / 2)
  const sx = dx < 0 ? -1 : 1
  const sy = dy < 0 ? -1 : 1
  const horizontal = Math.abs(dx) >= Math.abs(dy)
  const p1 = horizontal
    ? { x: sx > 0 ? a.x + a.w : a.x, y: a.y + a.h / 2 }
    : { x: a.x + a.w / 2, y: sy > 0 ? a.y + a.h : a.y }
  const p2 = horizontal
    ? { x: sx > 0 ? b.x : b.x + b.w, y: b.y + b.h / 2 }
    : { x: b.x + b.w / 2, y: sy > 0 ? b.y : b.y + b.h }
  const bend = Math.max(48, Math.hypot(p2.x - p1.x, p2.y - p1.y) / 2)
  const c1 = horizontal
    ? { x: p1.x + sx * bend, y: p1.y }
    : { x: p1.x, y: p1.y + sy * bend }
  const c2 = horizontal
    ? { x: p2.x - sx * bend, y: p2.y }
    : { x: p2.x, y: p2.y - sy * bend }
  return `M ${p1.x} ${p1.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`
}

function CanvasEdge({
  from,
  to,
  animated = false,
  arrows = false,
  className,
}: {
  from: string
  to: string
  animated?: boolean
  arrows?: boolean
  className?: string
}) {
  const { nodes } = useCanvas()
  const reduce = useReducedMotion()
  const marker = useId()
  const a = nodes[from]
  const b = nodes[to]
  if (!a?.w || !b?.w) return null

  return (
    <svg
      aria-hidden
      data-slot="canvas-edge"
      className={cn(
        "pointer-events-none absolute top-0 left-0 -z-10 size-px overflow-visible text-muted-foreground/50",
        className
      )}
    >
      {arrows && (
        <defs>
          <marker
            id={marker}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
            markerUnits="userSpaceOnUse"
          >
            <path
              d="M1 1 L7 4 L1 7 Z"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </marker>
        </defs>
      )}
      <motion.path
        d={edgePath(a, b)}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeDasharray={animated ? "5 5" : undefined}
        markerEnd={arrows ? `url(#${marker})` : undefined}
        animate={
          animated && !reduce ? { strokeDashoffset: [0, -10] } : undefined
        }
        transition={{ duration: 0.6, ease: "linear", repeat: Infinity }}
      />
    </svg>
  )
}

const Canvas = withAnimated(CanvasBase)

export { Canvas, CanvasNode, CanvasEdge }
