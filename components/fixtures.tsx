import type { Fixture } from "@prisma/client"
import Link from "next/link"
import { matchLabel, scoreText } from "@/components/ticker"
import { dayKey, formatDay, formatKickoff } from "@/lib/time"

export function FixtureTimeline({ fixtures }: { fixtures: Fixture[] }) {
  const groups = new Map<string, Fixture[]>()
  for (const fixture of fixtures) {
    const key = dayKey(fixture.kickoff)
    const list = groups.get(key) ?? []
    list.push(fixture)
    groups.set(key, list)
  }

  if (groups.size === 0) {
    return <p className="text-muted">No fixtures in this window.</p>
  }

  return (
    <div className="flex flex-col gap-8">
      {[...groups.entries()].map(([key, items]) => (
        <section key={key}>
          <h2 className="font-display text-2xl tracking-wide text-chalk">{formatDay(items[0].kickoff)}</h2>
          <ol className="mt-3 border-l border-line">
            {items.map((fixture) => {
              const score = scoreText(fixture)
              return (
                <li key={fixture.id} className="relative py-3 pl-5">
                  <span className="absolute top-4 -left-1 h-2 w-2 bg-turf" />
                  <p className="font-mono text-xs text-amber">
                    {fixture.status === "in" ? "LIVE" : formatKickoff(fixture.kickoff)} · {fixture.competition}
                    {fixture.status === "post" ? " · FT" : ""}
                  </p>
                  <Link href={`/match/${fixture.id}`} className="block font-display text-2xl text-chalk hover:text-turf">
                    {matchLabel(fixture)}
                    {score ? <span className="ml-3 font-mono text-xl text-amber">{score}</span> : null}
                  </Link>
                  {fixture.venue ? <p className="text-sm text-muted">{fixture.venue}</p> : null}
                  {fixture.detail && fixture.status === "in" ? (
                    <p className="text-sm text-live">{fixture.detail}</p>
                  ) : null}
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
