const levels = ['debug', 'info', 'warn', 'error'] as const
type LogLevel = (typeof levels)[number]

const priorities: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

const configuredLevel = process.env.LOG_LEVEL?.toLowerCase()
const minimumLevel: LogLevel = levels.find(level => level === configuredLevel) ?? 'info'

function serializeFields(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      key,
      value instanceof Error
        ? { name: value.name, message: value.message, stack: value.stack }
        : value,
    ]),
  )
}

export function log(
  level: LogLevel,
  event: string,
  fields: Record<string, unknown> = {},
): void {
  if (priorities[level] < priorities[minimumLevel]) return

  const record = JSON.stringify({
    ...serializeFields(fields),
    timestamp: new Date().toISOString(),
    level,
    service: 'sync',
    event,
  })

  if (level === 'error') console.error(record)
  else if (level === 'warn') console.warn(record)
  else if (level === 'debug') console.debug(record)
  else console.info(record)
}

if (configuredLevel && !levels.includes(configuredLevel as LogLevel)) {
  log('warn', 'logging.invalid_level', { configuredLevel, fallback: 'info' })
}
