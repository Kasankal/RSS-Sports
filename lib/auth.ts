import { randomBytes } from "crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import bcrypt from "bcryptjs"
import { prisma } from "@/lib/prisma"

const COOKIE = "rss_session"
const WEEK = 7 * 24 * 60 * 60

export type Account = {
  id: number
  username: string
  email: string
  role: string
}

export function canWrite(role: string): boolean {
  return role === "writer" || role === "admin"
}

export async function ensureAdmin(): Promise<void> {
  const existing = await prisma.user.findUnique({ where: { username: "admin" } })
  if (existing) return
  await prisma.user.create({
    data: {
      username: "admin",
      email: "admin@rss.sports",
      passwordHash: await bcrypt.hash("sportsadmin", 10),
      role: "admin",
    },
  })
}

export async function currentUser(): Promise<Account | null> {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (!token) return null
  const session = await prisma.session.findUnique({
    where: { id: token },
    include: { user: true },
  })
  if (!session || session.expiresAt.getTime() < Date.now()) {
    if (session) await prisma.session.delete({ where: { id: token } }).catch(() => undefined)
    return null
  }
  const { id, username, email, role } = session.user
  return { id, username, email, role }
}

async function startSession(userId: number): Promise<void> {
  const id = randomBytes(32).toString("hex")
  await prisma.session.create({
    data: { id, userId, expiresAt: new Date(Date.now() + WEEK * 1000) },
  })
  const jar = await cookies()
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: WEEK,
    secure: process.env.NODE_ENV === "production",
  })
}

export async function registerAccount(input: {
  username: string
  email: string
  password: string
  confirm: string
}): Promise<string | null> {
  const username = input.username.trim()
  const email = input.email.trim().toLowerCase()
  if (!/^[A-Za-z0-9_]{3,50}$/.test(username)) {
    return "Username must be 3–50 characters: letters, numbers, and underscores."
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return "Enter a valid email address."
  }
  if (input.password.length < 8) return "Password must be at least 8 characters."
  if (input.password.length > 72) return "Password must be 72 characters or fewer."
  if (input.password !== input.confirm) return "Passwords do not match."

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username }, { email }] },
  })
  if (existing?.username.toLowerCase() === username.toLowerCase()) return "That username is already taken."
  if (existing?.email.toLowerCase() === email) return "That email is already registered."

  const user = await prisma.user.create({
    data: { username, email, passwordHash: await bcrypt.hash(input.password, 10) },
  })
  await startSession(user.id)
  return null
}

export async function loginAccount(identity: string, password: string): Promise<string | null> {
  const name = identity.trim()
  if (!name || !password) return "Enter your username or email and your password."
  const user = await prisma.user.findFirst({
    where: { OR: [{ username: name }, { email: name.toLowerCase() }] },
  })
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return "Those details do not match an account."
  }
  await startSession(user.id)
  return null
}

export async function logoutAccount(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(COOKIE)?.value
  if (token) await prisma.session.delete({ where: { id: token } }).catch(() => undefined)
  jar.delete(COOKIE)
}

export async function requireUser(): Promise<Account> {
  const user = await currentUser()
  if (!user) redirect("/login")
  return user
}
