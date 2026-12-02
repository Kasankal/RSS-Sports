import { prisma } from "@/lib/prisma"

const GAP = 60 * 60 * 1000

export async function visitWindow(userId: number): Promise<Date | null> {
  const row = await prisma.user.findUnique({ where: { id: userId }, select: { seenAt: true, awaySince: true } })
  if (!row) return null
  const now = new Date()
  if (row.seenAt && now.getTime() - row.seenAt.getTime() > GAP) {
    await prisma.user.update({ where: { id: userId }, data: { seenAt: now, awaySince: row.seenAt } })
    return row.seenAt
  }
  await prisma.user.update({ where: { id: userId }, data: { seenAt: now } })
  return row.awaySince
}
