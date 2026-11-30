import type { Metadata } from "next"
import { connection } from "next/server"
import { Suspense } from "react"
import { loadBoardData } from "@/lib/desk"

export const metadata: Metadata = { title: "Premier League" }

async function TableBoard() {
  await connection()
  const { standings } = await loadBoardData()

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-6">
      <p className="font-mono text-xs tracking-[0.2em] text-turf uppercase">The table</p>
      <h1 className="font-display text-5xl font-semibold tracking-wide text-chalk">Premier League</h1>
      {standings.length === 0 ? (
        <p className="mt-6 text-muted">The table has not landed yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto border border-line">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="bg-panel font-mono text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">Team</th>
                <th className="px-3 py-2">P</th>
                <th className="px-3 py-2">W</th>
                <th className="px-3 py-2">D</th>
                <th className="px-3 py-2">L</th>
                <th className="px-3 py-2">GD</th>
                <th className="px-3 py-2">Pts</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((row) => (
                <tr key={row.id} className="border-t border-line">
                  <td className="px-3 py-2 font-mono text-muted">{row.position}</td>
                  <td className="px-3 py-2 text-chalk">{row.team}</td>
                  <td className="px-3 py-2 font-mono">{row.played}</td>
                  <td className="px-3 py-2 font-mono">{row.won}</td>
                  <td className="px-3 py-2 font-mono">{row.drawn}</td>
                  <td className="px-3 py-2 font-mono">{row.lost}</td>
                  <td className="px-3 py-2 font-mono">{row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}</td>
                  <td className="px-3 py-2 font-mono text-amber">{row.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default function TablePage() {
  return (
    <Suspense fallback={<p className="mx-auto max-w-[1600px] px-4 py-10 text-muted">Loading the table…</p>}>
      <TableBoard />
    </Suspense>
  )
}
