import type { GithubStats as GithubStatsData } from '@/lib/github'
import { GithubStats } from '@/components/sections/about/GithubStats/GithubStats'
import styles from '@/components/sections/about/about.module.scss'

export function GithubSection({ username, stats }: { username: string; stats: GithubStatsData | null }) {
  if (stats) return <GithubStats stats={stats} />
  // Stats unavailable (no token / API down): keep the plain profile link
  return (
    <section className={styles.row}>
      <h2 className={styles.label}>GitHub</h2>
      <a href={`https://github.com/${username}`} target="_blank" rel="noreferrer">
        @{username} ↗
      </a>
    </section>
  )
}
