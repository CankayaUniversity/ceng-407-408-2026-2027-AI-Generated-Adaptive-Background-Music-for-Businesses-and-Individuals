'use client'

import { ArrowLeftIcon, ArrowRightIcon, PlayIcon } from '@heroicons/react/24/solid'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { NightBackdrop } from '@/components/night-backdrop'
import { signUpAddress } from '@/lib/addresses'

import { GuideNav } from './guide-nav'
import { GuidePage, type Direction } from './guide-page'
import { guideSteps } from './guide-steps'
import styles from './guide.module.css'

type Place = {
  step: number
  direction?: Direction
}

export function Guide() {
  const text = useTranslations()
  const dialog = useRef<HTMLDialogElement>(null)
  const [{ step, direction }, setPlace] = useState<Place>({ step: 0 })
  const { name } = guideSteps[step] ?? guideSteps[0]
  const isLast = step === guideSteps.length - 1

  const open = () => {
    setPlace({ step: 0 })
    dialog.current?.showModal()
  }

  const goTo = (next: number) =>
    setPlace({ step: next, direction: next < step ? 'back' : 'forward' })

  return (
    <>
      <Button onClick={open}>
        {text('landing.howItWorks')}

        <ArrowRightIcon />
      </Button>

      <dialog ref={dialog} className={styles.panel} aria-labelledby="guide-title">
        <div className={styles.screen}>
          <NightBackdrop still />

          <div className={styles.top}>
            <Button onClick={() => dialog.current?.close()}>
              <XMarkIcon />

              {text('player.close')}
            </Button>
          </div>

          <GuideNav current={step} onSelect={goTo} />

          <div className={styles.middle} role="group" aria-labelledby="guide-title" tabIndex={0}>
            <GuidePage key={name} name={name} direction={direction} />
          </div>

          <div className={styles.actions}>
            <Button disabled={step === 0} onClick={() => goTo(step - 1)}>
              <ArrowLeftIcon />

              {text('shared.back')}
            </Button>

            {isLast ? (
              <ButtonLink href={signUpAddress}>
                <PlayIcon />

                {text('landing.start')}
              </ButtonLink>
            ) : (
              <Button onClick={() => goTo(step + 1)}>
                {text('landing.guide.forward')}

                <ArrowRightIcon />
              </Button>
            )}
          </div>
        </div>
      </dialog>
    </>
  )
}
