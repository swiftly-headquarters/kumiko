"use client"

import { useEffect, useState } from "react"
import { useNavigate } from "react-router"

import { DemoRender } from "@/components/docs/demo-render"

const OPEN_POPUP =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [role="tooltip"]'
const OPEN_TRIGGER = '[aria-expanded="true"]'

const PREVIEW_SCALE: Record<string, string> = {
  badge: "scale-125",
  spinner: "scale-150",
  questionnaire: "scale-[0.6]",
}

const PROGRESS_STEPS = [25, 65, 90, 45]

export function CardPreview({ slug, href }: { slug: string; href: string }) {
  const navigate = useNavigate()
  const [live, setLive] = useState(false)
  const [progressStep, setProgressStep] = useState(1)

  useEffect(() => {
    if (slug !== "progress") return
    const id = setInterval(() => {
      setProgressStep((s) => (s + 1) % PROGRESS_STEPS.length)
    }, 1400)
    return () => clearInterval(id)
  }, [slug])

  const demoProps =
    slug === "progress" ? { value: PROGRESS_STEPS[progressStep] } : undefined

  return (
    <div
      data-live={live ? "" : undefined}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setLive(true)
      }}
      onPointerLeave={(e) => {
        const popup = [...document.querySelectorAll(OPEN_POPUP)].some(
          (el) => !el.closest("main")
        )
        if (!popup && !e.currentTarget.querySelector(OPEN_TRIGGER))
          setLive(false)
      }}
      onClick={(e) => {
        const target = e.target as HTMLElement | null
        if (
          target?.closest('input[type="file"]') ||
          target?.closest("label")?.querySelector('input[type="file"]')
        ) {
          e.preventDefault()
          return
        }
        if (e.target === e.currentTarget) navigate(href)
      }}
      className="flex aspect-[4/3] cursor-pointer overflow-hidden rounded-lg bg-background/80"
    >
      <div
        inert={!live}
        aria-hidden={!live}
        className={`m-auto origin-center cursor-auto ${PREVIEW_SCALE[slug] ?? "scale-75"}`}
      >
        <DemoRender slug={slug} demo="default" props={demoProps} />
      </div>
    </div>
  )
}
