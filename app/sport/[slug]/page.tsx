import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { StoryGrid } from "@/components/stories"
import { loadBoardData, storiesForTopic } from "@/lib/desk"
import { sportBySlug } from "@/lib/sports"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const sport = sportBySlug(slug)
  return { title: sport?.name ?? "Sport" }
}

async function SportBoard({ params }: { params: Promise<{ slug: string }> }) {
  await connection()
  const { slug } = await params
  const sport = sportBySlug(slug)
  if (!sport) notFound()
  const { topics } = await loadBoardData()
  const topic = topics.find((item) => item.slug === sport.slug)
  const stories = topic ? await storiesForTopic(topic.id, 12) : []

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">The line</p>
      <h1 className="font-display text-5xl font-semibold tracking-wide text-chalk">{sport.name}</h1>
      <div className="mt-6">
        {stories.length === 0 ? (
          <p className="text-muted">No {sport.name.toLowerCase()} stories yet.</p>
        ) : (
          <StoryGrid stories={stories} />
        )}
      </div>
    </main>
  )
}

export default function SportPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-[1600px] px-4 py-10 text-muted">Pulling the line…</p>}>
      <SportBoard params={params} />
    </Suspense>
  )
}
