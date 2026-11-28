import {z} from 'zod'

const line = z.string().trim().min(2,'Enter at least two characters.').max(180)
const email = z.string().trim().email('Enter a valid email address.').max(254)
const phone = z.string().trim().min(7).max(30).regex(/^[+\d(). -]+$/,'Enter a valid phone number.')
const message = z.string().trim().min(2).max(1500)
export const organizationTypes = ['Hospital','Healthcare network','Skilled nursing facility','Assisted living facility','Dialysis center','Rehabilitation center','Transportation broker','Case management organization','Other']
export const rolesOfInterest = ['NEMT driver','Dispatch coordinator','Transportation coordinator','Customer service representative','Operations','Administration','Other']
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80)
export const ride = z.strictObject({
  name:line,phone,email,requestingFor:z.enum(['Myself','Another person']),
  pickup:line,destination:line,date:z.iso.date(),time:z.iso.time({precision:-1}),
  trip:z.enum(['One way','Round trip']),recurring:z.boolean(),
  mobility:z.enum(['Ambulatory','Wheelchair']),caregiver:z.boolean(),
  assistance:z.enum(['None','Door-to-vehicle assistance','Mobility aid assistance','Discuss with scheduling team']),
  service:slug.optional(),area:slug.optional(),
  privacy:z.literal(true,{error:'Acknowledge the privacy notice to continue.'})
})
export const submissionSchemas = {
  rides:ride,
  partners:z.strictObject({organization:line,name:line,email,phone,organizationType:z.enum(organizationTypes),volume:line,message}),
  careers:z.strictObject({name:line,email,phone,role:line,message}),
  contact:z.strictObject({name:line,email,phone:phone.or(z.literal('')),message})
}
const short = z.string().trim().max(180)
const body = z.string().trim().max(5000)
const publish = {published:z.boolean(),title:line,description:body}
export const contentSchemas = {
  services:z.strictObject({...publish,icon:z.enum(['person','chair','calendar','hospital','van']),image:z.string().regex(/^\/images\/[\w.-]+\.(webp|jpg|png)$/)}),
  locations:z.strictObject({...publish,city:line,county:line,region:line,lat:z.number().min(-90).max(90),lng:z.number().min(-180).max(180),serviceSlugs:z.array(slug).max(30)}),
  jobs:z.strictObject(publish),
  fleet:z.strictObject({...publish,specifications:body}),
  testimonials:z.strictObject({...publish,authorized:z.boolean()}),
  team:z.strictObject(publish),
  settings:z.strictObject({phone:phone.or(z.literal('')),email:email.or(z.literal('')),address:short,hours:short,instagram:z.url({protocol:/^https$/}).or(z.literal('')),linkedin:z.url({protocol:/^https$/}).or(z.literal('')),mission:body,vision:body,introduction:body})
}
