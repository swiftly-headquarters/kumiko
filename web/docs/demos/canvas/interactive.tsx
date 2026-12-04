// title: Interactive nodes
// note: Buttons, links and inputs inside a node keep working. Add `data-no-drag` to any other element that should not start a drag.

"use client"

import { Button } from "@/components/ui/button"
import { Canvas, CanvasEdge, CanvasNode } from "@/components/ui/canvas"

export default function Demo() {
  return (
    <Canvas>
      <CanvasEdge from="web" to="db" animated arrows />
      <CanvasNode id="web" x={48} y={80} className="w-48 space-y-2">
        <p className="font-medium">web</p>
        <Button size="xs" variant="outline" onClick={() => alert("Restarted")}>
          Restart
        </Button>
      </CanvasNode>
      <CanvasNode id="db" x={340} y={150} className="w-48 space-y-2">
        <p className="font-medium">postgres</p>
        <input
          defaultValue="5432"
          className="w-full rounded-md border bg-background px-2 py-1 text-xs"
        />
      </CanvasNode>
    </Canvas>
  )
}
