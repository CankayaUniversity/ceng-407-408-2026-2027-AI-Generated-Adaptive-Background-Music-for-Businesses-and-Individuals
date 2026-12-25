'use client'

import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

import { IconButton } from './icon-button'
import { TextField, type TextFieldProps } from './text-field'

type PasswordFieldProps = Omit<TextFieldProps, 'autoComplete' | 'end' | 'type'> & {
  autoComplete: 'current-password' | 'new-password'
}

export function PasswordField(field: PasswordFieldProps) {
  const text = useTranslations('shared')
  const [isShown, setIsShown] = useState(false)

  return (
    <TextField
      {...field}
      type={isShown ? 'text' : 'password'}
      autoCapitalize="none"
      spellCheck={false}
      end={
        <IconButton
          label={text(isShown ? 'hidePassword' : 'showPassword')}
          Icon={isShown ? EyeSlashIcon : EyeIcon}
          onClick={() => setIsShown(!isShown)}
        />
      }
    />
  )
}
