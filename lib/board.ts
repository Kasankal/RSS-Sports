import { nairobiDateKey } from "@/lib/time"

export type BoardFixture = {
  id: string
  sport: string
  competition: string
  home: string
  away: string
  kickoff: Date
  status: string
  detail: string
  homeScore: string
  awayScore: string
  venue: string
}

export type BoardRow = {
  competition: string
  position: number
  team: string
  played: number
  won: number
  drawn: number
  lost: number
  goalDiff: number
  points: number
}

type Competitor = {
  homeAway?: string
  score?: string
  team?: { displayName?: string; shortDisplayName?: string }
}

type ScoreEvent = {
  id?: string
  date?: string
  name?: string
  competitions?: Array<{
    venue?: { fullName?: string }
    status?: { type?: { state?: string; shortDetail?: string } }
    competitors?: Competitor[]
  }>
}

type Scoreboard = { events?: ScoreEvent[] }

type StandingStat = { name?: string; value?: number }

type StandingsPayload = {
  children?: Array<{
    standings?: {
      entries?: Array<{
        team?: { displayName?: string }
        stats?: StandingStat[]
      }>
    }
  }>
}

type RaceCalendarItem = {
  label?: string
  startDate?: string
  endDate?: string
}

type F1Board = {
  leagues?: Array<{ calendar?: Array<RaceCalendarItem | string> }>
}

const BOARDS = [
  { sport: "football", competition: "Premier League", path: "soccer/eng.1" },
  { sport: "basketball", competition: "NBA", path: "basketball/nba" },
]

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "RSS Sports/1.0", Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

function side(competitors: Competitor[], role: "home" | "away", index: number): Competitor | undefined {
  return competitors.find((team) => team.homeAway === role) ?? competitors[index]
}

function teamName(team: Competitor | undefined): string {
  return team?.team?.shortDisplayName || team?.team?.displayName || ""
}

export async function loadFixtures(now = Date.now()): Promise<BoardFixture[]> {
  const dates = [-1, 0, 1, 2, 3, 4, 5].map((offset) => nairobiDateKey(offset, now))
  const jobs = BOARDS.flatMap((board) =>
    dates.map(async (date) => {
      const payload = await getJson<Scoreboard>(
        `https://site.api.espn.com/apis/site/v2/sports/${board.path}/scoreboard?dates=${date}`,
      )
      return { board, events: payload?.events ?? [] }
    }),
  )
  const batches = await Promise.all(jobs)
  const fixtures: BoardFixture[] = []
  const seen = new Set<string>()

  for (const { board, events } of batches) {
    for (const event of events) {
      if (!event.id || !event.date) continue
      const id = `${board.sport}-${event.id}`
      if (seen.has(id)) continue
      seen.add(id)
      const match = event.competitions?.[0]
      const competitors = match?.competitors ?? []
      const home = side(competitors, "home", 0)
      const away = side(competitors, "away", 1)
      const kickoff = new Date(event.date)
      if (Number.isNaN(kickoff.getTime())) continue
      const homeName = teamName(home) || event.name || "TBD"
      const awayName = competitors.length > 1 ? teamName(away) : ""
      fixtures.push({
        id,
        sport: board.sport,
        competition: board.competition,
        home: homeName,
        away: awayName,
        kickoff,
        status: match?.status?.type?.state || "pre",
        detail: match?.status?.type?.shortDetail || "",
        homeScore: home?.score ?? "",
        awayScore: away?.score ?? "",
        venue: match?.venue?.fullName || "",
      })
    }
  }

  const f1 = await getJson<F1Board>("https://site.api.espn.com/apis/site/v2/sports/racing/f1/scoreboard")
  const calendar = f1?.leagues?.[0]?.calendar ?? []
  let races = 0
  for (const item of calendar) {
    if (races >= 6) break
    if (typeof item === "string" || !item.label || !item.startDate) continue
    const start = Date.parse(item.startDate)
    const end = Date.parse(item.endDate || item.startDate)
    if (Number.isNaN(start) || end < now - 2 * 24 * 60 * 60 * 1000) continue
    races += 1
    const id = `formula-1-${item.startDate}`
    if (seen.has(id)) continue
    seen.add(id)
    fixtures.push({
      id,
      sport: "formula-1",
      competition: "Formula 1",
      home: item.label,
      away: "",
      kickoff: new Date(start),
      status: now > end ? "post" : now >= start ? "in" : "pre",
      detail: now >= start && now <= end ? "Race weekend" : "",
      homeScore: "",
      awayScore: "",
      venue: "",
    })
  }

  return fixtures
}

function stat(stats: StandingStat[], name: string): number {
  const found = stats.find((item) => item.name === name)
  return Math.round(found?.value ?? 0)
}

export async function loadStandings(): Promise<BoardRow[]> {
  const payload = await getJson<StandingsPayload>(
    "https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings",
  )
  const entries = payload?.children?.[0]?.standings?.entries ?? []
  return entries.flatMap((entry, index) => {
    const team = entry.team?.displayName
    if (!team) return []
    const stats = entry.stats ?? []
    return [
      {
        competition: "Premier League",
        position: index + 1,
        team,
        played: stat(stats, "gamesPlayed"),
        won: stat(stats, "wins"),
        drawn: stat(stats, "ties"),
        lost: stat(stats, "losses"),
        goalDiff: stat(stats, "pointDifferential"),
        points: stat(stats, "points"),
      },
    ]
  })
}
