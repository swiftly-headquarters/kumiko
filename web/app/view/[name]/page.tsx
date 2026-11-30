import { useParams } from "react-router"

import { NotFound } from "@/components/docs/boundary"
import { getBlock } from "@/lib/docs/blocks"

export default function Page() {
  const block = getBlock(useParams().name ?? "")
  return block ? <block.Component /> : <NotFound />
}
