"use client"

import { deleteStory } from "@/app/actions"

export function DeleteStory({ id, className = "text-live" }: { id: number; className?: string }) {
  return (
    <form
      action={deleteStory}
      className="inline"
      onSubmit={(event) => {
        if (!confirm("Delete this article? This cannot be undone.")) event.preventDefault()
      }}
    >
      <input type="hidden" name="article_id" value={id} />
      <button type="submit" className={className}>
        Delete
      </button>
    </form>
  )
}
