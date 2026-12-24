// Accepts "ocw.mit.edu/..." as well as full links; only web links with a real
// domain are allowed. The browser's URL parser alone would accept text with
// spaces in it ("not a url" becomes a "valid" address), so those are rejected
// up front.
export function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`)
    const isWeb = url.protocol === 'https:' || url.protocol === 'http:'
    return isWeb && url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}
