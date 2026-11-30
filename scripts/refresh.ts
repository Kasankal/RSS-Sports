import { refreshAll } from "../lib/refresh"

refreshAll()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
