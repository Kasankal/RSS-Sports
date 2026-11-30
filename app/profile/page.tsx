import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { DeleteStory } from "@/components/delete-story"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { formatDay } from "@/lib/time"

export const metadata: Metadata = { title: "Profile" }

function Pile({
  rows,
  empty,
}: {
  rows: { id: number; title: string; publishedAt: Date; status?: string }[]
  empty: string
}) {
  if (rows.length === 0) return <p className="text-muted">{empty}</p>
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line py-2">
          <Link href={`/article/${row.id}`} className="text-chalk hover:text-turf">
            {row.title}
          </Link>
          <span className="font-mono text-xs text-muted">
            {formatDay(row.publishedAt)}
            {row.status && row.status !== "published" ? ` · ${row.status}` : ""}
          </span>
        </li>
      ))}
    </ul>
  )
}

async function ProfilePanel() {
  await connection()
  const user = await requireUser()
  const [bookmarks, stars, mine] = await Promise.all([
    prisma.bookmark.findMany({
      where: { userId: user.id, article: { hiddenAt: null, status: "published" } },
      orderBy: { createdAt: "desc" },
      include: { article: true },
    }),
    prisma.star.findMany({
      where: { userId: user.id, article: { hiddenAt: null, status: "published" } },
      orderBy: { createdAt: "desc" },
      include: { article: true },
    }),
    prisma.article.findMany({
      where: { userId: user.id, hiddenAt: null },
      orderBy: { createdAt: "desc" },
    }),
  ])

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">Profile</p>
      <h1 className="font-display text-5xl font-semibold text-chalk">{user.username}</h1>
      <p className="mt-2 text-muted">
        {user.email} · {user.role}
      </p>

      <h2 className="mt-8 font-display text-3xl text-chalk">Bookmarks</h2>
      <Pile
        rows={bookmarks.map((row) => ({ id: row.article.id, title: row.article.title, publishedAt: row.article.publishedAt }))}
        empty="No bookmarked articles yet."
      />

      <h2 className="mt-8 font-display text-3xl text-chalk">Stars</h2>
      <Pile
        rows={stars.map((row) => ({ id: row.article.id, title: row.article.title, publishedAt: row.article.publishedAt }))}
        empty="No starred articles yet."
      />

      <h2 className="mt-8 font-display text-3xl text-chalk">Your articles</h2>
      {mine.length === 0 ? (
        <p className="text-muted">You have not published an article yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {mine.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line py-2">
              <Link href={`/article/${row.id}`} className="text-chalk hover:text-turf">
                {row.title}
              </Link>
              <span className="font-mono text-xs text-muted">
                {formatDay(row.publishedAt)}
                {row.status !== "published" ? ` · ${row.status}` : ""}
                {" · "}
                <Link href={`/write?id=${row.id}`} className="text-turf">
                  Edit
                </Link>
                {" · "}
                <DeleteStory id={row.id} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted">Opening your profile…</p>}>
      <ProfilePanel />
    </Suspense>
  )
}
