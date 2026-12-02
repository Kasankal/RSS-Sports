import { toggleFollow } from "@/app/actions"

export function FollowButton({
  sport,
  team,
  following,
  label,
}: {
  sport: string
  team: string
  following: boolean
  label?: string
}) {
  return (
    <form action={toggleFollow} className="inline">
      <input type="hidden" name="sport" value={sport} />
      <input type="hidden" name="team" value={team} />
      <button
        type="submit"
        className={
          following
            ? "border border-turf bg-turf px-3 py-1 text-sm text-pitch"
            : "border border-line px-3 py-1 text-sm text-chalk hover:border-turf hover:text-turf"
        }
      >
        {label ?? team}
        {following ? " ✓" : " +"}
      </button>
    </form>
  )
}
