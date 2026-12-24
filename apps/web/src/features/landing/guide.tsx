'use client'

import { ArrowLeftIcon, ArrowRightIcon, CheckCircleIcon, PlayIcon } from '@heroicons/react/24/solid'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useRef, useState } from 'react'

import { Button } from '@/components/button'
import { ButtonLink } from '@/components/button-link'
import { NightBackdrop } from '@/components/night-backdrop'

import { GuideNav } from './guide-nav'
import { GuidePicture } from './guide-picture'
import { guidePoints, guideSteps } from './guide-steps'
import styles from './guide.module.css'

export function Guide() {
  const text = useTranslations()
  const dialog = useRef<HTMLDialogElement>(null)
  const [step, setStep] = useState(0)
  const { name } = guideSteps[step] ?? guideSteps[0]
  const isLast = step === guideSteps.length - 1

  const open = () => {
    setStep(0)
    dialog.current?.showModal()
  }

  return (
    <>
      <Button onClick={open}>
        {text('landing.steps.title')}

        <ArrowRightIcon />
      </Button>

      <dialog ref={dialog} className={styles.panel} aria-labelledby="guide-title">
        <div className={styles.screen}>
          <NightBackdrop still />

          <div className={styles.top}>
            <span>
              {text('landing.guide.progress', { step: step + 1, total: guideSteps.length })}
            </span>

            <Button onClick={() => dialog.current?.close()}>
              <XMarkIcon />

              {text('player.close')}
            </Button>
          </div>

          <GuideNav current={step} onSelect={setStep} />

          <div className={styles.middle} role="group" aria-labelledby="guide-title" tabIndex={0}>
            <div key={name} className={styles.page}>
              <div className={styles.picture}>
                <GuidePicture step={name} />
              </div>

              <div className={styles.words}>
                <h2 id="guide-title">{text(`landing.guide.${name}.title`)}</h2>

                <p>{text(`landing.guide.${name}.what`)}</p>

                <ul>
                  {guidePoints.map((point) => (
                    <li key={point}>
                      <CheckCircleIcon aria-hidden="true" />

                      {text(`landing.guide.${name}.points.${point}`)}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className={styles.actions}>
            <Button disabled={step === 0} onClick={() => setStep(step - 1)}>
              <ArrowLeftIcon />

              {text('landing.guide.back')}
            </Button>

            {isLast ? (
              <ButtonLink href="/home">
                <PlayIcon />

                {text('landing.start')}
              </ButtonLink>
            ) : (
              <Button onClick={() => setStep(step + 1)}>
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
