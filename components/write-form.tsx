"use client"

import { useActionState } from "react"
import { saveStory, type FormState } from "@/app/actions"
import { DeleteStory } from "@/components/delete-story"

const empty: FormState = { error: "" }

const field =
  "mt-1 w-full border border-line bg-pitch px-3 py-2 text-chalk outline-none focus:border-turf"

export function WriteForm({
  id,
  title,
  body,
  topicId,
  imageUrl,
  topics,
}: {
  id: number
  title: string
  body: string
  topicId: number
  imageUrl: string
  topics: { id: number; name: string }[]
}) {
  const [state, action, pending] = useActionState(saveStory, empty)
  return (
    <div className="mt-6 flex max-w-3xl flex-col gap-4">
      <form id="story-form" action={action} className="flex flex-col gap-4">
        <input type="hidden" name="id" value={id} />
        {state.error ? <p className="text-live">{state.error}</p> : null}
        <label className="text-sm text-muted">
          Section
          <select name="topic_id" defaultValue={topicId || topics[0]?.id} className={field}>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm text-muted">
          Title
          <input name="title" required maxLength={500} defaultValue={title} className={field} />
        </label>
        <label className="text-sm text-muted">
          Story
          <textarea name="body" required rows={12} defaultValue={body} className={field} />
        </label>
        <label className="text-sm text-muted">
          Image file
          <input name="image_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className={`${field} file:mr-3 file:border-0 file:bg-turf file:px-2 file:text-pitch`} />
        </label>
        <label className="text-sm text-muted">
          Or image address
          <input name="image_url" type="url" defaultValue={imageUrl} placeholder="https://" className={field} />
        </label>
      </form>
      <div className="flex items-center gap-4">
        <button type="submit" form="story-form" disabled={pending} className="w-fit bg-turf px-4 py-2 font-display text-xl text-pitch disabled:opacity-60">
          {pending ? "Saving…" : id ? "Save changes" : "Submit story"}
        </button>
        {id > 0 ? <DeleteStory id={id} className="text-live" /> : null}
      </div>
    </div>
  )
}
