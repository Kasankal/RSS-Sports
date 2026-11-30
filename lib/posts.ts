import { randomBytes } from "crypto"
import { mkdir, writeFile } from "fs/promises"
import path from "path"
import { prisma } from "@/lib/prisma"
import type { Account } from "@/lib/auth"
import { canWrite } from "@/lib/auth"

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
}

export async function storeImage(file: File): Promise<string | null> {
  if (file.size === 0) return null
  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Upload a JPG, PNG, WEBP, or GIF under 2 MB.")
  }
  const ext = TYPES[file.type]
  if (!ext) throw new Error("Upload a JPG, PNG, WEBP, or GIF under 2 MB.")
  const name = `${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`
  const dir = path.join(process.cwd(), "public", "uploads")
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()))
  return `/uploads/${name}`
}

export function httpUrl(value: string): string | null {
  const url = value.trim()
  if (!url) return null
  if (!/^https?:\/\//i.test(url) || url.length > 2000) return null
  return url
}

export async function saveOriginal(
  user: Account,
  input: { id: number; title: string; body: string; topicId: number; image: string | null },
): Promise<number> {
  if (!canWrite(user.role)) throw new Error("Ask an admin to make you a writer.")
  const title = input.title.trim()
  const body = input.body.trim()
  if (!title || title.length > 500) throw new Error("Give the article a title, up to 500 characters.")
  if (!body) throw new Error("Write the article before posting it.")
  const topic = await prisma.topic.findUnique({ where: { id: input.topicId } })
  if (!topic) throw new Error("Choose a section.")

  if (input.id > 0) {
    const existing = await prisma.article.findUnique({ where: { id: input.id } })
    const allowed =
      existing &&
      existing.kind === "original" &&
      existing.hiddenAt === null &&
      (user.role === "admin" || existing.userId === user.id)
    if (!allowed || !existing) throw new Error("That article is not yours to edit.")
    await prisma.article.update({
      where: { id: existing.id },
      data: {
        topicId: topic.id,
        title,
        body,
        imageUrl: input.image ?? existing.imageUrl,
      },
    })
    return existing.id
  }

  const created = await prisma.article.create({
    data: {
      kind: "original",
      status: user.role === "admin" ? "published" : "pending",
      userId: user.id,
      topicId: topic.id,
      externalId: `original-${randomBytes(12).toString("hex")}`,
      title,
      body,
      imageUrl: input.image,
      publishedAt: new Date(),
    },
  })
  return created.id
}
