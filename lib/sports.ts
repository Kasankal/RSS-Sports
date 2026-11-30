export type SportFeed = {
  title: string
  url: string
}

export type Sport = {
  slug: string
  name: string
  feeds: SportFeed[]
}

export const SPORTS: Sport[] = [
  {
    slug: "football",
    name: "Football",
    feeds: [{ title: "BBC Football", url: "https://feeds.bbci.co.uk/sport/football/rss.xml" }],
  },
  {
    slug: "basketball",
    name: "Basketball",
    feeds: [{ title: "BBC Basketball", url: "https://feeds.bbci.co.uk/sport/basketball/rss.xml" }],
  },
  {
    slug: "formula-1",
    name: "Formula 1",
    feeds: [{ title: "BBC Formula 1", url: "https://feeds.bbci.co.uk/sport/formula1/rss.xml" }],
  },
  {
    slug: "rugby",
    name: "Rugby",
    feeds: [{ title: "BBC Rugby Union", url: "https://feeds.bbci.co.uk/sport/rugby-union/rss.xml" }],
  },
  {
    slug: "tennis",
    name: "Tennis",
    feeds: [{ title: "BBC Tennis", url: "https://feeds.bbci.co.uk/sport/tennis/rss.xml" }],
  },
  {
    slug: "athletics",
    name: "Athletics",
    feeds: [{ title: "BBC Athletics", url: "https://feeds.bbci.co.uk/sport/athletics/rss.xml" }],
  },
]

export function sportBySlug(slug: string): Sport | undefined {
  return SPORTS.find((sport) => sport.slug === slug)
}
