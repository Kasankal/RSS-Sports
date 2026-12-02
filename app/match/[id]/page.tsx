import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { FollowButton } from "@/components/follow-button"
import { PredictForm } from "@/components/predict-form"
import { EXACT_POINTS, RESULT_POINTS, WINNER_POINTS } from "@/lib/league"
import { StoryGrid } from "@/components/stories"
import { matchLabel, scoreText } from "@/components/ticker"
import { currentUser } from "@/lib/auth"
import { storiesAboutTeams, storiesAroundRace } from "@/lib/desk"
import { prisma } from "@/lib/prisma"
import { ensureFresh } from "@/lib/refresh"
import { isTeamSport } from "@/lib/teams"
import { formatDay, formatKickoff } from "@/lib/time"

export const metadata: Metadata = { title: "Match" }

function statusLine(status: string, detail: string, kickoff: Date): string {
  if (status === "in") return detail ? `Live · ${detail}` : "Live"
  if (status === "post") return detail || "Full time"
  return `${formatDay(kickoff)} · ${formatKickoff(kickoff)} Nairobi`
}

async function MatchBody({ params }: { params: Promise<{ id: string }> }) {
  await connection()
  const { id } = await params
  await ensureFresh()
  const fixture = await prisma.fixture.findUnique({ where: { id: decodeURIComponent(id) } })
  if (!fixture) notFound()
  const user = await currentUser()
  const teamSport = isTeamSport(fixture.sport)
  const sides = teamSport ? [fixture.home, fixture.away].filter(Boolean) : []
  const [follows, stories, prediction, pickCount] = await Promise.all([
    user && teamSport
      ? prisma.follow.findMany({ where: { userId: user.id, sport: fixture.sport, team: { in: sides } } })
      : Promise.resolve([]),
    teamSport
      ? storiesAboutTeams(
          sides.map((team) => ({ sport: fixture.sport, team })),
          12,
        )
      : storiesAroundRace(fixture.kickoff, 12),
    user && teamSport
      ? prisma.prediction.findUnique({ where: { userId_fixtureId: { userId: user.id, fixtureId: fixture.id } } })
      : Promise.resolve(null),
    teamSport ? prisma.prediction.count({ where: { fixtureId: fixture.id } }) : Promise.resolve(0),
  ])
  const open = fixture.status === "pre" && fixture.kickoff.getTime() > Date.now()
  const followed = new Set(follows.map((follow) => follow.team))
  const score = scoreText(fixture)

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">
        <Link href={`/fixtures?sport=${fixture.sport}`} className="hover:underline">
          {fixture.competition}
        </Link>
      </p>
      <section className="mt-3 border border-line bg-panel p-6">
        <p className={`font-mono text-sm ${fixture.status === "in" ? "text-live" : "text-amber"}`}>
          {statusLine(fixture.status, fixture.detail, fixture.kickoff)}
        </p>
        {teamSport && fixture.away ? (
          <div className="mt-4 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
            <h1 className="font-display text-5xl leading-none font-semibold text-chalk sm:text-right">{fixture.home}</h1>
            <p className="text-center font-mono text-4xl text-amber">{score ?? "vs"}</p>
            <p className="font-display text-5xl leading-none font-semibold text-chalk">{fixture.away}</p>
          </div>
        ) : (
          <h1 className="mt-4 font-display text-5xl leading-none font-semibold text-chalk">{matchLabel(fixture)}</h1>
        )}
        {fixture.venue ? <p className="mt-4 text-muted">{fixture.venue}</p> : null}
        {teamSport ? (
          user ? (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-sm text-muted">Follow</span>
              {sides.map((team) => (
                <FollowButton key={team} sport={fixture.sport} team={team} following={followed.has(team)} />
              ))}
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted">
              <Link href="/login" className="text-turf">
                Log in
              </Link>{" "}
              to follow these teams.
            </p>
          )
        ) : null}
      </section>

      {teamSport && fixture.away ? (
        <section className="mt-6 border border-line bg-panel p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-3xl text-chalk">Your prediction</h2>
            <Link href="/league" className="text-sm text-turf">
              Predictions league
            </Link>
          </div>
          <p className="text-sm text-muted">
            {fixture.sport === "football"
              ? `Exact score ${EXACT_POINTS} points, right result ${RESULT_POINTS}. `
              : `Right winner ${WINNER_POINTS} point. `}
            {pickCount === 1 ? "1 reader has picked." : `${pickCount} readers have picked.`}
          </p>
          {!user ? (
            <p className="mt-3 text-sm text-muted">
              <Link href="/login" className="text-turf">
                Log in
              </Link>{" "}
              to make a prediction.
            </p>
          ) : open ? (
            <PredictForm
              fixtureId={fixture.id}
              sport={fixture.sport}
              home={fixture.home}
              away={fixture.away}
              homeGoals={prediction?.homeGoals ?? null}
              awayGoals={prediction?.awayGoals ?? null}
              winner={prediction?.winner ?? null}
            />
          ) : prediction ? (
            <p className="mt-3 text-chalk">
              You picked{" "}
              <span className="font-mono text-amber">
                {prediction.sport === "football"
                  ? `${prediction.homeGoals}–${prediction.awayGoals}`
                  : `${prediction.winner === "home" ? fixture.home : fixture.away} to win`}
              </span>
              {prediction.points === null ? (
                <span className="text-muted"> · points land at full time</span>
              ) : (
                <span className={prediction.points > 0 ? "text-turf" : "text-muted"}>
                  {" "}
                  · {prediction.points} {prediction.points === 1 ? "point" : "points"}
                </span>
              )}
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted">Predictions closed at kickoff.</p>
          )}
        </section>
      ) : null}

      <h2 className="mt-8 mb-3 font-display text-3xl text-chalk">{teamSport ? "Stories on these teams" : "Race weekend stories"}</h2>
      {stories.length === 0 ? <p className="text-muted">No stories on the line for this one yet.</p> : <StoryGrid stories={stories} />}
    </main>
  )
}

export default function MatchPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="mx-auto max-w-[1600px] px-4 py-10 text-muted">Opening the match…</p>}>
      <MatchBody params={params} />
    </Suspense>
  )
}
