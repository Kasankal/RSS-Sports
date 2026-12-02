"use client"

import { useActionState } from "react"
import { savePrediction, type FormState } from "@/app/actions"

const empty: FormState = { error: "" }

const box = "w-16 border border-line bg-pitch px-2 py-2 text-center font-mono text-2xl text-chalk outline-none focus:border-turf"

export function PredictForm({
  fixtureId,
  sport,
  home,
  away,
  homeGoals,
  awayGoals,
  winner,
}: {
  fixtureId: string
  sport: string
  home: string
  away: string
  homeGoals: number | null
  awayGoals: number | null
  winner: string | null
}) {
  const [state, action, pending] = useActionState(savePrediction, empty)
  const saved = homeGoals !== null || winner !== null

  return (
    <form action={action} className="mt-3 flex flex-col gap-3">
      <input type="hidden" name="fixture_id" value={fixtureId} />
      {sport === "football" ? (
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-chalk" htmlFor="home_goals">
            {home}
          </label>
          <input id="home_goals" name="home_goals" inputMode="numeric" defaultValue={homeGoals ?? ""} className={box} />
          <span className="font-mono text-muted">–</span>
          <input id="away_goals" name="away_goals" inputMode="numeric" defaultValue={awayGoals ?? ""} className={box} aria-label={away} />
          <span className="text-chalk">{away}</span>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {[
            { value: "home", label: home },
            { value: "away", label: away },
          ].map((side) => (
            <label key={side.value} className="flex items-center gap-2 border border-line px-3 py-2 text-chalk has-[:checked]:border-turf">
              <input type="radio" name="winner" value={side.value} defaultChecked={winner === side.value} className="accent-[#3ddc6a]" />
              {side.label} win
            </label>
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="bg-turf px-4 py-2 font-display text-xl text-pitch disabled:opacity-60">
          {pending ? "Saving…" : saved ? "Update pick" : "Lock in pick"}
        </button>
        {state.error ? <span className="text-sm text-live">{state.error}</span> : null}
      </div>
    </form>
  )
}
