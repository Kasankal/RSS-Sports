"use client"

import { useFormStatus } from "react-dom"

export function RefreshButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="font-mono text-xs tracking-wide text-amber uppercase disabled:opacity-60"
    >
      {pending ? "Updating…" : "Update line"}
    </button>
  )
}
