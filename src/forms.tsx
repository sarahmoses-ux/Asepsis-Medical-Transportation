import {useEffect,useRef,useState} from 'react'
import {Link,useSearchParams} from 'react-router-dom'
import {useForm,type FieldErrors,type FieldValues,type Path,type UseFormRegister} from 'react-hook-form'
import {zodResolver} from '@hookform/resolvers/zod'
import {z} from 'zod'
import {CheckCircle2} from 'lucide-react'
import {organizationTypes,ride,rolesOfInterest,submissionSchemas} from '../shared/validation.mjs'
import {api,errorText,useSite} from './data'
import {PageHead} from './public'

type FieldSpec<T> = {name:Path<T>; label:string; type?:string; options?:readonly string[]; autocomplete?:string}
function Field<T extends FieldValues>({field,register,errors}:{field:FieldSpec<T>;register:UseFormRegister<T>;errors:FieldErrors<T>}) {
  const problem = errors[field.name]?.message
  const id = 'field-'+field.name
  const attrs = {id,'aria-invalid':Boolean(problem),'aria-describedby':problem?id+'-error':undefined, ...register(field.name)}
  if (field.type === 'checkbox') return <div><label className="check"><input type="checkbox" {...attrs}/>{field.label}</label>{problem&&<p id={id+'-error'} className="error">{String(problem)}</p>}</div>
  return <div className="field"><label htmlFor={id}>{field.label}</label>{field.options?<select {...attrs}><option value="">Choose an option</option>{field.options.map(option=><option key={option}>{option}</option>)}</select>:field.type==='textarea'?<textarea {...attrs} rows={4} maxLength={1500}/>:<input {...attrs} type={field.type||'text'} autoComplete={field.autocomplete} maxLength={field.type==='email'?254:180}/>}
    {problem&&<p id={id+'-error'} className="error">{String(problem)}</p>}
  </div>
}
function IntakeNotice() {
  const {mode} = useSite()
  return mode==='live'?null:<p className="notice" role="status">{mode==='synthetic'?'Development testing only. Enter synthetic information.':'Online submissions are currently closed. Please leave personal and trip details out of this preview.'}</p>
}
function Receipt({reference,rideRequest}:{reference:string;rideRequest?:boolean}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(()=>heading.current?.focus(),[])
  return <section className="form-card receipt"><CheckCircle2 size={38}/><h2 tabIndex={-1} ref={heading}>{rideRequest?'Transportation request received':'Inquiry received'}</h2><p>Your reference is <strong>{reference}</strong>.</p>{rideRequest&&<p>Keep this reference for your records. Your ride is reserved once our scheduling team confirms it.</p>}<Link className="button" to="/">Return Home</Link></section>
}
type Ride = z.input<typeof ride>
const rideSteps: {title:string;fields:FieldSpec<Ride>[]}[] = [
  {title:'Contact information',fields:[{name:'name',label:'Full name',autocomplete:'name'},{name:'phone',label:'Phone number',type:'tel',autocomplete:'tel'},{name:'email',label:'Email address',type:'email',autocomplete:'email'},{name:'requestingFor',label:'Requesting for',options:['Myself','Another person']}]},
  {title:'Trip information',fields:[{name:'pickup',label:'Pickup address'},{name:'destination',label:'Destination address'},{name:'date',label:'Preferred pickup date',type:'date'},{name:'time',label:'Preferred pickup time',type:'time'},{name:'trip',label:'Trip type',options:['One way','Round trip']},{name:'recurring',label:'Request recurring transportation',type:'checkbox'}]},
  {title:'Transportation requirements',fields:[{name:'mobility',label:'Transportation type',options:['Ambulatory','Wheelchair']},{name:'caregiver',label:'A caregiver will accompany me',type:'checkbox'},{name:'assistance',label:'Accessibility assistance',options:['None','Door-to-vehicle assistance','Mobility aid assistance','Discuss with scheduling team']}]},
  {title:'Review and submission',fields:[]}
]
function useSubmission(kind:string) {
  const [reference,setReference] = useState('')
  const [failure,setFailure] = useState('')
  const requestKey = useRef<string>(undefined)
  const send = async (data:unknown) => {
    setFailure('')
    try {
      requestKey.current ??= crypto.randomUUID()
      const response = await api<{reference:string}>('intake/'+kind,{method:'POST',body:JSON.stringify(data),headers:{'Idempotency-Key':requestKey.current}})
      setReference(response.reference)
    } catch (error) {setFailure(errorText(error))}
  }
  return {reference,failure,send}
}
export function Schedule() {
  const {mode,services,locations} = useSite()
  const [params] = useSearchParams()
  const service = services.find(item=>item.slug===params.get('service'))
  const area = locations.find(item=>item.slug===params.get('area'))
  const [step,setStep] = useState(0)
  const sectionTitle = useRef<HTMLHeadingElement>(null)
  const {reference,failure,send} = useSubmission('rides')
  const form = useForm<Ride>({resolver:zodResolver(ride),defaultValues:{recurring:false,caregiver:false,mobility:service?.icon==='chair'?'Wheelchair':'Ambulatory',assistance:'None'}})
  const {register,formState:{errors,isSubmitting},trigger,handleSubmit,getValues} = form
  useEffect(()=>{if(step>0)sectionTitle.current?.focus()},[step])
  const next = async () => {
    if (await trigger(rideSteps[step].fields.map(field=>field.name),{shouldFocus:true})) setStep(step+1)
  }
  const submit = handleSubmit(async data=>send({...data,service:service?.slug,area:area?.slug}))
  return <><PageHead title="Schedule a Ride" description="Request non-emergency transportation for a scheduled healthcare trip."/><section className="section mint"><div className="wrap form-layout"><aside><h2>Plan your ride</h2><p>Allow time for our team to review availability and confirm your pickup.</p>{service&&<p><strong>Service inquiry</strong><br/>{service.title}</p>}{area&&<p><strong>Service area</strong><br/>{area.title}</p>}<ol className="form-steps">{rideSteps.map((part,index)=><li key={part.title} aria-current={step===index?'step':undefined}><span>{index+1}</span>{part.title}</li>)}</ol><Link className="text-link" to="/contact">Need help? Contact our team</Link></aside>
  {reference?<Receipt reference={reference} rideRequest/>:<form className="form-card" noValidate onSubmit={event=>{if(step<3){event.preventDefault();void next()}else void submit(event)}}>
    <IntakeNotice/><h2 ref={sectionTitle} tabIndex={-1}>{rideSteps[step].title}</h2><fieldset disabled={mode==='off'||isSubmitting}><legend className="sr-only">{rideSteps[step].title}</legend><div className="form-fields">
      {rideSteps[step].fields.map(field=><Field key={field.name} field={field} register={register} errors={errors}/>)}
      {step===3&&<><dl className="review">{rideSteps.flatMap(part=>part.fields).map(({name,label})=>{const value=getValues(name);return <div key={name}><dt>{label}</dt><dd>{typeof value==='boolean'?(value?'Yes':'No'):value}</dd></div>})}</dl><p>Read our <Link className="text-link" to="/privacy" target="_blank" rel="noopener">Privacy Policy (opens in a new tab)</Link>. Enter only the requested scheduling details.</p><Field<Ride> field={{name:'privacy',label:'I acknowledge the privacy notice.',type:'checkbox'}} register={register} errors={errors}/></>}
      </div><div className="actions">{step>0&&<button className="button secondary" type="button" onClick={()=>{setStep(step-1);if(step===1)sectionTitle.current?.focus()}}>Back</button>}<button className="button" type="submit">{isSubmitting?'Submitting…':step<3?'Continue':'Submit Request'}</button></div>
      </fieldset>{failure&&<p role="alert" className="error">{failure}</p>}
  </form>}</div></section></>
}

