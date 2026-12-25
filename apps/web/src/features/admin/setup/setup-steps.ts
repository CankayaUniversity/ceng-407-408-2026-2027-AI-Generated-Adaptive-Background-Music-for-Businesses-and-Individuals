import type { Schema } from '@/lib/api/schema-type'

type SavedSetup = {
  providers: Schema<'SavedProvider'>[]
  budget: Schema<'Budget'>
  mail: Schema<'SavedMailAccount'> | null
  site: Schema<'SiteChoices'>
}

export const setupSteps = ['photo', 'text', 'music', 'budget', 'mail', 'operator'] as const

export type SetupStep = (typeof setupSteps)[number]

export function findMissingSteps({ providers, budget, mail, site }: SavedSetup): SetupStep[] {
  const hasProvider = (kind: Schema<'SavedProvider'>['settings']['kind']) =>
    providers.some(({ settings }) => settings.kind === kind)

  const isReady: Record<SetupStep, boolean> = {
    photo: hasProvider('photo'),
    text: hasProvider('text'),
    music: hasProvider('music'),
    budget: Number(budget.monthly_budget) > 0,
    mail: mail !== null,
    operator: site.operator !== '' && Boolean(site.contact_email),
  }

  return setupSteps.filter((step) => !isReady[step])
}
