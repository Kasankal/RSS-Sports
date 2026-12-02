import type { Fixture } from "@prisma/client"
import Link from "next/link"
import { formatDay, formatKickoff } from "@/lib/time"

export function matchLabel(fixture: Fixture): string {
  return fixture.away ? `${fixture.home} vs ${fixture.away}` : fixture.home
}

export function scoreText(fixture: Fixture): string | null {
  if (fixture.status === "pre" || fixture.away === "") return null
  if (!fixture.homeScore && !fixture.awayScore) return null
  return `${fixture.homeScore}–${fixture.awayScore}`
}

export function Ticker({ fixtures }: { fixtures: Fixture[] }) {
  if (fixtures.length === 0) return null
  return (
    <div className="border-b border-line bg-panel">
      <div className="ticker mx-auto flex max-w-[1600px] gap-2 overflow-x-auto px-4 py-2">
        {fixtures.map((fixture) => {
          const score = scoreText(fixture)
          return (
            <Link
              key={fixture.id}
              href={`/match/${fixture.id}`}
              className="flex shrink-0 items-center gap-2 border border-line bg-pitch px-3 py-1 text-sm text-chalk"
            >
              {fixture.status === "in" ? (
                <span className="font-mono text-xs text-live">LIVE</span>
              ) : (
                <span className="font-mono text-xs text-amber">{formatKickoff(fixture.kickoff)}</span>
              )}
              <span>{matchLabel(fixture)}</span>
              {score ? <span className="font-mono text-amber">{score}</span> : null}
              <span className="text-muted">{formatDay(fixture.kickoff)}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
