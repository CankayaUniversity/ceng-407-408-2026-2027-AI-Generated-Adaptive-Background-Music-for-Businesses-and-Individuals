type ExtraFields = Record<string, unknown>

function isObject(value: unknown): value is ExtraFields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readExtraFields(entry: string): ExtraFields | null {
  if (entry.trim() === '') {
    return {}
  }

  try {
    const fields: unknown = JSON.parse(entry)

    return isObject(fields) ? fields : null
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null
    }

    throw error
  }
}

export function writeExtraFields(fields: ExtraFields): string {
  return Object.keys(fields).length === 0 ? '' : JSON.stringify(fields, null, 2)
}
