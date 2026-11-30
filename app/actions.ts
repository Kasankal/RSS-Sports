"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { canWrite, currentUser, ensureAdmin, loginAccount, logoutAccount, registerAccount, requireUser } from "@/lib/auth"
import { httpUrl, saveOriginal, storeImage } from "@/lib/posts"
import { prisma } from "@/lib/prisma"
import { refreshAll, refreshFeed } from "@/lib/refresh"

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
