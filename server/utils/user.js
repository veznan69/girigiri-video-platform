import { randomBytes } from 'node:crypto'
import md5 from 'md5-node'

export function hashPassword(password, salt) {
  return md5(`${password}${salt}`)
}

export function createSalt() {
  return randomBytes(4).toString('hex')
}

export function toSafeUser(row) {
  if (!row) return null
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    role: row.role,
    avatar: row.avatar,
    bio: row.bio || '',
    banner: row.banner || '',
    createdAt: row.created_at
  }
}
