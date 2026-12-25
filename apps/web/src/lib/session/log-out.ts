import { landingAddress } from '../addresses'
import { backgroundApi } from '../api/browser'
import { ApiProblem, hasCode } from '../api/problem'
import { forgetEveryone } from '../own-storage'
import { player } from '../player/player'
import { forgetSearches } from '../recent-searches'

const channelName = 'session'

function forgetPerson() {
  player.getState().reset()
  forgetSearches()
  forgetEveryone()
  window.location.assign(landingAddress)
}

export function leaveWithOtherTabs(): () => void {
  const channel = new BroadcastChannel(channelName)

  channel.addEventListener('message', forgetPerson)

  return () => channel.close()
}

export function leaveApp() {
  const channel = new BroadcastChannel(channelName)

  channel.postMessage('left')
  channel.close()
  forgetPerson()
}

function hasNoSession(problem: unknown): boolean {
  return (problem instanceof ApiProblem && problem.status === 401) || hasCode(problem, 'blocked')
}

export async function logOut(): Promise<void> {
  try {
    await backgroundApi.POST('/api/auth/logout')
  } catch (problem) {
    if (!hasNoSession(problem)) {
      throw problem
    }
  }

  leaveApp()
}
