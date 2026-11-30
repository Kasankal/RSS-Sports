import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { RegisterForm } from "@/components/auth-forms"
import { currentUser } from "@/lib/auth"

export const metadata: Metadata = { title: "Register" }

async function RegisterPanel() {
  await connection()
  if (await currentUser()) redirect("/")
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">Account</p>
      <h1 className="font-display text-5xl font-semibold text-chalk">Create account</h1>
      <p className="mt-2 text-muted">Readers can bookmark and star. An admin can make you a writer.</p>
      <RegisterForm />
      <p className="mt-4 text-sm text-muted">
        Already registered? <Link href="/login" className="text-turf">Log in</Link>
      </p>
    </main>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted">Opening register…</p>}>
      <RegisterPanel />
    </Suspense>
  )
}
