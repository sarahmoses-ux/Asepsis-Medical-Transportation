import {useEffect,useState,type FormEvent} from 'react'
import {Link} from 'react-router-dom'
import {statuses} from '../shared/content.mjs'
import {api,errorText} from './data'
import {PageHead} from './public'

type Staff = {role:string;queues:string[];canPublish:boolean;pending:Record<string,number>}
type Row = {reference:string;status:string;createdAt:string}
type Queue = {items:Row[];pages:number}
type RecordDetail = Omit<Row,'createdAt'> & {kind:string;details:Record<string,string|boolean>;history:{at:string;from:string;to:string;actor:string}[]}
type ContentItem = {slug:string;[key:string]:unknown}
const queues:Record<string,string> = {rides:'Transportation requests',partners:'Partnership inquiries',careers:'Employment inquiries',contact:'Contact messages'}
const contentTypes = ['settings','services','locations','jobs','fleet','testimonials','team']
const label = (key:string) => key.replace(/([A-Z])/g,' $1').replace(/^./,letter=>letter.toUpperCase())
function Alert({error}:{error:string}) {return error?<p className="error" role="alert">{error}</p>:null}
function Login({onLogin}:{onLogin:()=>Promise<void>}) {
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const submit = async (event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    setBusy(true)
    setError('')
    try {await api('auth/login',{method:'POST',body:JSON.stringify(fields)});await onLogin()}
    catch (error){setError(errorText(error))}
    finally {setBusy(false)}
  }
  return <form className="form-card staff-login" onSubmit={submit}><h2>Staff sign-in</h2><div className="field"><label htmlFor="staff-email">Work email</label><input id="staff-email" type="email" name="email" required autoComplete="username"/></div><div className="field"><label htmlFor="staff-password">Password</label><input id="staff-password" type="password" name="password" required autoComplete="current-password"/></div><Alert error={error}/><button disabled={busy} className="button">{busy?'Signing in…':'Sign In'}</button></form>
}
function QueuePanel({kind,staff,onUpdate}:{kind:string;staff:Staff;onUpdate:()=>void}) {
  const [queue,setQueue] = useState<Queue>()
  const [page,setPage] = useState(1)
  const [q,setQ] = useState('')
  const [status,setStatus] = useState('')
  const [revision,setRevision] = useState(0)
  const [record,setRecord] = useState<RecordDetail>()
  const [change,setChange] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  useEffect(()=>{
    const controller = new AbortController()
    const query = new URLSearchParams({page:String(page),q,...(status?{status}:{})})
    api<Queue>('admin/queues/'+kind+'?'+query,{signal:controller.signal}).then(setQueue).catch(error=>{if(!controller.signal.aborted)setError(errorText(error))})
    return ()=>controller.abort()
  },[kind,page,q,status,revision])
  const show = async (reference:string)=>{
    setError('')
    setBusy(true)
    try {setRecord(await api<RecordDetail>('admin/records/'+reference));setChange('')}
    catch(error){setError(errorText(error))}
    finally{setBusy(false)}
  }
  const update = async (event:FormEvent)=>{
    event.preventDefault()
    if(!record||!change)return
    setBusy(true)
    setError('')
    try {
      await api('admin/records/'+record.reference,{method:'PATCH',body:JSON.stringify({status:change})})
      setRevision(revision+1)
      onUpdate()
      await show(record.reference)
    }
    catch(error){setError(errorText(error))}
    finally{setBusy(false)}
  }
  const transitions:Record<string,string[]> = {'Pending Review':['Under Review','Cancelled'],'Under Review':[kind==='rides'?'Confirmed':'Completed','Cancelled'],Confirmed:['Assigned','Cancelled'],Assigned:['In Progress','Confirmed','Cancelled'],'In Progress':['Completed','Cancelled']}
  const next = record?(transitions[record.status]||[]).filter(value=>staff.role!=='Dispatcher'||['Assigned','In Progress','Completed'].includes(value)):[]
  return <section className="form-card"><h2>{queues[kind]}</h2><Alert error={error}/><form className="filter-grid" onSubmit={event=>{event.preventDefault();setPage(1);setQ(String(new FormData(event.currentTarget).get('q')||''))}}>
    <div className="field"><label htmlFor="staff-search">Request reference</label><input id="staff-search" name="q" type="search" maxLength={48}/></div><div className="field"><label htmlFor="staff-status">Filter by status</label><select id="staff-status" value={status} onChange={event=>{setStatus(event.target.value);setPage(1)}}><option value="">All statuses</option>{statuses.map(status=><option key={status}>{status}</option>)}</select></div><button className="button">Search</button></form>
    <div className="table-scroll"><table><thead><tr><th>Reference</th><th>Status</th><th>Received</th><th>Details</th></tr></thead><tbody>{queue?.items.map(item=><tr key={item.reference}><td>{item.reference}</td><td>{item.status}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td><td><button type="button" className="plain-action" disabled={busy} onClick={()=>void show(item.reference)}>View <span className="sr-only">{item.reference}</span></button></td></tr>)}</tbody></table></div>
    {!queue?<p>Loading queue…</p>:!queue.items.length?<p>No matching records.</p>:null}
    {queue&&<div className="actions"><button type="button" className="button secondary" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span>Page {page} of {queue.pages}</span><button type="button" className="button secondary" disabled={page>=queue.pages} onClick={()=>setPage(page+1)}>Next</button></div>}
    {record&&<section className="record"><div className="section-heading"><h3>{record.reference}</h3><button className="plain-action" onClick={()=>setRecord(undefined)}>Close details</button></div><p>{record.status}</p><dl className="review">{Object.entries(record.details).map(([key,value])=><div key={key}><dt>{label(key)}</dt><dd>{typeof value==='boolean'?(value?'Yes':'No'):value||'—'}</dd></div>)}</dl>
    {next.length>0&&<form onSubmit={update} className="filter-grid"><div className="field"><label htmlFor="status-update">New status</label><select id="status-update" value={change} onChange={event=>setChange(event.target.value)} required><option value="">Select a status</option>{next.map(value=><option key={value}>{value}</option>)}</select></div><button className="button" disabled={busy}>Update Status</button></form>}
    <h4>Audit history</h4>{record.history.length?<ul>{record.history.map(event=><li key={event.at+event.to}>{new Date(event.at).toLocaleString()} · {event.from} to {event.to} · Staff {event.actor}</li>)}</ul>:<p>No status changes recorded.</p>}
    </section>}
  </section>
}
const draft = (kind:string):Record<string,unknown> => ({
  title:'',description:'',published:false,
  ...(kind==='services'?{icon:'van',image:'/images/hero.jpg'}:{}),
  ...(kind==='locations'?{city:'',county:'',region:'',lat:0,lng:0,serviceSlugs:[]}:{}),
  ...(kind==='fleet'?{specifications:''}:{}),
  ...(kind==='testimonials'?{authorized:false}:{})
})
function ContentPanel({kind,onSave}:{kind:string;onSave:()=>void}) {
  const [records,setRecords] = useState<ContentItem[]>([])
  const [slug,setSlug] = useState('')
  const [editing,setEditing] = useState(false)
  const [newItem,setNewItem] = useState(false)
  const [value,setValue] = useState<Record<string,unknown>>({})
  const [message,setMessage] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  function edit(item:ContentItem) {const {slug,...fields}=item;setSlug(slug);setValue(fields);setEditing(true);setNewItem(false);setMessage('');setError('')}
  useEffect(()=>{
    const controller = new AbortController()
    api<ContentItem[]>('admin/content/'+kind,{signal:controller.signal}).then(items=>{setRecords(items);if(kind==='settings'&&items[0])edit(items[0])}).catch(error=>{if(!controller.signal.aborted)setError(errorText(error))})
    return ()=>controller.abort()
  },[kind])
  const save = async (event:FormEvent)=>{
    event.preventDefault()
    setError('');setMessage('');setBusy(true)
    try {
      const saved = await api<ContentItem>('admin/content/'+kind+'/'+encodeURIComponent(slug),{method:'PUT',body:JSON.stringify({...value,...(kind==='locations'&&typeof value.serviceSlugs==='string'?{serviceSlugs:value.serviceSlugs.split(',').map(item=>item.trim()).filter(Boolean)}:{})})})
      edit(saved)
      setRecords(records=>[...records.filter(item=>item.slug!==saved.slug),saved])
      setMessage('Changes saved.')
      onSave()
    } catch(error){setError(errorText(error))}
    finally{setBusy(false)}
  }
  return <section className="form-card"><h2>{label(kind)}</h2><Alert error={error}/>{kind!=='settings'&&<div className="actions">{records.map(item=><button className="button secondary" key={item.slug} onClick={()=>edit(item)}>{String(item.title)} · {item.published?'Published':'Draft'}</button>)}<button className="button" onClick={()=>{setSlug('');setValue(draft(kind));setEditing(true);setNewItem(true);setMessage('');setError('')}}>Add Entry</button></div>}
  {editing&&<form onSubmit={save}><div className="form-fields">{kind!=='settings'&&<div className="field"><label htmlFor="content-slug">URL slug</label><input id="content-slug" value={slug} onChange={e=>setSlug(e.target.value)} readOnly={!newItem} required pattern="[a-z0-9]+(-[a-z0-9]+)*"/></div>}
    {Object.entries(value).map(([key,field])=>{
      const id='content-'+key
      const set=(next:unknown)=>setValue(current=>({...current,[key]:next}))
      if(typeof field==='boolean')return <label className="check" key={key}><input type="checkbox" checked={field} onChange={e=>set(e.target.checked)}/>{label(key)}</label>
      const formatted=Array.isArray(field)?field.join(', '):String(field)
      return <div className="field" key={key}><label htmlFor={id}>{key==='serviceSlugs'?'Service slugs (comma separated)':label(key)}</label>{['description','mission','vision','introduction','specifications'].includes(key)?<textarea id={id} value={formatted} onChange={e=>set(e.target.value)} rows={3}/>:key==='icon'?<select id={id} value={formatted} onChange={e=>set(e.target.value)}>{['person','chair','calendar','hospital','van'].map(icon=><option key={icon}>{icon}</option>)}</select>:<input id={id} type={typeof field==='number'?'number':'text'} step={typeof field==='number'?'any':undefined} value={formatted} onChange={e=>set(typeof field==='number'?Number(e.target.value):e.target.value)}/>}</div>
    })}
  </div><div className="actions"><button className="button" disabled={busy}>Save Changes</button><span role="status">{message}</span></div></form>}</section>
}
export default function Admin({onSave}:{onSave:()=>void}) {
  const [staff,setStaff] = useState<Staff|null|undefined>()
  const [tab,setTab] = useState('')
  const [error,setError] = useState('')
  async function identify() {
    const user=await api<Staff>('auth/me')
    setStaff(user)
    setTab(user.queues[0]||'settings')
  }
  useEffect(()=>{void identify().catch(()=>setStaff(null))},[])
  function refreshStaff() {
    void api<Staff>('auth/me').then(setStaff).catch(()=>{})
  }
  useEffect(()=>{
    if(!staff?.role)return
    const timer=window.setInterval(refreshStaff,60000)
    return ()=>window.clearInterval(timer)
  },[staff?.role])
  const logout=async()=>{
    try{await api('auth/logout',{method:'POST'});setStaff(null);setError('')}
    catch(error){setError(errorText(error))}
  }
  return <><PageHead title="Staff Dashboard" description="Manage transportation requests, inquiries and website information."/><section className="section mint"><div className="wrap">
  {staff===undefined?<p role="status">Checking your session…</p>:!staff?<Login onLogin={identify}/>:<><div className="section-heading"><p>Signed in as <strong>{staff.role}</strong></p><button className="button secondary" onClick={()=>void logout()}>Sign Out</button></div><Alert error={error}/>
  <div className="dashboard"><nav className="dashboard-nav" aria-label="Dashboard sections">{[...staff.queues,...(staff.canPublish?contentTypes:[])].map(name=><button type="button" key={name} className={tab===name?'selected':''} aria-pressed={tab===name} onClick={()=>setTab(name)}>{queues[name]||label(name)}{staff.pending[name]>0&&<span className="queue-count" aria-label={staff.pending[name]+' pending review'}>{staff.pending[name]}</span>}</button>)}</nav>{staff.queues.includes(tab)?<QueuePanel key={tab} kind={tab} staff={staff} onUpdate={refreshStaff}/>:<ContentPanel key={tab} kind={tab} onSave={onSave}/>}</div></>}
  <p><Link className="text-link" to="/">Return to website</Link></p></div></section></>
}
