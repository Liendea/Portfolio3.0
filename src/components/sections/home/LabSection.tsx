import styles from '@/components/sections/home/home.module.scss'

type Props = {
  label?: string
  /** Crosshair cursor over the canvas (LAB 01) */
  crosshair?: boolean
  children: React.ReactNode
}

/** A full-width lab interlude: an interactive canvas with a ruled label below. */
export function LabSection({ label, crosshair = false, children }: Props) {
  const className = [styles.lab, styles.labInteractive, crosshair && styles.labCrosshair].filter(Boolean).join(' ')
  return (
    <section className={className}>
      {children}
      <p className={styles.labLabel}>{label}</p>
    </section>
  )
}
