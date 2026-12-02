import type { Fixture } from "@prisma/client"
import Link from "next/link"
import { StoryTiles } from "@/components/stories"
import { matchLabel, scoreText } from "@/components/ticker"
import type { Story } from "@/lib/desk"
import type { TeamRef } from "@/lib/teams"
import { formatDay, formatKickoff } from "@/lib/time"

export function MyTeams({ teams, fixtures, stories }: { teams: TeamRef[]; fixtures: Fixture[]; stories: Story[] }) {
  if (teams.length === 0) {
    return (
      <section className="border border-line bg-panel p-4">
        <h2 className="font-display text-2xl tracking-wide text-chalk">Your teams</h2>
        <p className="mt-2 text-sm text-muted">
          Follow clubs from your{" "}
          <Link href="/profile#teams" className="text-turf">
            profile
          </Link>{" "}
          or any match page, and their games and stories lead the line here.
        </p>
      </section>
    )
  }

  return (
    <section className="border border-turf/40 bg-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-3xl tracking-wide text-chalk">Your teams</h2>
        <Link href="/profile#teams" className="text-sm text-turf">
          Manage
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted">{teams.map((team) => team.team).join(" · ")}</p>

      {fixtures.length > 0 ? (
        <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {fixtures.map((fixture) => {
            const score = scoreText(fixture)
            return (
              <li key={fixture.id}>
                <Link
                  href={`/match/${fixture.id}`}
                  className="block border border-line bg-pitch px-3 py-2 hover:border-turf"
                >
                  <span className={`font-mono text-xs ${fixture.status === "in" ? "text-live" : "text-amber"}`}>
                    {fixture.status === "in"
                      ? "LIVE"
                      : fixture.status === "post"
                        ? `FT · ${formatDay(fixture.kickoff)}`
                        : `${formatDay(fixture.kickoff)} · ${formatKickoff(fixture.kickoff)}`}
                  </span>
                  <span className="block text-chalk">
                    {matchLabel(fixture)}
                    {score ? <span className="ml-2 font-mono text-amber">{score}</span> : null}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className="mt-4 text-sm text-muted">No games for your teams in the next few days.</p>
      )}

      {stories.length > 0 ? (
        <div className="mt-4">
          <StoryTiles stories={stories} />
        </div>
      ) : null}
    </section>
  )
}
