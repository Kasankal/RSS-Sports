import { connection } from "next/server"
import { Header } from "@/components/header"
import { currentUser } from "@/lib/auth"

export async function SiteHeader() {
  await connection()
  const user = await currentUser()
  return <Header user={user ? { username: user.username, role: user.role } : null} />
}
