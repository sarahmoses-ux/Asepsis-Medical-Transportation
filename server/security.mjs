import {createCipheriv,createDecipheriv,createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto'

export const digest = value => createHash('sha256').update(value).digest('hex')
export const token = () => randomBytes(32).toString('base64url')
export function passwordHash(password) {
  const salt = randomBytes(16).toString('hex')
  return salt + ':' + scryptSync(password,salt,64).toString('hex')
}
export function verifyPassword(password,stored) {
  const [salt,hash] = stored.split(':')
  return timingSafeEqual(scryptSync(password,salt,64),Buffer.from(hash,'hex'))
}
export function seal(payload,key,reference) {
  const nonce = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm',key,nonce)
  cipher.setAAD(Buffer.from(reference))
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload)),cipher.final()])
  return Buffer.concat([nonce,cipher.getAuthTag(),encrypted]).toString('base64')
}
export function open(payload,key,reference) {
  const bytes = Buffer.from(payload,'base64')
  const cipher = createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
  cipher.setAAD(Buffer.from(reference))
  cipher.setAuthTag(bytes.subarray(12,28))
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)),cipher.final()]).toString())
}
