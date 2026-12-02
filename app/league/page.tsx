import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"
import { currentUser } from "@/lib/auth"
import { EXACT_POINTS, RESULT_POINTS, WINNER_POINTS, leaders, weekStart, type Leader } from "@/lib/league"
import { prisma } from "@/lib/prisma"
import { ensureFresh } from "@/lib/refresh"
import { formatDay } from "@/lib/time"

export const metadata: Metadata = { title: "Predictions league" }

function Board({ title, rows, me }: { title: string; rows: Leader[]; me: number | null }) {
  return (
    <section className="border border-line bg-panel p-4">
      <h2 className="font-display text-3xl text-chalk">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted">No points on the board yet.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead>
            <tr className="font-mono text-xs text-muted">
              <th className="py-1 text-left">#</th>
              <th className="py-1 text-left">Reader</th>
              <th className="py-1 text-right">Picks</th>
              <th className="py-1 text-right">Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.userId} className={`border-t border-line ${row.userId === me ? "text-turf" : "text-chalk"}`}>
                <td className="py-2 font-mono text-muted">{index + 1}</td>
                <td className="py-2">{row.username}</td>
                <td className="py-2 text-right font-mono">{row.picks}</td>
                <td className="py-2 text-right font-mono text-amber">{row.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

async function LeaguePanel() {
  await connection()
  await ensureFresh()
  const user = await currentUser()
  const since = weekStart()
  const [week, all, mine] = await Promise.all([
    leaders(since, 20),
    leaders(null, 20),
    user
      ? prisma.prediction.findMany({ where: { userId: user.id }, orderBy: { kickoff: "desc" }, take: 20 })
      : Promise.resolve([]),
  ])

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">Predictions</p>
      <h1 className="font-display text-5xl font-semibold text-chalk">League</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Pick Premier League scores and NBA winners from any match page before kickoff. Exact score {EXACT_POINTS} points,
        right result {RESULT_POINTS}, right NBA winner {WINNER_POINTS}. Weeks run Monday to Sunday, Nairobi time.
      </p>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Board title={`This week · from ${formatDay(since)}`} rows={week} me={user?.id ?? null} />
        <Board title="All time" rows={all} me={user?.id ?? null} />
      </div>

      {user ? (
        <section className="mt-8">
          <h2 className="font-display text-3xl text-chalk">Your picks</h2>
          {mine.length === 0 ? (
            <p className="mt-2 text-muted">
              No picks yet. Open a game from the{" "}
              <Link href="/fixtures" className="text-turf">
                fixtures
              </Link>{" "}
              to make one.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col">
              {mine.map((pick) => (
                <li key={pick.fixtureId} className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line py-2">
                  <Link href={`/match/${pick.fixtureId}`} className="text-chalk hover:text-turf">
                    {pick.home} vs {pick.away}
                  </Link>
                  <span className="font-mono text-xs text-muted">
                    {formatDay(pick.kickoff)} ·{" "}
                    <span className="text-amber">
                      {pick.sport === "football"
                        ? `${pick.homeGoals}–${pick.awayGoals}`
                        : `${pick.winner === "home" ? pick.home : pick.away} win`}
                    </span>{" "}
                    · {pick.points === null ? "waiting" : `${pick.points} pts`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <p className="mt-8 text-muted">
          <Link href="/login" className="text-turf">
            Log in
          </Link>{" "}
          to join the league.
        </p>
      )}
    </main>
  )
}

export default function LeaguePage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted">Opening the league…</p>}>
      <LeaguePanel />
    </Suspense>
  )
}
