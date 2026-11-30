import type { Metadata } from "next"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { WriteForm } from "@/components/write-form"
import { canWrite, requireUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export const metadata: Metadata = { title: "Write" }

async function WritePanel({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await connection()
  const user = await requireUser()
  const { id = "" } = await searchParams
  const editId = Number(id)
  let title = ""
  let body = ""
  let topicId = 0
  let imageUrl = ""
  if (Number.isInteger(editId) && editId > 0) {
    const story = await prisma.article.findUnique({ where: { id: editId } })
    const allowed =
      story &&
      story.kind === "original" &&
      story.hiddenAt === null &&
      (user.role === "admin" || story.userId === user.id)
    if (!allowed || !story) notFound()
    title = story.title
    body = story.body
    topicId = story.topicId
    imageUrl = story.imageUrl?.startsWith("http") ? story.imageUrl : ""
  }
  const topics = await prisma.topic.findMany({ orderBy: { name: "asc" } })
  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">The desk</p>
      <h1 className="font-display text-5xl font-semibold text-chalk">{editId > 0 ? "Edit story" : "Write"}</h1>
      {canWrite(user.role) ? (
        <WriteForm id={editId > 0 ? editId : 0} title={title} body={body} topicId={topicId} imageUrl={imageUrl} topics={topics} />
      ) : (
        <p className="mt-4 max-w-xl text-muted">
          Your account is a reader. An admin can switch you to writer, and then stories you submit wait for approval.
        </p>
      )}
    </main>
  )
}

export default function WritePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted">Opening the desk…</p>}>
      <WritePanel searchParams={searchParams} />
    </Suspense>
  )
}
