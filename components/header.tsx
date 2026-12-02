"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { logout } from "@/app/actions"
import { SPORTS } from "@/lib/sports"

export type HeaderUser = { username: string; role: string } | null

const LINKS = [
  { href: "/", label: "All" },
  ...SPORTS.map((sport) => ({ href: `/sport/${sport.slug}`, label: sport.name })),
  { href: "/fixtures", label: "Fixtures" },
  { href: "/table", label: "Table" },
  { href: "/league", label: "League" },
]

function active(path: string, href: string): boolean {
  if (href === "/") return path === "/"
  return path === href || path.startsWith(`${href}/`)
}

export function Header({ user }: { user: HeaderUser }) {
  const path = usePathname()
  const params = useSearchParams()
  const q = params.get("q") ?? ""

  return (
    <header className="border-b border-line bg-pitch">
      <div className="mx-auto flex max-w-[1600px] items-center gap-4 px-4 py-3">
        <Link href="/" className="font-display text-3xl leading-none font-semibold tracking-wide text-chalk">
          <span className="text-turf">RSS</span> SPORTS
        </Link>
        <form action="/" className="ml-auto flex min-w-0 flex-1 justify-end sm:max-w-md">
          <label className="sr-only" htmlFor="q">
            Search stories
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Search stories"
            className="w-full border border-line bg-panel px-3 py-2 text-sm text-chalk outline-none placeholder:text-muted focus:border-turf"
          />
        </form>
        <div className="flex shrink-0 items-center gap-3 font-display text-lg tracking-wide">
          {user ? (
            <>
              <Link href="/profile" className="text-chalk hover:text-turf">
                {user.username}
              </Link>
              {user.role === "writer" || user.role === "admin" ? (
                <Link href="/write" className="text-chalk hover:text-turf">
                  Write
                </Link>
              ) : null}
              {user.role === "admin" ? (
                <Link href="/admin" className="text-chalk hover:text-turf">
                  Admin
                </Link>
              ) : null}
              <form action={logout}>
                <button type="submit" className="text-muted hover:text-chalk">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-chalk hover:text-turf">
                Log in
              </Link>
              <Link href="/register" className="text-turf">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="mx-auto flex max-w-[1600px] gap-1 overflow-x-auto px-4 pb-3">
        {LINKS.map((link) => {
          const on = active(path, link.href)
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`shrink-0 px-3 py-1 font-display text-lg tracking-wide ${
                on ? "bg-turf text-pitch" : "text-chalk hover:text-turf"
              }`}
            >
              {link.label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
