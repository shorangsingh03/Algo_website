// Runtime placeholder safety helpers for ALGORHYTHM 2027 event portals.
// Blocks placeholder tokens from ever rendering in production.

const PLACEHOLDER_PATTERNS: RegExp[] = [
  /x{3,}/i,
  /^add\s+/i,
  /add\s+coordinator/i,
  /placeholder/i,
  /lorem\s+ipsum/i,
  /^tbd$/i,
  /^todo\b/i,
  /91x{4,}/i,
]

export function isPlaceholderValue(value?: string | null): boolean {
  if (value == null) return true
  const trimmed = value.trim()
  if (trimmed.length === 0) return true
  return PLACEHOLDER_PATTERNS.some((rx) => rx.test(trimmed))
}

export function isDisplayableStat(value?: string | null): boolean {
  if (value == null) return false
  const trimmed = value.trim()
  if (trimmed.length === 0) return false
  // "TBA" is an explicit honest fallback; all other placeholder tokens are hidden.
  if (trimmed.toUpperCase() === "TBA") return true
  return !isPlaceholderValue(trimmed)
}

export interface PortalContact {
  role: string
  name: string
  phone: string
}

export function filterValidContacts(contacts: PortalContact[]): PortalContact[] {
  return contacts.filter(
    (c) => !isPlaceholderValue(c.name) && !isPlaceholderValue(c.phone),
  )
}
