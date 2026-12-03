const ENV_REFERENCE = /^process\.env\.([A-Za-z_][A-Za-z0-9_]*)$/

export function getEnv(name, fallback) {
  let value = process.env[name]
  const visited = new Set([name])

  while (typeof value === 'string') {
    const reference = value.trim().match(ENV_REFERENCE)
    if (!reference) break
    const target = reference[1]
    if (visited.has(target)) return fallback
    visited.add(target)
    value = process.env[target]
  }

  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}
