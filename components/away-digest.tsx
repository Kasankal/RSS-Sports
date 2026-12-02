import type { Fixture } from "@prisma/client"
import Link from "next/link"
import { dismissAway } from "@/app/actions"
import { matchLabel, scoreText } from "@/components/ticker"
import type { Story } from "@/lib/desk"
import { formatDay, formatLong } from "@/lib/time"

export function AwayDigest({
  since,
  results,
  followedIds,
  counts,
  stories,
  points,
  picks,
}: {
  since: Date
  results: Fixture[]
  followedIds: Set<string>
  counts: { name: string; slug: string; count: number }[]
  stories: Story[]
  points: number
  picks: number
}) {
  const total = counts.reduce((sum, topic) => sum + topic.count, 0)

  return (
    <section className="border border-amber/50 bg-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <p className="font-mono text-xs tracking-[0.2em] text-amber uppercase">While you were away</p>
          <p className="text-sm text-muted">Since {formatLong(since)} Nairobi</p>
        </div>
        <form action={dismissAway}>
          <button type="submit" className="border border-line px-3 py-1 text-sm text-chalk hover:border-turf hover:text-turf">
            Got it
          </button>
        </form>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        <div>
          <h3 className="font-display text-2xl text-chalk">Results</h3>
          {results.length === 0 ? (
            <p className="mt-1 text-sm text-muted">No games finished.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-1">
              {results.map((fixture) => (
                <li key={fixture.id}>
                  <Link href={`/match/${fixture.id}`} className="text-chalk hover:text-turf">
                    {followedIds.has(fixture.id) ? <span className="text-turf">★ </span> : null}
                    {matchLabel(fixture)}
                    <span className="ml-2 font-mono text-amber">{scoreText(fixture) ?? "FT"}</span>
                  </Link>
                  <span className="ml-2 font-mono text-xs text-muted">{formatDay(fixture.kickoff)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className="font-display text-2xl text-chalk">New on the line</h3>
          {total === 0 ? (
            <p className="mt-1 text-sm text-muted">No new stories.</p>
          ) : (
            <>
              <p className="mt-1 text-sm text-muted">
                {total} new {total === 1 ? "story" : "stories"}:{" "}
                {counts.map((topic, index) => (
                  <span key={topic.slug}>
                    {index > 0 ? ", " : ""}
                    <Link href={`/sport/${topic.slug}`} className="text-turf">
                      {topic.name} {topic.count}
                    </Link>
                  </span>
                ))}
              </p>
              <ul className="mt-2 flex flex-col gap-1">
                {stories.map((story) => (
                  <li key={story.id}>
                    <Link href={`/article/${story.id}`} className="text-chalk hover:text-turf">
                      {story.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div>
          <h3 className="font-display text-2xl text-chalk">Your predictions</h3>
          {picks === 0 ? (
            <p className="mt-1 text-sm text-muted">
              No picks settled.{" "}
              <Link href="/league" className="text-turf">
                See the league
              </Link>
            </p>
          ) : (
            <p className="mt-1 text-chalk">
              <span className="font-mono text-3xl text-amber">{points}</span>{" "}
              {points === 1 ? "point" : "points"} from {picks} settled {picks === 1 ? "pick" : "picks"}.{" "}
              <Link href="/league" className="text-sm text-turf">
                See the league
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