type Kind = 'partners'|'careers'|'contact'
type InquiryValues = Record<string,string>
const personFields:FieldSpec<InquiryValues>[] = [{name:'name',label:'Full name',autocomplete:'name'},{name:'email',label:'Email address',type:'email',autocomplete:'email'},{name:'phone',label:'Phone number',type:'tel',autocomplete:'tel'}]
const messageField = {name:'message',label:'Message',type:'textarea'}
const inquiryFields:Record<Kind,FieldSpec<InquiryValues>[]> = {
  partners:[{name:'organization',label:'Organization name',autocomplete:'organization'},...personFields.map(field=>({...field,label:{name:'Contact person',email:'Business email',phone:'Phone number'}[field.name]||field.label})),{name:'organizationType',label:'Organization type',options:organizationTypes},{name:'volume',label:'Estimated transportation requirements'},messageField],
  careers:[...personFields,{name:'role',label:'Role of interest',options:rolesOfInterest},messageField],
  contact:[...personFields.map(field=>field.name==='phone'?{...field,label:'Phone number (optional)'}:field),messageField]
}
export function Inquiry({kind,title}:{kind:Kind;title:string}) {
  const {mode,jobs} = useSite()
  const [params] = useSearchParams()
  const role = params.get('role')
  const options = [...new Set([...jobs.map(job=>job.title),...rolesOfInterest])]
  const {reference,failure,send} = useSubmission(kind)
  const schema = submissionSchemas[kind] as unknown as z.ZodType<InquiryValues,InquiryValues>
  const {register,handleSubmit,setValue,formState:{errors,isSubmitting}} = useForm<InquiryValues>({
    resolver:zodResolver(schema),defaultValues:{phone:'',...(kind==='careers'?{role:''}:{})}
  })
  useEffect(()=>{if(kind==='careers'&&role&&jobs.some(job=>job.title===role))setValue('role',role)},[role,kind,jobs,setValue])
  if (reference) return <Receipt reference={reference}/>
  return <form className="form-card" id={kind==='careers'?'employment-inquiry':undefined} onSubmit={handleSubmit(send)} noValidate>
    <h2>{title}</h2><IntakeNotice/><p>Keep passenger information and medical details out of your message.</p>
    <fieldset disabled={mode==='off'||isSubmitting}><legend className="sr-only">{title}</legend><div className="form-fields">{inquiryFields[kind].map(field=><Field key={field.name} field={field.name==='role'?{...field,options}:field} register={register} errors={errors}/>)}</div><p><Link className="text-link" to="/privacy">Privacy Policy</Link></p><button className="button" type="submit">{isSubmitting?'Submitting…':'Send Inquiry'}</button></fieldset>
    {failure&&<p role="alert" className="error">{failure}</p>}
  </form>
}
