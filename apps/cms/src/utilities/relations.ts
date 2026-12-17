/**
 * Extracts a scalar document ID from a Payload relationship value (either an ID
 * string/number or a populated relation object `{ id }`).
 */
export function extractRelationId(val: unknown): string | number | undefined {
  if (typeof val === 'object' && val !== null && 'id' in val) {
    const id = (val as { id?: unknown }).id
    if (typeof id === 'string' || typeof id === 'number') return id
  }
  if (typeof val === 'string' || typeof val === 'number') {
    return val
  }
  return undefined
}
