import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { LoginForm } from "@/components/auth-forms"
import { currentUser } from "@/lib/auth"

export const metadata: Metadata = { title: "Log in" }

async function LoginPanel() {
  await connection()
  if (await currentUser()) redirect("/")
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">Account</p>
      <h1 className="font-display text-5xl font-semibold text-chalk">Log in</h1>
      <LoginForm />
      <p className="mt-4 text-sm text-muted">
        No account yet? <Link href="/register" className="text-turf">Register</Link>
      </p>
    </main>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted">Opening login…</p>}>
      <LoginPanel />
    </Suspense>
  )
}
