import type { Schema } from '@/lib/api/schema-type'

type SavedMail = Schema<'SavedMailAccount'> | null

const usualPort = '587'
const usualSecurity: Schema<'MailAccount'>['security'] = 'starttls'

export function readMailFields(saved: SavedMail) {
  const account = saved?.account

  return {
    server: account?.server ?? '',
    port: String(account?.port ?? usualPort),
    security: account?.security ?? usualSecurity,
    sender: account?.sender ?? '',
    username: account?.username ?? '',
    password: '',
  }
}

export type MailFields = ReturnType<typeof readMailFields>

export function needsPassword(saved: SavedMail, fields: MailFields): boolean {
  if (fields.username.trim() === '') {
    return false
  }

  const old = readMailFields(saved)

  return (
    old.username === '' ||
    old.server !== fields.server.trim() ||
    old.port !== fields.port ||
    old.security !== fields.security
  )
}

export function writeMailAccount(fields: MailFields): Schema<'NewMailAccount'> {
  const username = fields.username.trim() || null

  return {
    server: fields.server.trim(),
    port: Number(fields.port),
    security: fields.security,
    sender: fields.sender.trim(),
    username,
    password: username === null ? null : fields.password || null,
  }
}
