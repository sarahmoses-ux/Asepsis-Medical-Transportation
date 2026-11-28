import mongoose from 'mongoose'
import {z} from 'zod'
import {Staff,roles} from './models.mjs'
import {passwordHash} from './security.mjs'

const [email,role='Administrator'] = process.argv.slice(2)
const input = []
for await (const chunk of process.stdin) input.push(chunk)
const password = Buffer.concat(input).toString().replace(/\r?\n$/,'')
const account = z.object({email:z.email(),role:z.enum(roles),password:z.string().min(14).max(128)}).parse({email,role,password})
await mongoose.connect(process.env.MONGODB_URI)
try {
  await Staff.create({...account,email:account.email.toLowerCase(),password:passwordHash(account.password)})
  console.log('Staff account created.')
} finally {
  await mongoose.disconnect()
}
