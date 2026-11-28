import express from 'express'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import mongoose from 'mongoose'
import {randomUUID} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {z} from 'zod'
import {settings,services,locations,nav,extraPages,statuses} from '../shared/content.mjs'
import {submissionSchemas,contentSchemas} from '../shared/validation.mjs'
import {Staff,Session,Submission,Content,Audit} from './models.mjs'
import {metadata} from './seo.mjs'
import {digest,token,passwordHash,verifyPassword,seal,open} from './security.mjs'

const app = express()
const production = process.env.NODE_ENV === 'production'
const origin = new URL(process.env.SITE_ORIGIN || 'http://localhost:5173').origin
const mode = process.env.INTAKE_MODE || 'off'
const key = Buffer.from(process.env.DATA_KEY || '','base64')
const intakeDays = Number(process.env.INTAKE_RETENTION_DAYS || 90)
const auditDays = Number(process.env.AUDIT_RETENTION_DAYS || 365)
const daysFromNow = days => new Date(Date.now() + days * 86400000)
if (!['off','synthetic','live'].includes(mode)) throw new Error('Invalid intake mode')
if (production && !origin.startsWith('https://')) throw new Error('HTTPS site origin required')
if (production && mode === 'synthetic') throw new Error('Synthetic intake is restricted to development')
if (mode !== 'off' && (!process.env.MONGODB_URI || key.length !== 32)) throw new Error('Intake requires MongoDB and a 32-byte data key')
if (mode === 'live' && (!production || process.env.PRIVACY_REVIEW_APPROVED !== 'true' || !process.env.INTAKE_RETENTION_DAYS || !process.env.AUDIT_RETENTION_DAYS)) throw new Error('Live intake requires production and approved privacy and retention configuration')
if (![intakeDays,auditDays].every(value=>Number.isInteger(value) && value>0 && value<=3650)) throw new Error('Invalid retention period')
if (process.env.MONGODB_URI) {
  await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000})
  await Promise.all([Staff,Session,Submission,Content,Audit].map(model=>model.init()))
}
const dbReady = () => mongoose.connection.readyState === 1
app.disable('x-powered-by')
app.set('trust proxy',Number(process.env.TRUST_PROXY_HOPS || 0))
app.use(helmet({
  strictTransportSecurity:production ? undefined : false,
  contentSecurityPolicy:{directives:{
    'upgrade-insecure-requests':production ? [] : null,
    'style-src':["'self'","'unsafe-inline'",'https://fonts.googleapis.com'],
    'font-src':["'self'",'https://fonts.gstatic.com'],
    'img-src':["'self'",'data:','https://tile.openstreetmap.org'],
    'frame-src':['https://maps.google.com']
  }}
}))
const ok = (res,data,code=200) => res.status(code).json({data})
const fail = (res,code,message) => res.status(code).json({error:{message}})
const limit = max => rateLimit({windowMs:15*60000,limit:max,standardHeaders:'draft-8',legacyHeaders:false,handler:(_req,res)=>fail(res,429,'Too many requests. Try again later.')})
app.use('/api',limit(250),express.json({limit:'24kb'}),(req,res,next)=>{
  res.set('Cache-Control','no-store')
  if (!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('origin') !== origin) return fail(res,403,'Request origin rejected.')
  next()
})
const schemaFor = (schemas,name) => Object.hasOwn(schemas,name) ? schemas[name] : undefined
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
async function publicContent() {
  const groups = {settings:{...settings},services:[...services],locations:[...locations],jobs:[],fleet:[],testimonials:[],team:[]}
  if (dbReady()) {
    for (const {kind,slug,value} of await Content.find().lean()) {
      if (kind === 'settings') Object.assign(groups.settings,value)
      else if (Array.isArray(groups[kind])) {
        groups[kind] = groups[kind].filter(item=>item.slug!==slug)
        groups[kind].push({...value,slug})
      }
    }
  }
  for (const kind of Object.keys(groups).filter(kind=>kind!=='settings')) {
    groups[kind] = groups[kind].filter(item=>
      (item.published || (kind==='services' && !production)) && (kind!=='testimonials' || item.authorized))
  }
  return {...groups,mode:dbReady()?mode:'off',origin,preview:!production}
}
app.get('/api/content',async (_req,res)=>ok(res,await publicContent()))
app.post('/api/intake/:kind',limit(20),async (req,res)=>{
  const {kind} = req.params
  const schema = schemaFor(submissionSchemas,kind)
  if (!schema) return fail(res,404,'Form not found.')
  if (mode==='off' || !dbReady()) return fail(res,503,'Online submissions are currently closed.')
  const result = schema.safeParse(req.body)
  if (!result.success) return fail(res,422,result.error.issues[0].message)
  const inputs = result.data
  if (kind==='rides' && (inputs.service||inputs.area)) {
    const catalog = await publicContent()
    if ((inputs.service&&!catalog.services.some(item=>item.slug===inputs.service)) ||
        (inputs.area&&!catalog.locations.some(item=>item.slug===inputs.area))) return fail(res,422,'This service or area is no longer available. Open a new ride request.')
  }
  if (kind==='rides' && inputs.date < new Date(Date.now()-12*3600000).toISOString().slice(0,10)) return fail(res,422,'Choose a current or future pickup date.')
  const requestKey = z.uuid().safeParse(req.get('idempotency-key'))
  if (!requestKey.success) return fail(res,400,'A request key is required.')
  const idempotency = digest(kind + requestKey.data + JSON.stringify(inputs))
  const reference = 'ASE-' + randomUUID().replaceAll('-','').slice(0,16).toUpperCase()
  let record
  try {
    record = await Submission.findOneAndUpdate({idempotency},{$setOnInsert:{
      reference,kind,payload:seal(inputs,key,reference),status:statuses[0],expiresAt:daysFromNow(intakeDays)
    }},{upsert:true,new:true})
  } catch (error) {
    if (error.code!==11000) throw error
    record = await Submission.findOne({idempotency})
    if (!record) throw error
  }
  return ok(res,{reference:record.reference},201)
})
const cookie = 'asepsis_staff'
const cookieOptions = {httpOnly:true,sameSite:'strict',secure:production,path:'/api'}
const cookieToken = req => req.headers.cookie?.split(/;\s*/).find(value=>value.startsWith(cookie+'='))?.slice(cookie.length+1)
const fallbackHash = passwordHash(token())
async function audit(actor,action,target) {
  await Audit.create({actor,action,target,expiresAt:daysFromNow(auditDays)})
}
app.post('/api/auth/login',limit(10),async (req,res)=>{
  if (!dbReady()) return fail(res,503,'Staff sign-in is unavailable.')
  const credentials = z.strictObject({email:z.email().max(254),password:z.string().min(1).max(128)}).safeParse(req.body)
  if (!credentials.success) return fail(res,400,'Enter a valid email and password.')
  const staff = await Staff.findOne({email:credentials.data.email.toLowerCase(),active:true})
  if (!verifyPassword(credentials.data.password,staff?.password||fallbackHash)||!staff) return fail(res,401,'Invalid email or password.')
  const prior = cookieToken(req)
  if (prior) await Session.deleteOne({hash:digest(prior)})
  const session = token()
  await Session.create({staff:staff.id,hash:digest(session),expiresAt:new Date(Date.now()+8*3600000)})
  await audit(staff.id,'sign-in','staff')
  res.cookie(cookie,session,{...cookieOptions,maxAge:8*3600000})
  return ok(res,{role:staff.role})
})
app.use(['/api/auth/me','/api/auth/logout','/api/admin'],async (req,res,next)=>{
  const provided = cookieToken(req)
  if (!provided || !dbReady()) return fail(res,401,'Sign in to continue.')
  const session = await Session.findOne({hash:digest(provided),expiresAt:{$gt:new Date()}}).populate('staff')
  if (!session?.staff?.active) return fail(res,401,'Sign in to continue.')
  req.staff = session.staff
  req.staffSession = session
  next()
})
const recordPermissions = {
  Administrator:['rides','partners','careers','contact'],
  'Operations Manager':['rides','partners','careers','contact'],
  Dispatcher:['rides'],
  'Customer Support':['contact']
}
const canPublish = staff => staff.role==='Administrator'||staff.role==='Operations Manager'
app.get('/api/auth/me',async (req,res)=>{
  const queues = recordPermissions[req.staff.role]
  const pending = await Submission.aggregate([
    {$match:{kind:{$in:queues},status:statuses[0],expiresAt:{$gt:new Date()}}},
    {$group:{_id:'$kind',count:{$sum:1}}}
  ])
  return ok(res,{role:req.staff.role,queues,canPublish:canPublish(req.staff),pending:Object.fromEntries(pending.map(item=>[item._id,item.count]))})
})
app.post('/api/auth/logout',async (req,res)=>{
  await req.staffSession.deleteOne()
  res.clearCookie(cookie,cookieOptions)
  return ok(res,{signedOut:true})
})
const filters = z.object({page:z.coerce.number().int().min(1).max(10000).default(1),q:z.string().trim().max(48).default(''),status:z.enum(statuses).optional()})
app.get('/api/admin/queues/:kind',async (req,res)=>{
  const {kind} = req.params
  if (!recordPermissions[req.staff.role].includes(kind)) return fail(res,403,'Queue access denied.')
  const parsed = filters.safeParse(req.query)
  if (!parsed.success) return fail(res,400,'Invalid queue filters.')
  const {page,q,status} = parsed.data
  const filter = {kind,expiresAt:{$gt:new Date()}}
  if (status) filter.status=status
  if (q) filter.reference={$regex:q.replace(/[^a-z0-9-]/gi,'').toUpperCase()||'^$'}
  const [items,total] = await Promise.all([
    Submission.find(filter).select('reference status createdAt').sort({createdAt:-1,_id:-1}).skip((page-1)*20).limit(20).lean(),
    Submission.countDocuments(filter)
  ])
  return ok(res,{items,page,pages:Math.max(1,Math.ceil(total/20))})
})
app.param('reference',(req,res,next,reference)=>{
  if (!/^ASE-[A-F0-9]{16}$/.test(reference)) return fail(res,404,'Request not found.')
  next()
})
async function authorizedSubmission(req,res,next) {
  const record = await Submission.findOne({reference:req.params.reference,kind:{$in:recordPermissions[req.staff.role]},expiresAt:{$gt:new Date()}})
  if (!record) return fail(res,404,'Request not found.')
  req.record = record
  next()
}
app.get('/api/admin/records/:reference',authorizedSubmission,async (req,res)=>{
  const record = req.record
  if (key.length!==32) return fail(res,503,'Record decryption is unavailable.')
  const {privacy,requestingFor,...operational} = open(record.payload,key,record.reference)
  if (req.staff.role==='Dispatcher') delete operational.email
  await audit(req.staff.id,'record-viewed',record.reference)
  return ok(res,{reference:record.reference,status:record.status,kind:record.kind,history:record.history,details:req.staff.role==='Dispatcher'?operational:{...operational,...(requestingFor?{requestingFor}:{})}})
})
const rideTransitions = {
  'Pending Review':['Under Review','Cancelled'],
  'Under Review':['Confirmed','Cancelled'],
  Confirmed:['Assigned','Cancelled'],
  Assigned:['In Progress','Confirmed','Cancelled'],
  'In Progress':['Completed','Cancelled'],
  Completed:[],Cancelled:[]
}
app.patch('/api/admin/records/:reference',authorizedSubmission,async (req,res)=>{
  const record = req.record
  const parsed = z.strictObject({status:z.enum(statuses)}).safeParse(req.body)
  if (!parsed.success) return fail(res,422,'Invalid status.')
  const status = parsed.data.status
  const options = record.kind==='rides'?rideTransitions[record.status]:({
    'Pending Review':['Under Review','Cancelled'],'Under Review':['Completed','Cancelled']
  }[record.status]||[])
  if (!options?.includes(status)) return fail(res,409,'That status change is unavailable.')
  if (req.staff.role==='Dispatcher' && !['Assigned','In Progress','Completed'].includes(status)) return fail(res,403,'An operations manager must make this change.')
  const updated = await Submission.updateOne({_id:record.id,status:record.status},{$set:{status},$push:{history:{actor:req.staff.id,from:record.status,to:status,at:new Date()}}})
  if (!updated.modifiedCount) return fail(res,409,'The request changed. Refresh and try again.')
  return ok(res,{status})
})
app.get('/api/admin/content/:kind',async (req,res)=>{
  if (!canPublish(req.staff)) return fail(res,403,'Content access denied.')
  const {kind} = req.params
  if (!schemaFor(contentSchemas,kind)) return fail(res,404,'Content type not found.')
  const defaults = kind==='services'?services:kind==='locations'?locations:kind==='settings'?[{...settings,slug:'business'}]:[]
  const records = await Content.find({kind}).sort({slug:1}).lean()
  return ok(res,[...defaults.filter(item=>!records.some(record=>record.slug===item.slug)),...records.map(({slug,value})=>({...value,slug}))])
})
app.put('/api/admin/content/:kind/:slug',async (req,res)=>{
  if (!canPublish(req.staff)) return fail(res,403,'Content access denied.')
  const {kind,slug} = req.params
  const schema = schemaFor(contentSchemas,kind)
  if (!schema || !slugPattern.test(slug) || slug.length>80 || (kind==='settings'&&slug!=='business')) return fail(res,404,'Content type not found.')
  const result = schema.safeParse(req.body)
  if (!result.success) return fail(res,422,result.error.issues.map(issue=>issue.path.join('.')+' '+issue.message).join(' '))
  if (kind==='testimonials'&&result.data.published&&!result.data.authorized) return fail(res,422,'Publication requires authorization.')
  await Content.findOneAndUpdate({kind,slug},{$set:{value:result.data},$push:{history:{actor:req.staff.id,at:new Date()}}},{upsert:true})
  return ok(res,{slug,...result.data})
})
app.use('/api',(_req,res)=>fail(res,404,'Endpoint not found.'))
app.get('/robots.txt',(_req,res)=>res.type('text').send(production?'User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: '+origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n'))
app.get('/sitemap.xml',async (_req,res)=>{
  const content = await publicContent()
  const paths = [...nav,...extraPages].map(([path])=>path).concat(content.services.filter(item=>item.published).map(item=>'/services/'+item.slug),content.locations.map(item=>'/service-areas/'+item.slug))
  res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>'<url><loc>'+origin+path+'</loc></url>').join('')+'</urlset>')
})
const dist = resolve('dist')
if (existsSync(resolve(dist,'index.html'))) {
  const shell = readFileSync(resolve(dist,'index.html'),'utf8')
  app.use(express.static(dist,{index:false,maxAge:production?'1h':0}))
  app.get('/{*path}',async (req,res)=>{
    const content = await publicContent()
    const {known,tags} = metadata(req.path,content,production)
    return res.status(known?200:404).type('html').send(shell.replace(/<!-- page-metadata-start -->[\s\S]*?<!-- page-metadata-end -->/,()=>tags))
  })
}
app.use((error,_req,res,_next)=>{
  if (error.type==='entity.parse.failed') return fail(res,400,'Invalid JSON.')
  if (error.type==='entity.too.large') return fail(res,413,'Request is too large.')
  console.error('Request failed',error.name,error.code||'')
  return fail(res,500,'The request could not be completed.')
})
app.listen(Number(process.env.PORT||3001),error=>{
  if (error) throw error
  console.log('Asepsis API listening.')
})
