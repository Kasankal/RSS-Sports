import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { addFeed, decideStory, pullFeed, setRole } from "@/app/actions"
import { LineSearch } from "@/components/line-search"
import { requireUser } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export const metadata: Metadata = { title: "Admin" }

const field = "border border-line bg-pitch px-2 py-1 text-sm text-chalk"

async function AdminPanel() {
  await connection()
  const user = await requireUser()
  if (user.role !== "admin") redirect("/")
  const [people, topics, feeds, pending, line] = await Promise.all([
    prisma.user.findMany({ orderBy: { username: "asc" } }),
    prisma.topic.findMany({ orderBy: { name: "asc" } }),
    prisma.feed.findMany({ orderBy: { title: "asc" } }),
    prisma.article.findMany({
      where: { status: "pending", hiddenAt: null },
      orderBy: { createdAt: "asc" },
      include: { user: true, topic: true },
    }),
    prisma.article.findMany({
      where: { status: "published", hiddenAt: null },
      orderBy: { publishedAt: "desc" },
      select: { id: true, title: true, kind: true, topic: { select: { name: true } } },
    }),
  ])
  const stories = line.map((story) => ({
    id: story.id,
    title: story.title,
    topic: story.topic.name,
    original: story.kind === "original",
  }))

  return (
    <main className="mx-auto flex max-w-[1600px] flex-col gap-10 px-4 py-6">
      <div>
        <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">Desk</p>
        <h1 className="font-display text-5xl font-semibold text-chalk">Admin</h1>
      </div>

      <section>
        <h2 className="font-display text-3xl text-chalk">Queue {pending.length > 0 ? `(${pending.length})` : ""}</h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-muted">Nothing waiting.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {pending.map((story) => (
              <li key={story.id} className="flex flex-wrap items-center justify-between gap-3 border border-line bg-panel p-3">
                <div>
                  <Link href={`/article/${story.id}`} className="text-chalk hover:text-turf">
                    {story.title}
                  </Link>
                  <p className="font-mono text-xs text-muted">
                    {story.user?.username ?? "Writer"} · {story.topic.name}
                  </p>
                </div>
                <div className="flex gap-2">
                  <form action={decideStory}>
                    <input type="hidden" name="article_id" value={story.id} />
                    <button name="action" value="approve" className="bg-turf px-3 py-1 text-pitch">
                      Approve
                    </button>
                  </form>
                  <form action={decideStory}>
                    <input type="hidden" name="article_id" value={story.id} />
                    <button name="action" value="reject" className="border border-line px-3 py-1 text-chalk">
                      Reject
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-display text-3xl text-chalk">People</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {people.map((person) => (
            <li key={person.id}>
              <form action={setRole} className="flex flex-wrap items-center gap-3">
                <input type="hidden" name="user_id" value={person.id} />
                <span className="min-w-40 text-chalk">{person.username}</span>
                <span className="text-sm text-muted">{person.email}</span>
                <select name="role" defaultValue={person.role} className={field}>
                  <option value="reader">reader</option>
                  <option value="writer">writer</option>
                  <option value="admin">admin</option>
                </select>
                <button type="submit" className="text-turf">
                  Save
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-3xl text-chalk">Feeds</h2>
        <form action={addFeed} className="mt-3 flex flex-wrap items-center gap-2">
          <input name="feed_url" type="url" required placeholder="https://…" className={`${field} min-w-72`} />
          <select name="topic_id" className={field}>
            {topics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.name}
              </option>
            ))}
          </select>
          <button type="submit" className="bg-turf px-3 py-1 text-pitch">
            Add and fetch
          </button>
        </form>
        <ul className="mt-4 flex flex-col gap-2">
          {feeds.map((feed) => (
            <li key={feed.id}>
              <form action={pullFeed} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="feed_id" value={feed.id} />
                <span className="min-w-40 text-chalk">{feed.title}</span>
                <select name="topic_id" defaultValue={feed.topicId} className={field}>
                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.name}
                    </option>
                  ))}
                </select>
                <button type="submit" className="text-turf">
                  Refresh
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-3xl text-chalk">On the line</h2>
        <LineSearch stories={stories} />
      </section>
    </main>
  )
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted">Opening the desk…</p>}>
      <AdminPanel />
    </Suspense>
  )
}
