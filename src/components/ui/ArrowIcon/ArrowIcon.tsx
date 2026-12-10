import styles from '@/components/ui/ArrowIcon/ArrowIcon.module.scss'

/** Outlined → arrow from the Figma design (12 × 10.45), coloured with currentColor. */
export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className ? `${styles.arrow} ${className}` : styles.arrow}
      viewBox="0 0 11.54 10.05"
      aria-hidden
    >
      <path d="M6.514 10.046 5.651 9.194 9.205 5.64H0V4.407h9.205L5.651.863 6.514 0l5.024 5.023-5.024 5.023Z" />
    </svg>
  )
}
