'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import type { GithubStats as Stats } from '@/lib/github'
import styles from '@/components/sections/about/GithubStats/GithubStats.module.scss'

gsap.registerPlugin(ScrollTrigger, useGSAP)

const formatInt = (n: number) => Math.round(n).toLocaleString('sv-SE')

/**
 * Contributions counter + language bars. Final values are in the server-rendered markup;
 * when the section scrolls into view the numbers tick up from 0 and the bars fill — once.
 */
export function GithubStats({ stats }: { stats: Stats }) {
  const root = useRef<HTMLElement>(null)
  const calendarScroll = useRef<HTMLDivElement>(null)

  // On narrow screens the calendar scrolls sideways — start at the most recent weeks
  useEffect(() => {
    const el = calendarScroll.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [])

  useGSAP(
    () => {
      if (!root.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const trigger = { trigger: root.current, start: 'top 75%', once: true }

      // Number tickers: tween a proxy and write the formatted value back
      for (const el of root.current.querySelectorAll<HTMLElement>('[data-count]')) {
        const target = Number(el.dataset.count)
        const decimals = Number(el.dataset.decimals ?? 0)
        const proxy = { value: 0 }
        const write = () => {
          el.textContent = decimals ? proxy.value.toFixed(decimals) : formatInt(proxy.value)
        }
        write()
        gsap.to(proxy, { value: target, duration: 1.8, ease: 'expo.out', onUpdate: write, scrollTrigger: trigger })
      }

      // Calendar fills in as a wave, week by week from the oldest
      gsap.from('[data-day]', {
        opacity: 0,
        duration: 0.4,
        ease: 'power1.out',
        stagger: { amount: 1.2, grid: 'auto', axis: 'x', from: 'start' },
        scrollTrigger: trigger,
      })

      gsap.from('[data-bar]', { scaleX: 0, duration: 1.4, ease: 'expo.out', stagger: 0.08, scrollTrigger: trigger })
    },
    { scope: root },
  )

  return (
    <section ref={root} className={styles.stats} aria-label="GitHub stats">
      <div className={styles.summary}>
        <div className={styles.total}>
          <p className={styles.label}>GitHub</p>
          <p className={styles.bigNumber} data-count={stats.contributions}>
            {formatInt(stats.contributions)}
          </p>
          <p className={`${styles.label} ${styles.muted}`}>Contributions — last 12 months</p>
        </div>

        {stats.languages.length > 0 && (
          <div className={styles.languages}>
            <p className={styles.label}>Most used languages</p>
            <ul>
              {stats.languages.map((lang) => (
                <li key={lang.name} className={styles.language}>
                  <span>{lang.name}</span>
                  <span className={styles.track} aria-hidden>
                    <span className={styles.bar} data-bar style={{ width: `${lang.percentage}%` }} />
                  </span>
                  <span className={`${styles.label} ${styles.muted}`}>
                    <span data-count={lang.percentage} data-decimals={1}>
                      {lang.percentage.toFixed(1)}
                    </span>
                    %
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {stats.weeks.length > 0 && (
        <div ref={calendarScroll} className={styles.calendarScroll}>
          <div
            className={styles.calendar}
            style={{ gridTemplateColumns: `repeat(${stats.weeks.length}, 1fr)` }}
            role="img"
            aria-label={`Contribution calendar: ${formatInt(stats.contributions)} contributions in the last 12 months`}
          >
            {stats.weeks.flatMap((week, w) =>
              week.map((day) => (
                <span
                  key={day.date}
                  className={styles.day}
                  data-day
                  data-level={day.level}
                  // First week may start mid-week: pin each day to its weekday row
                  style={{ gridColumn: w + 1, gridRow: new Date(`${day.date}T00:00:00Z`).getUTCDay() + 1 }}
                  title={`${day.count} contribution${day.count === 1 ? '' : 's'} on ${day.date}`}
                />
              )),
            )}
          </div>
        </div>
      )}
      <div className={styles.legend} aria-hidden>
        <span className={styles.label}>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <span key={level} className={styles.day} data-level={level} />
        ))}
        <span className={styles.label}>More</span>
      </div>
    </section>
  )
}
