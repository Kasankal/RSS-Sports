import type { Fixture, Standing } from "@prisma/client"
import Link from "next/link"
import { refreshLine } from "@/app/actions"
import { RefreshButton } from "@/components/refresh-button"
import { matchLabel, scoreText } from "@/components/ticker"
import type { Story } from "@/lib/desk"
import type { Leader } from "@/lib/league"
import { formatKickoff } from "@/lib/time"

function mixUpcoming(fixtures: Fixture[]): Fixture[] {
  const upcoming = fixtures.filter((fixture) => fixture.status !== "post")
  const firstOfSport: Fixture[] = []
  const seen = new Set<string>()
  for (const fixture of upcoming) {
    if (seen.has(fixture.sport)) continue
    seen.add(fixture.sport)
    firstOfSport.push(fixture)
  }
  const rest = upcoming.filter((fixture) => !firstOfSport.includes(fixture))
  return [...firstOfSport, ...rest].slice(0, 8)
}

export function Rail({
  fixtures,
  standings,
  latest,
  leaders,
}: {
  fixtures: Fixture[]
  standings: Standing[]
  latest: Story[]
  leaders: Leader[]
}) {
  const upcoming = mixUpcoming(fixtures)
  const table = standings.slice(0, 6)

  return (
    <aside className="flex flex-col gap-6">
      <section className="border border-line bg-panel p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl tracking-wide text-chalk">Next up</h2>
          <form action={refreshLine}>
            <RefreshButton />
          </form>
        </div>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No fixtures on the board yet.</p>
        ) : (
          <ol className="mt-3 flex flex-col gap-3">
            {upcoming.map((fixture) => {
              const score = scoreText(fixture)
              return (
                <li key={fixture.id} className="border-t border-line pt-3 first:border-t-0 first:pt-0">
                  <p className="font-mono text-xs text-amber">
                    {fixture.status === "in" ? "LIVE" : formatKickoff(fixture.kickoff)} · {fixture.competition}
                  </p>
                  <Link href={`/match/${fixture.id}`} className="text-chalk hover:text-turf">
                    {matchLabel(fixture)}
                    {score ? <span className="ml-2 font-mono text-amber">{score}</span> : null}
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
        <Link href="/fixtures" className="mt-3 inline-block text-sm text-turf">
          Full timeline
        </Link>
      </section>

      <section className="border border-line bg-panel p-4">
        <h2 className="font-display text-2xl tracking-wide text-chalk">Premier League</h2>
        <table className="mt-3 w-full text-sm">
          <tbody>
            {table.map((row) => (
              <tr key={row.id} className="border-t border-line">
                <td className="py-1 pr-2 font-mono text-muted">{row.position}</td>
                <td className="py-1 text-chalk">{row.team}</td>
                <td className="py-1 text-right font-mono text-amber">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Link href="/table" className="mt-3 inline-block text-sm text-turf">
          Full table
        </Link>
      </section>

      <section className="border border-line bg-panel p-4">
        <h2 className="font-display text-2xl tracking-wide text-chalk">Predictions this week</h2>
        {leaders.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No points yet. Pick a score on any match page.</p>
        ) : (
          <table className="mt-3 w-full text-sm">
            <tbody>
              {leaders.map((row, index) => (
                <tr key={row.userId} className="border-t border-line">
                  <td className="py-1 pr-2 font-mono text-muted">{index + 1}</td>
                  <td className="py-1 text-chalk">{row.username}</td>
                  <td className="py-1 text-right font-mono text-amber">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Link href="/league" className="mt-3 inline-block text-sm text-turf">
          Full league
        </Link>
      </section>

      <section>
        <h2 className="font-display text-2xl tracking-wide text-chalk">Latest</h2>
        <ol className="mt-2 flex flex-col gap-2">
          {latest.map((story) => (
            <li key={story.id}>
              <Link href={`/article/${story.id}`} className="text-chalk hover:text-turf">
                {story.title}
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  )
}
