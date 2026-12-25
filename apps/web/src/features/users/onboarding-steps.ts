export const onboardingSteps = ['username', 'venue', 'music'] as const

export type OnboardingStep = (typeof onboardingSteps)[number]
