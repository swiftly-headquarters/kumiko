// title: Locked
// note: Set `draggable={false}` on a node to pin it, and `controls={false}` to hide the zoom controls. Pass `zoomOnScroll` to zoom with the plain scroll wheel.

"use client"

import { Canvas, CanvasEdge, CanvasNode } from "@/components/ui/canvas"

export default function Demo() {
  return (
    <Canvas controls={false} zoomOnScroll>
      <CanvasEdge from="a" to="b" />
      <CanvasNode id="a" x={60} y={120} draggable={false}>
        Pinned
      </CanvasNode>
      <CanvasNode id="b" x={300} y={180}>
        Movable
      </CanvasNode>
    </Canvas>
  )
}
