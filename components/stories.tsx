import Link from "next/link"
import type { Story } from "@/lib/desk"
import { formatDay } from "@/lib/time"

function Lead({ story }: { story: Story }) {
  return (
    <article className="border border-line bg-panel">
      {story.imageUrl ? (
        <Link href={`/article/${story.id}`}>
          {/* Remote feed images come from many hosts, so this stays a plain img. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={story.imageUrl} alt="" className="aspect-video w-full object-cover" />
        </Link>
      ) : null}
      <div className="p-4">
        <p className="font-mono text-xs tracking-wide text-turf uppercase">{story.topicName}</p>
        <h3 className="mt-1 font-display text-3xl leading-tight font-semibold text-chalk">
          <Link href={`/article/${story.id}`} className="hover:text-turf">
            {story.title}
          </Link>
        </h3>
        <p className="mt-2 font-mono text-xs text-muted">
          {story.source} · {formatDay(story.publishedAt)}
        </p>
        {story.body ? <p className="mt-3 text-chalk/90">{story.body.slice(0, 180)}</p> : null}
      </div>
    </article>
  )
}

function Minor({ story }: { story: Story }) {
  return (
    <article className="flex gap-3 border border-line bg-panel p-3">
      {story.imageUrl ? (
        <Link href={`/article/${story.id}`} className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={story.imageUrl} alt="" className="h-24 w-40 object-cover" />
        </Link>
      ) : null}
      <div>
        <h3 className="font-display text-xl leading-tight text-chalk">
          <Link href={`/article/${story.id}`} className="hover:text-turf">
            {story.title}
          </Link>
        </h3>
        <p className="mt-1 font-mono text-xs text-muted">{formatDay(story.publishedAt)}</p>
      </div>
    </article>
  )
}

export function StoryBand({
  name,
  slug,
  stories,
}: {
  name: string
  slug: string
  stories: Story[]
}) {
  const [lead, ...rest] = stories
  if (!lead) return null
  return (
    <section>
      <h2 className="mb-3 font-display text-2xl tracking-wide text-chalk">
        <Link href={`/sport/${slug}`} className="hover:text-turf">
          {name}
        </Link>
      </h2>
      <div className="grid gap-3 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Lead story={lead} />
        </div>
        {rest.length > 0 ? (
          <div className="flex flex-col gap-3 lg:col-span-2">
            {rest.map((story) => (
              <Minor key={story.id} story={story} />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}

export function StoryGrid({ stories }: { stories: Story[] }) {
  const [lead, ...rest] = stories
  if (!lead) return null
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div className="sm:col-span-2 xl:col-span-3">
        <Lead story={lead} />
      </div>
      {rest.map((story) => (
        <article key={story.id} className="border border-line bg-panel">
          {story.imageUrl ? (
            <Link href={`/article/${story.id}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={story.imageUrl} alt="" className="aspect-video w-full object-cover" />
            </Link>
          ) : null}
          <div className="p-4">
            <h3 className="font-display text-2xl leading-tight text-chalk">
              <Link href={`/article/${story.id}`} className="hover:text-turf">
                {story.title}
              </Link>
            </h3>
            <p className="mt-2 font-mono text-xs text-muted">
              {story.source} · {formatDay(story.publishedAt)}
            </p>
          </div>
        </article>
      ))}
    </div>
  )
}

export function StoryTiles({ stories }: { stories: Story[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {stories.map((story) => (
        <Minor key={story.id} story={story} />
      ))}
    </div>
  )
}

export function StoryList({ stories }: { stories: Story[] }) {
  if (stories.length === 0) {
    return <p className="text-muted">No stories match that search.</p>
  }
  return (
    <div className="flex flex-col gap-3">
      {stories.map((story) => (
        <article key={story.id} className="border border-line bg-panel p-4">
          <p className="font-mono text-xs tracking-wide text-turf uppercase">{story.topicName}</p>
          <h3 className="font-display text-2xl text-chalk">
            <Link href={`/article/${story.id}`} className="hover:text-turf">
              {story.title}
            </Link>
          </h3>
          <p className="mt-1 font-mono text-xs text-muted">
            {story.source} · {formatDay(story.publishedAt)}
          </p>
          {story.body ? <p className="mt-2 text-chalk/90">{story.body.slice(0, 180)}</p> : null}
        </article>
      ))}
    </div>
  )
}
