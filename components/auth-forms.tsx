"use client"

import { useActionState } from "react"
import { login, register, type FormState } from "@/app/actions"

const empty: FormState = { error: "" }

const field =
  "mt-1 w-full border border-line bg-pitch px-3 py-2 text-chalk outline-none focus:border-turf"

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, empty)
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      {state.error ? <p className="text-live">{state.error}</p> : null}
      <label className="text-sm text-muted">
        Username
        <input name="username" required minLength={3} maxLength={50} pattern="[A-Za-z0-9_]+" autoComplete="username" className={field} />
      </label>
      <label className="text-sm text-muted">
        Email
        <input name="email" type="email" required maxLength={255} autoComplete="email" className={field} />
      </label>
      <label className="text-sm text-muted">
        Password
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={field} />
      </label>
      <label className="text-sm text-muted">
        Confirm password
        <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={field} />
      </label>
      <button type="submit" disabled={pending} className="bg-turf px-4 py-2 font-display text-xl text-pitch disabled:opacity-60">
        {pending ? "Creating…" : "Create account"}
      </button>
    </form>
  )
}

export function LoginForm() {
  const [state, action, pending] = useActionState(login, empty)
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      {state.error ? <p className="text-live">{state.error}</p> : null}
      <label className="text-sm text-muted">
        Username or email
        <input name="identity" required autoComplete="username" className={field} />
      </label>
      <label className="text-sm text-muted">
        Password
        <input name="password" type="password" required autoComplete="current-password" className={field} />
      </label>
      <button type="submit" disabled={pending} className="bg-turf px-4 py-2 font-display text-xl text-pitch disabled:opacity-60">
        {pending ? "Signing in…" : "Log in"}
      </button>
    </form>
  )
}
