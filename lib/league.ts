import type { Fixture, Prediction } from "@prisma/client"
import { prisma } from "@/lib/prisma"

const NAIROBI_OFFSET = 3 * 60 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

export const EXACT_POINTS = 3
export const RESULT_POINTS = 1
export const WINNER_POINTS = 1

export type Leader = { userId: number; username: string; points: number; picks: number }

export function weekStart(now = Date.now()): Date {
  const local = new Date(now + NAIROBI_OFFSET)
  const sinceMonday = (local.getUTCDay() + 6) % 7
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())
  return new Date(midnight - sinceMonday * DAY - NAIROBI_OFFSET)
}

function goals(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null
  return Number(value)
}

export function finalScore(fixture: Pick<Fixture, "status" | "homeScore" | "awayScore">): [number, number] | null {
  if (fixture.status !== "post") return null
  const home = goals(fixture.homeScore)
  const away = goals(fixture.awayScore)
  if (home === null || away === null) return null
  return [home, away]
}

export function pointsFor(prediction: Pick<Prediction, "sport" | "homeGoals" | "awayGoals" | "winner">, home: number, away: number): number {
  if (prediction.sport === "basketball") {
    const winner = home > away ? "home" : "away"
    return prediction.winner === winner ? WINNER_POINTS : 0
  }
  if (prediction.homeGoals === null || prediction.awayGoals === null) return 0
  if (prediction.homeGoals === home && prediction.awayGoals === away) return EXACT_POINTS
  return Math.sign(prediction.homeGoals - prediction.awayGoals) === Math.sign(home - away) ? RESULT_POINTS : 0
}

export async function scorePredictions(fixtures: Fixture[]): Promise<number> {
  let scored = 0
  for (const fixture of fixtures) {
    const result = finalScore(fixture)
    if (!result) continue
    const open = await prisma.prediction.findMany({ where: { fixtureId: fixture.id, points: null } })
    for (const prediction of open) {
      await prisma.prediction.update({
        where: { userId_fixtureId: { userId: prediction.userId, fixtureId: prediction.fixtureId } },
        data: { points: pointsFor(prediction, result[0], result[1]), scoredAt: new Date() },
      })
      scored += 1
    }
  }
  return scored
}

export async function leaders(since: Date | null, take: number): Promise<Leader[]> {
  const rows = await prisma.prediction.groupBy({
    by: ["userId"],
    where: { points: { not: null }, ...(since ? { kickoff: { gte: since } } : {}) },
    _sum: { points: true },
    _count: { _all: true },
  })
  const users = await prisma.user.findMany({
    where: { id: { in: rows.map((row) => row.userId) } },
    select: { id: true, username: true },
  })
  const names = new Map(users.map((user) => [user.id, user.username]))
  return rows
    .map((row) => ({
      userId: row.userId,
      username: names.get(row.userId) ?? "Reader",
      points: row._sum.points ?? 0,
      picks: row._count._all,
    }))
    .sort((a, b) => b.points - a.points || a.username.localeCompare(b.username))
    .slice(0, take)
}
