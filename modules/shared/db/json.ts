export function readJson<T>(value: string | null, fallback: T): T {
  if (!value) return fallback
  return JSON.parse(value) as T
}

export function writeJson(value: unknown): string {
  return JSON.stringify(value)
}
