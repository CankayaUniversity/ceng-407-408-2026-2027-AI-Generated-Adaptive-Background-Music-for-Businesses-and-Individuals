export type CopyResult = 'blocked' | 'copied'

export type ShareResult = 'blocked' | 'closed' | 'shared'

export async function copyText(text: string): Promise<CopyResult> {
  if (!('clipboard' in navigator)) {
    return 'blocked'
  }

  try {
    await navigator.clipboard.writeText(text)

    return 'copied'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      return 'blocked'
    }

    throw error
  }
}

export function canShare(): boolean {
  return 'share' in navigator
}

export async function shareLink(link: { title: string; url: string }): Promise<ShareResult> {
  try {
    await navigator.share(link)

    return 'shared'
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return 'closed'
    }

    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      return 'blocked'
    }

    throw error
  }
}
