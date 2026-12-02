export const TEAM_SPORTS = ["football", "basketball"] as const

export type TeamSport = (typeof TEAM_SPORTS)[number]

export type TeamRef = { sport: string; team: string }

const FOOTBALL_ALIASES: Record<string, string[]> = {
  "Man City": ["Manchester City"],
  "Man Utd": ["Manchester United", "Man United"],
  Spurs: ["Tottenham"],
  "Nottm Forest": ["Nottingham Forest", "Nott'm Forest"],
  "C Palace": ["Crystal Palace", "Palace"],
  "Aston Villa": ["Villa"],
  Brighton: ["Brighton & Hove Albion"],
  Newcastle: ["Newcastle United"],
  Leeds: ["Leeds United"],
  Hull: ["Hull City"],
  Coventry: ["Coventry City"],
  Ipswich: ["Ipswich Town"],
  Wolves: ["Wolverhampton"],
  "West Ham": ["West Ham United"],
  Leicester: ["Leicester City"],
  Southampton: ["Saints"],
}

export function isTeamSport(sport: string): sport is TeamSport {
  return (TEAM_SPORTS as readonly string[]).includes(sport)
}

export function sportLabel(sport: string): string {
  if (sport === "football") return "Premier League"
  if (sport === "basketball") return "NBA"
  return sport
}

export function teamTerms(sport: string, team: string): string[] {
  const extra = sport === "football" ? (FOOTBALL_ALIASES[team] ?? []) : []
  return [team, ...extra]
}

function escape(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

export function mentions(text: string, terms: string[]): boolean {
  return terms.some((term) => new RegExp(`(^|[^A-Za-z])${escape(term)}([^A-Za-z]|$)`, "i").test(text))
}

export function teamKey(ref: TeamRef): string {
  return `${ref.sport}:${ref.team}`
}
