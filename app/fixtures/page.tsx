import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { FixtureTimeline } from "@/components/fixtures"
import { loadBoardData } from "@/lib/desk"
import { SPORTS } from "@/lib/sports"

export const metadata: Metadata = { title: "Fixtures" }

async function FixturesBoard({ searchParams }: { searchParams: Promise<{ sport?: string }> }) {
  await connection()
  const { sport = "" } = await searchParams
  const { fixtures } = await loadBoardData()
  const shown = sport ? fixtures.filter((fixture) => fixture.sport === sport) : fixtures

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">The board</p>
      <h1 className="font-display text-5xl font-semibold tracking-wide text-chalk">Fixtures</h1>
      <nav className="mt-4 flex flex-wrap gap-2">
        <Link href="/fixtures" className={`px-3 py-1 font-display text-lg ${sport === "" ? "bg-turf text-pitch" : "text-chalk"}`}>
          All
        </Link>
        {SPORTS.filter((item) => ["football", "basketball", "formula-1"].includes(item.slug)).map((item) => (
          <Link
            key={item.slug}
            href={`/fixtures?sport=${item.slug}`}
            className={`px-3 py-1 font-display text-lg ${sport === item.slug ? "bg-turf text-pitch" : "text-chalk"}`}
          >
            {item.name}
          </Link>
        ))}
      </nav>
      <div className="mt-6">
        <FixtureTimeline fixtures={shown} />
      </div>
    </main>
  )
}

export default function FixturesPage({ searchParams }: { searchParams: Promise<{ sport?: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-[1600px] px-4 py-10 text-muted">Loading the board…</p>}>
      <FixturesBoard searchParams={searchParams} />
    </Suspense>
  )
}
