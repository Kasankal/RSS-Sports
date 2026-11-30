import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { toggleMark } from "@/app/actions"
import { DeleteStory } from "@/components/delete-story"
import { currentUser } from "@/lib/auth"
import { storyById } from "@/lib/desk"
import { prisma } from "@/lib/prisma"
import { ensureFresh } from "@/lib/refresh"
import { formatLong } from "@/lib/time"

export const metadata: Metadata = { title: "Story" }

async function ArticleBody({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await params
  const numeric = Number(id)
  if (!Number.isInteger(numeric)) notFound()
  await ensureFresh()
  const story = await storyById(numeric)
  if (!story) notFound()
  const user = await currentUser()
  const owns = user !== null && story.userId === user.id
  const staff = user?.role === "admin"
  if (story.hidden && !staff) notFound()
  if (story.status !== "published" && !owns && !staff) notFound()
  const [bookmark, star] = user
    ? await Promise.all([
        prisma.bookmark.findUnique({ where: { userId_articleId: { userId: user.id, articleId: story.id } } }),
        prisma.star.findUnique({ where: { userId_articleId: { userId: user.id, articleId: story.id } } }),
      ])
    : [null, null]
  const canEdit = story.kind === "original" && (owns || staff)

  return (
    <article className="mx-auto max-w-[1600px] px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">
        <Link href={`/sport/${story.topicSlug}`} className="hover:underline">
          {story.topicName}
        </Link>
      </p>
      {story.status === "pending" ? <p className="mt-2 text-amber">Waiting for an admin to approve this story.</p> : null}
      {story.status === "rejected" ? <p className="mt-2 text-live">This story was declined.</p> : null}
      <h1 className="mt-2 font-display text-5xl leading-none font-semibold tracking-wide text-chalk">
        {story.title}
      </h1>
      <p className="mt-3 font-mono text-xs text-muted">
        {story.source} · {formatLong(story.publishedAt)}
      </p>
      {user ? (
        <div className="mt-4 flex gap-2">
          <form action={toggleMark}>
            <input type="hidden" name="articleId" value={story.id} />
            <button name="kind" value="bookmark" className="border border-line px-3 py-1 text-sm text-chalk">
              {bookmark ? "Bookmarked" : "Bookmark"}
            </button>
          </form>
          <form action={toggleMark}>
            <input type="hidden" name="articleId" value={story.id} />
            <button name="kind" value="star" className="border border-line px-3 py-1 text-sm text-chalk">
              {star ? "Starred" : "Star"}
            </button>
          </form>
          {canEdit ? (
            <>
              <Link href={`/write?id=${story.id}`} className="border border-turf px-3 py-1 text-sm text-turf">
                Edit
              </Link>
              <DeleteStory id={story.id} className="border border-live px-3 py-1 text-sm text-live" />
            </>
          ) : null}
        </div>
      ) : null}
      {story.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={story.imageUrl} alt="" className="mt-5 aspect-video w-full object-cover" />
      ) : null}
      {story.body ? <p className="mt-5 text-lg leading-relaxed text-chalk">{story.body}</p> : null}
      {story.url ? (
        <p className="mt-6">
          <a href={story.url} target="_blank" rel="noreferrer" className="text-turf">
            Read the original
          </a>
        </p>
      ) : null}
    </article>
  )
}

export default function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-[1600px] px-4 py-10 text-muted">Opening the story…</p>}>
      <ArticleBody params={params} />
    </Suspense>
  )
}
