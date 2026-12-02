"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { canWrite, currentUser, ensureAdmin, loginAccount, logoutAccount, registerAccount, requireUser } from "@/lib/auth"
import { httpUrl, saveOriginal, storeImage } from "@/lib/posts"
import { prisma } from "@/lib/prisma"
import { refreshAll, refreshFeed } from "@/lib/refresh"
import { isTeamSport } from "@/lib/teams"

export type FormState = { error: string }

export async function refreshLine(): Promise<void> {
  await refreshAll()
  revalidatePath("/", "layout")
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  await ensureAdmin()
  const error = await registerAccount({
    username: String(formData.get("username") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  })
  if (error) return { error }
  redirect("/")
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  await ensureAdmin()
  const error = await loginAccount(String(formData.get("identity") ?? ""), String(formData.get("password") ?? ""))
  if (error) return { error }
  redirect("/")
}

export async function logout(): Promise<void> {
  await logoutAccount()
  redirect("/")
}

export async function saveStory(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser()
  if (!canWrite(user.role)) return { error: "Ask an admin to make you a writer." }
  const typedUrl = String(formData.get("image_url") ?? "")
  const typed = httpUrl(typedUrl)
  if (typedUrl.trim() && !typed) return { error: "Image address must be a full http or https link." }
  let id = 0
  try {
    const file = formData.get("image_file")
    const uploaded = file instanceof File ? await storeImage(file) : null
    id = await saveOriginal(user, {
      id: Number(formData.get("id") ?? 0),
      title: String(formData.get("title") ?? ""),
      body: String(formData.get("body") ?? ""),
      topicId: Number(formData.get("topic_id") ?? 0),
      image: uploaded ?? typed,
    })
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save that story." }
  }
  revalidatePath("/")
  revalidatePath(`/article/${id}`)
  redirect(`/article/${id}`)
}

export async function deleteStory(formData: FormData): Promise<void> {
  const user = await requireUser()
  const id = Number(formData.get("article_id") ?? 0)
  const existing = await prisma.article.findUnique({ where: { id } })
  const allowed =
    existing !== null &&
    existing.kind === "original" &&
    (user.role === "admin" || existing.userId === user.id)
  if (!allowed) return
  await prisma.bookmark.deleteMany({ where: { articleId: id } })
  await prisma.star.deleteMany({ where: { articleId: id } })
  await prisma.article.delete({ where: { id } })
  revalidatePath("/")
  revalidatePath("/profile")
  revalidatePath("/admin")
  revalidatePath(`/article/${id}`)
  redirect("/profile")
}

export async function toggleMark(formData: FormData): Promise<void> {
  const user = await requireUser()
  const articleId = Number(formData.get("articleId") ?? 0)
  const kind = String(formData.get("kind") ?? "")
  const key = { userId_articleId: { userId: user.id, articleId } }
  const data = { userId: user.id, articleId }
  if (kind === "bookmark") {
    const existing = await prisma.bookmark.findUnique({ where: key })
    if (existing) await prisma.bookmark.delete({ where: key })
    else await prisma.bookmark.create({ data })
  } else if (kind === "star") {
    const existing = await prisma.star.findUnique({ where: key })
    if (existing) await prisma.star.delete({ where: key })
    else await prisma.star.create({ data })
  } else {
    return
  }
  revalidatePath(`/article/${articleId}`)
  revalidatePath("/profile")
}

export async function toggleFollow(formData: FormData): Promise<void> {
  const user = await requireUser()
  const sport = String(formData.get("sport") ?? "")
  const team = String(formData.get("team") ?? "").trim()
  if (!isTeamSport(sport) || !team || team.length > 80) return
  const key = { userId_sport_team: { userId: user.id, sport, team } }
  const existing = await prisma.follow.findUnique({ where: key })
  if (existing) await prisma.follow.delete({ where: key })
  else await prisma.follow.create({ data: { userId: user.id, sport, team } })
  revalidatePath("/")
  revalidatePath("/profile")
  revalidatePath("/match/[id]", "page")
}

export async function savePrediction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await currentUser()
  if (!user) return { error: "Log in to make a prediction." }
  const fixtureId = String(formData.get("fixture_id") ?? "")
  const fixture = await prisma.fixture.findUnique({ where: { id: fixtureId } })
  if (!fixture || !isTeamSport(fixture.sport) || !fixture.away) return { error: "That match is not open for predictions." }
  if (fixture.status !== "pre" || fixture.kickoff.getTime() <= Date.now()) {
    return { error: "Predictions closed at kickoff." }
  }
  let pick: { homeGoals: number | null; awayGoals: number | null; winner: string | null }
  if (fixture.sport === "football") {
    const home = String(formData.get("home_goals") ?? "").trim()
    const away = String(formData.get("away_goals") ?? "").trim()
    if (!/^\d{1,2}$/.test(home) || !/^\d{1,2}$/.test(away)) return { error: "Enter a score for both teams, 0 to 99." }
    pick = { homeGoals: Number(home), awayGoals: Number(away), winner: null }
  } else {
    const winner = String(formData.get("winner") ?? "")
    if (winner !== "home" && winner !== "away") return { error: "Pick a winner." }
    pick = { homeGoals: null, awayGoals: null, winner }
  }
  const snapshot = { sport: fixture.sport, home: fixture.home, away: fixture.away, kickoff: fixture.kickoff }
  await prisma.prediction.upsert({
    where: { userId_fixtureId: { userId: user.id, fixtureId: fixture.id } },
    update: { ...snapshot, ...pick },
    create: { userId: user.id, fixtureId: fixture.id, ...snapshot, ...pick },
  })
  revalidatePath(`/match/${fixture.id}`)
  revalidatePath("/league")
  return { error: "" }
}

