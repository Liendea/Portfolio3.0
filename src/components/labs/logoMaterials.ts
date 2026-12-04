/** The surfaces the visitor can pick in LAB 02. Order = order of the buttons. */
export const LOGO_MATERIALS = [
  { id: 'metal', label: 'Metal' },
  { id: 'chrome', label: 'Chrome' },
  { id: 'snow', label: 'Snow' },
  { id: 'grass', label: 'Grass' },
  { id: 'gloss', label: 'Gloss' },
  { id: 'balloon', label: 'Balloon' },
] as const

export type LogoMaterialId = (typeof LOGO_MATERIALS)[number]['id']
