import { largestPhoto } from './limits'
import { shrinkPhoto } from './photo'

export type PhotoProblem = 'tooLarge' | 'wrongType' | 'unreadable'

type PreparedPhoto = { name: 'ready'; photo: Blob } | { name: PhotoProblem }

export const photoTypes = ['image/jpeg', 'image/png', 'image/webp']

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!photoTypes.includes(file.type)) {
    return { name: 'wrongType' }
  }

  if (file.size > largestPhoto * 1024 * 1024) {
    return { name: 'tooLarge' }
  }

  try {
    return { name: 'ready', photo: await shrinkPhoto(file) }
  } catch (error) {
    if (error instanceof DOMException) {
      return { name: 'unreadable' }
    }

    throw error
  }
}