export async function dismissAway(): Promise<void> {
  const user = await requireUser()
  await prisma.user.update({ where: { id: user.id }, data: { awaySince: null } })
  revalidatePath("/")
}

async function requireAdmin() {
  const user = await requireUser()
  if (user.role !== "admin") redirect("/")
  return user
}

export async function setRole(formData: FormData): Promise<void> {
  const admin = await requireAdmin()
  const role = String(formData.get("role") ?? "")
  const userId = Number(formData.get("user_id") ?? 0)
  if (role !== "reader" && role !== "writer" && role !== "admin") return
  if (userId === admin.id && role !== "admin") return
  await prisma.user.update({ where: { id: userId }, data: { role } })
  revalidatePath("/admin")
}

export async function decideStory(formData: FormData): Promise<void> {
  await requireAdmin()
  const id = Number(formData.get("article_id") ?? 0)
  const action = String(formData.get("action") ?? "")
  if (action === "approve") {
    await prisma.article.updateMany({
      where: { id, status: "pending" },
      data: { status: "published", publishedAt: new Date() },
    })
  }
  if (action === "reject") {
    await prisma.article.updateMany({ where: { id, status: "pending" }, data: { status: "rejected" } })
  }
  if (action === "hide") {
    await prisma.article.updateMany({ where: { id, hiddenAt: null }, data: { hiddenAt: new Date() } })
  }
  revalidatePath("/")
  revalidatePath("/admin")
  revalidatePath(`/article/${id}`)
}

export async function addFeed(formData: FormData): Promise<void> {
  await requireAdmin()
  const url = String(formData.get("feed_url") ?? "").trim()
  const topicId = Number(formData.get("topic_id") ?? 0)
  if (!/^https?:\/\//i.test(url)) return
  const topic = await prisma.topic.findUnique({ where: { id: topicId } })
  if (!topic) return
  const host = (() => {
    try {
      return new URL(url).host
    } catch {
      return "Feed"
    }
  })()
  const feed = await prisma.feed.upsert({
    where: { url },
    update: { topicId },
    create: { title: host.slice(0, 255), url, topicId },
  })
  await refreshFeed(feed.id)
  revalidatePath("/")
  revalidatePath("/admin")
}

export async function pullFeed(formData: FormData): Promise<void> {
  await requireAdmin()
  const feedId = Number(formData.get("feed_id") ?? 0)
  const topicId = Number(formData.get("topic_id") ?? 0)
  if (topicId > 0) await prisma.feed.update({ where: { id: feedId }, data: { topicId } })
  await refreshFeed(feedId)
  revalidatePath("/")
  revalidatePath("/admin")
}
