// title: Flow
// note: Drag a node to move it, drag the background to pan, and hold Ctrl or ⌘ while scrolling to zoom. Edges follow the nodes.

"use client"

import { Canvas, CanvasEdge, CanvasNode } from "@/components/ui/canvas"

export default function Demo() {
  return (
    <Canvas>
      <CanvasEdge from="user" to="laptop" />
      <CanvasEdge from="user" to="server" />
      <CanvasEdge
        from="laptop"
        to="policy"
        animated
        className="text-emerald-500"
      />
      <CanvasEdge
        from="server"
        to="policy"
        animated
        className="text-emerald-500"
      />
      <CanvasEdge
        from="policy"
        to="group"
        animated
        className="text-emerald-500"
      />

      <CanvasNode id="user" x={24} y={150} className="w-44">
        <p className="font-medium">Ada Lovelace</p>
        <p className="text-xs text-muted-foreground">ada@example.com</p>
      </CanvasNode>
      <CanvasNode id="laptop" x={230} y={90} className="w-40">
        <p className="font-medium">laptop</p>
        <p className="text-xs text-muted-foreground">100.64.0.12</p>
      </CanvasNode>
      <CanvasNode id="server" x={230} y={210} className="w-40">
        <p className="font-medium">build-server</p>
        <p className="text-xs text-muted-foreground">100.64.0.31</p>
      </CanvasNode>
      <CanvasNode
        id="policy"
        x={430}
        y={160}
        className="rounded-full px-3 py-1 text-xs"
      >
        Default
      </CanvasNode>
      <CanvasNode id="group" x={540} y={150} className="w-28">
        <p className="font-medium">All</p>
        <p className="text-xs text-muted-foreground">2 peers</p>
      </CanvasNode>
    </Canvas>
  )
}
