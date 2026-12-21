/** Corner radii in use at the 360-wide design size. Multiply by `u` in createStyles. */
export const radius = {
  tile: 14, // icon tiles, inputs, alerts
  card: 16, // InfoCard, ReasonOption, EntryList, ShortcutGrid icons
  cardLarge: 20, // report detail cards, hint cards
  panel: 22, // card settings panels, report list items
  dialog: 24, // ConfirmDialog, PillButton
} as const;

export type Radius = keyof typeof radius;
