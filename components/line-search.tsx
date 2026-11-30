"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { decideStory } from "@/app/actions"
import { DeleteStory } from "@/components/delete-story"

const field = "border border-line bg-pitch px-2 py-1 text-sm text-chalk"

export type LineItem = {
  id: number
  title: string
  topic: string
  original: boolean
}

export function LineSearch({ stories }: { stories: LineItem[] }) {
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()
  const shown = useMemo(() => {
    if (!needle) return stories.slice(0, 20)
    return stories.filter((story) => story.title.toLowerCase().includes(needle))
  }, [needle, stories])

  return (
    <>
      <label className="sr-only" htmlFor="line-q">
        Search the line
      </label>
      <input
        id="line-q"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search the line"
        autoComplete="off"
        className={`${field} mt-3 min-w-72`}
      />
      {needle && shown.length === 0 ? <p className="mt-3 text-muted">No stories match that search.</p> : null}
      <ul className="mt-3 flex flex-col gap-2">
        {shown.map((story) => (
          <li key={story.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-2">
            <Link href={`/article/${story.id}`} className="text-chalk hover:text-turf">
              {story.title}
            </Link>
            <span className="flex items-center gap-3 font-mono text-xs text-muted">
              {story.topic}
              {story.original ? (
                <>
                  <Link href={`/write?id=${story.id}`} className="text-turf">
                    Edit
                  </Link>
                  <DeleteStory id={story.id} />
                </>
              ) : null}
              <form action={decideStory}>
                <input type="hidden" name="article_id" value={story.id} />
                <button name="action" value="hide" className="text-live">
                  Hide
                </button>
              </form>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
