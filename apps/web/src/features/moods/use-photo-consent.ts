import { useMessages } from '@/components/use-messages'
import { api } from '@/lib/api/browser'
import { useMe } from '@/lib/session/session-provider'

export function usePhotoConsent() {
  const preferences = useMe()?.preferences
  const { showProblem } = useMessages()

  const change = api.useMutation('patch', '/api/users/me', {
    onMutate: () => preferences,
    onError: showProblem,
  })

  const answer = change.context === preferences ? change.data?.preferences : undefined

  return {
    isGiven: (answer ?? preferences)?.allows_photos === true,
    isWaiting: change.isPending,

    give: (onGiven: () => void) => {
      change.mutate({ body: { preferences: { allows_photos: true } } }, { onSuccess: onGiven })
    },
  }
}
