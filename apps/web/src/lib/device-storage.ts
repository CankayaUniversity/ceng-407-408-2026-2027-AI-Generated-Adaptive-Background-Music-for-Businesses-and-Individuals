export function openStorage<Value>(work: (storage: Storage) => Value): Value | null {
  try {
    return work(window.localStorage)
  } catch (error) {
    if (error instanceof DOMException) {
      return null
    }

    throw error
  }
}
