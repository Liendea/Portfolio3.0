import { cacheLife, cacheTag } from 'next/cache'

export type GithubLanguage = { name: string; percentage: number }
/** 0 = none … 4 = most active quartile, as GitHub colours its calendar */
export type ContributionLevel = 0 | 1 | 2 | 3 | 4
export type ContributionDay = { date: string; count: number; level: ContributionLevel }
export type GithubStats = {
  /** All contributions (commits, PRs, issues, reviews) in the last 12 months */
  contributions: number
  /** The contribution calendar: one array of 7 days (Sun–Sat) per week, oldest first */
  weeks: ContributionDay[][]
  /** Top languages by code size across owned, non-fork repos */
  languages: GithubLanguage[]
}

type LanguageEdge = { size: number; node: { name: string } }
type CalendarLevel = 'NONE' | 'FIRST_QUARTILE' | 'SECOND_QUARTILE' | 'THIRD_QUARTILE' | 'FOURTH_QUARTILE'
const LEVELS: Record<CalendarLevel, ContributionLevel> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
}
type StatsResponse = {
  data?: {
    user: {
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: number
          weeks: { contributionDays: { date: string; contributionCount: number; contributionLevel: CalendarLevel }[] }[]
        }
      }
      repositories: { nodes: { languages: { edges: LanguageEdge[] } }[] }
    } | null
  }
  errors?: { message: string }[]
}

const QUERY = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount contributionLevel } }
        }
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
        nodes {
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name } }
          }
        }
      }
    }
  }
`

/**
 * GitHub stats via GraphQL (needs GITHUB_TOKEN, read-only). Returns null if anything
 * fails, so the page renders the plain profile link instead of erroring.
 */
export async function getGithubStats(login: string, top = 5): Promise<GithubStats | null> {
  try {
    return await fetchGithubStats(login, top)
  } catch (error) {
    console.error('GitHub stats unavailable:', error instanceof Error ? error.message : error)
    return null
  }
}

/**
 * Cached for hours — the numbers move slowly and the API is rate limited. Throws on
 * failure so a bad response (e.g. an expired token) is never cached; the next request
 * simply tries again.
 */
async function fetchGithubStats(login: string, top: number): Promise<GithubStats> {
  'use cache'
  cacheLife('hours')
  cacheTag('github')

  const token = process.env.GITHUB_TOKEN
  if (!token) throw new Error('GITHUB_TOKEN is missing')

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  })
  if (!res.ok) throw new Error(`GitHub API ${res.status} ${res.statusText}`)

  const { data, errors } = (await res.json()) as StatsResponse
  if (errors?.length || !data?.user) throw new Error(`GitHub GraphQL: ${errors?.map((e) => e.message).join('; ') ?? 'user not found'}`)

  const sizes = new Map<string, number>()
  for (const repo of data.user.repositories.nodes) {
    for (const { size, node } of repo.languages.edges) sizes.set(node.name, (sizes.get(node.name) ?? 0) + size)
  }
  const total = [...sizes.values()].reduce((sum, n) => sum + n, 0)
  const languages = [...sizes]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([name, size]) => ({ name, percentage: total ? Math.round((size / total) * 1000) / 10 : 0 }))

  const calendar = data.user.contributionsCollection.contributionCalendar
  const weeks = calendar.weeks.map((week) =>
    week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount, level: LEVELS[day.contributionLevel] })),
  )

  return { contributions: calendar.totalContributions, weeks, languages }
}
