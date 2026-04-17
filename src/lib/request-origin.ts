/**
 * Origin-based CSRF check used by mutating route handlers.
 *
 * Returns true when the request appears to come from our own site
 * (same-origin writes typically omit the Origin header, and cross-origin
 * writes include the attacker's origin).
 *
 * Trailing slashes are normalized on both sides so that a config of
 * "https://promptui.com/" doesn't diverge from a browser-sent
 * "https://promptui.com".
 */
export function isSameOrigin(
  requestOrigin: string | null,
  expectedOrigin: string
): boolean {
  if (!requestOrigin) return true
  const strip = (s: string) => s.replace(/\/$/, '')
  return strip(requestOrigin) === strip(expectedOrigin)
}
