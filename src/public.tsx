import {lazy,Suspense,useEffect,useState} from 'react'
import {Link,NavLink,useLocation,useParams} from 'react-router-dom'
import {Helmet} from 'react-helmet-async'
import {motion,useReducedMotion} from 'framer-motion'
import {Accessibility,Building2,CalendarCheck,CalendarDays,CarFront,ChevronDown,Clock,HeartHandshake,Hospital,Info,Mail,MapPin,Menu,Phone,Route,ShieldCheck,UsersRound,X} from 'lucide-react'
import {audiences,company,emergency,faqs,fleet,nav} from '../shared/content.mjs'
import {type Entry,useSite} from './data'
import {HeroSlideshow} from './hero-slideshow'
const Inquiry = lazy(()=>import('./forms').then(module=>({default:module.Inquiry})))

const CoverageMap = lazy(()=>import('./mapping'))
const icons = {person:UsersRound,chair:Accessibility,calendar:CalendarDays,hospital:Hospital,van:CarFront}
const values = [ [ShieldCheck,'Passenger safety'],[HeartHandshake,'Compassionate assistance'],[CalendarCheck,'Reliable scheduling'],[Accessibility,'Accessible transportation'],[Phone,'Professional communication'],[UsersRound,'Patient dignity'],[Route,'Healthcare accessibility']] as const
const imageAlt:Record<string,string> = {
  '/images/hero.jpg':'Driver beside a wheelchair passenger at an accessible van',
  '/images/passenger.jpg':'Driver speaking with an older passenger outside a clinic',
  '/images/clinic.jpg':'Entrance to a modern outpatient healthcare facility'
}
export function Button({to,children,secondary=false}:{to:string;children:React.ReactNode;secondary?:boolean}) {
  return <Link className={'button'+(secondary?' secondary':'')} to={to}>{children}</Link>
}
export function SEO({title,description,missing=false}:{title:string;description:string;missing?:boolean}) {
  const {origin,preview} = useSite()
  const {pathname} = useLocation()
  const canonical = origin+pathname
  const fullTitle = title+' | '+company
  const structured = {'@context':'https://schema.org','@type':'Organization',name:company,url:origin}
  return <Helmet><title>{fullTitle}</title><meta name="description" content={description}/><link rel="canonical" href={canonical}/><meta property="og:title" content={fullTitle}/><meta property="og:description" content={description}/><meta property="og:url" content={canonical}/><meta property="og:type" content="website"/><meta property="og:image" content={origin+'/images/hero.jpg'}/>{(preview||missing||pathname==='/admin')&&<meta name="robots" content="noindex, nofollow"/>}{pathname==='/'&&<script type="application/ld+json">{JSON.stringify(structured)}</script>}</Helmet>
}
function Logo() {
  return <Link className="brand" to="/" aria-label={company+' home'}><img src="/favicon.svg" width="40" height="40" alt=""/><span><strong>Asepsis</strong><small>MEDICAL TRANSPORTATION</small></span></Link>
}
export function Header() {
  const [open,setOpen] = useState(false)
  const location = useLocation()
  useEffect(()=>setOpen(false),[location.pathname])
  const {settings} = useSite()
  return <header className="site-header" onKeyDown={event=>{if(event.key==='Escape')setOpen(false)}}>
    <div className="utility"><div className="wrap utility-inner">
      <div>{settings.phone&&<a href={'tel:'+settings.phone}><Phone size={14}/>{settings.phone}</a>}{settings.email&&<a href={'mailto:'+settings.email}><Mail size={14}/>{settings.email}</a>}{settings.hours&&<span><Clock size={14}/>{settings.hours}</span>}{!settings.phone&&!settings.email&&!settings.hours&&<span><HeartHandshake size={15}/> Non-Emergency Medical Transportation</span>}</div>
      <div><Link to="/careers">Careers</Link><Link to="/partners">Partner With Us</Link></div>
    </div></div>
    <div className="wrap header-main"><Logo/><button className="menu-toggle" aria-expanded={open} aria-controls="main-nav" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}<span>{open?'Close':'Menu'}</span></button>
      <nav id="main-nav" aria-label="Main navigation" className={open?'main-nav open':'main-nav'} key={location.pathname}>
        {nav.map(([to,label])=><NavLink key={to} to={to} end={to==='/'} onClick={()=>setOpen(false)}>{label}</NavLink>)}
        <Link className="button" to="/schedule" onClick={()=>setOpen(false)}><CalendarDays size={17}/>Schedule a Ride</Link>
      </nav>
    </div>
  </header>
}
export function Footer() {
  const {settings,services} = useSite()
  return <footer><div className="wrap footer-grid">
    <div><Logo/><p>Dependable, compassionate and accessible non-emergency medical transportation.</p></div>
    <div><h2>Explore</h2>{nav.slice(1).map(([to,label])=><Link key={to} to={to}>{label}</Link>)}</div>
    <div><h2>Transportation</h2><Link to="/schedule">Schedule a Ride</Link>{services.slice(0,3).map(s=><Link key={s.slug} to={'/services/'+s.slug}>{s.title}</Link>)}<Link to="/partners">Healthcare Partnerships</Link><Link to="/careers">Careers</Link></div>
    <div><h2>Contact</h2>{settings.phone&&<a href={'tel:'+settings.phone}>{settings.phone}</a>}{settings.email&&<a href={'mailto:'+settings.email}>{settings.email}</a>}{settings.address&&<p>{settings.address}</p>}{settings.hours&&<p>{settings.hours}</p>}<Link to="/contact">Contact Our Team</Link>{settings.instagram&&<a href={settings.instagram}>Instagram</a>}{settings.linkedin&&<a href={settings.linkedin}>LinkedIn</a>}</div>
    </div><div className="wrap footer-bottom"><p>{emergency}</p><div><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms of Service</Link><Link to="/accessibility">Accessibility</Link></div></div></footer>
}
export function PageHead({title,description,eyebrow}:{title:string;description:string;eyebrow?:string}) {
  return <><SEO title={title} description={description}/><section className="page-head"><div className="wrap">{eyebrow&&<span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1><p>{description}</p></div></section></>
}
export function FAQ() {
  return <section className="section"><div className="wrap faq-layout"><div><span className="eyebrow">Trip planning</span><h2>Frequently asked questions</h2></div><div>{faqs.map(([question,answer])=><details key={question}><summary>{question}<ChevronDown size={20}/></summary><p>{answer}</p></details>)}</div></div></section>
}
function Reveal({children,className='',delay=0}:{children:React.ReactNode;className?:string;delay?:number}) {
  const reduced = useReducedMotion()
  return <motion.div className={className} initial={reduced?false:{opacity:0.55,y:22}}
    whileInView={{opacity:1,y:0}} viewport={{once:true,amount:0.15}}
    transition={{duration:reduced?0:0.55,delay:reduced?0:delay,ease:[0.22,1,0.36,1]}}>
    {children}
  </motion.div>
}
function ServiceGrid({items}:{items:Entry[]}) {
  return items.length?<div className="service-grid">{items.map((service,index)=>{
    const Icon=icons[service.icon as keyof typeof icons]||CarFront
    return <Reveal key={service.slug} delay={(index%3)*0.075}><article className="service-card">
      <img src={service.image} alt={imageAlt[service.image||'']||''} loading="lazy" width="600" height="330"/>
      <div><span className="icon-box"><Icon size={23}/></span><h3><Link to={'/services/'+service.slug}>{service.title}</Link></h3><p>{service.description}</p><Link className="text-link" to={'/services/'+service.slug}>Service details</Link></div>
    </article></Reveal>
  })}</div>:<p className="notice">Contact our team to discuss transportation options for your trip.</p>
}
const audienceNeeds = [
  'Plan rides to appointments and share mobility or caregiver seating needs.',
  'Discuss coordinated pickup and transportation after a scheduled discharge.',
  'Plan trips for residents attending appointments and outpatient visits.',
  'Coordinate rides with residents, their caregivers and community staff.',
  'Discuss recurring trips around a treatment schedule.',
  'Plan transportation for scheduled rehabilitation visits.',
  'Discuss referral coordination, trip requirements and scheduling updates.',
  'Discuss transportation availability and referral processes for your network.'
]
function AudienceGrid({detailed=false}:{detailed?:boolean}) {
  return <div className="audience-grid">{audiences.map((title,index)=><article key={title}>{index===0?<UsersRound/>:<Building2/>}<h3>{title}</h3>{detailed&&<p>{audienceNeeds[index]}</p>}</article>)}</div>
}
function Values() {
  return <div className="value-grid">{values.map(([Icon,text])=><div key={text}><Icon size={23}/><strong>{text}</strong></div>)}</div>
}
function FinalCTA() {
  return <section className="closing"><div className="wrap"><h2>Reliable Transportation. <br/>Better Access to Care.</h2><div className="actions"><Button to="/schedule">Request Transportation</Button><Button to="/contact" secondary>Contact Our Team</Button></div></div></section>
}
function Testimonials({items}:{items:Entry[]}) {
  if (!items.length) return null
  return <section className="section"><div className="wrap"><h2>Passenger experiences</h2><div className="audience-grid">{items.map(item=><figure key={item.slug}><blockquote>{item.description}</blockquote><figcaption>{item.title}</figcaption></figure>)}</div></div></section>
}
export function Home() {
  const site = useSite()
  const reduced = useReducedMotion()
  return <>
    <SEO title="Non-Emergency Medical Transportation" description="Dependable, compassionate and accessible rides for scheduled healthcare."/>
    <section className="hero"><HeroSlideshow/>
    <motion.div className="wrap hero-inner" initial={reduced?false:{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:reduced?0:0.45}}>
      <div className="hero-copy"><span className="eyebrow hero-label">Non-Emergency Medical Transportation</span><h1>Healthcare Starts With a <em>Safe Journey.</em></h1><p>Asepsis Medical Transportation connects individuals and healthcare communities with dependable, compassionate and accessible non-emergency medical transportation.</p><div className="actions"><Button to="/schedule"><CalendarDays size={18}/> Schedule a Ride</Button><Button to="/services" secondary>Explore Our Services</Button></div></div>
    </motion.div></section>
    <div className="notice-strip"><div className="wrap"><Info size={18}/><p>Scheduled non-emergency transportation only. For a medical emergency, call <a href="tel:911">911</a>.</p></div></div>
    <section className="section"><Reveal className="wrap split"><img className="split-photo" src="/images/passenger.jpg" alt={imageAlt['/images/passenger.jpg']} loading="lazy" width="768" height="512"/><div><span className="eyebrow">About Asepsis</span><h2>Helping you get to the care you need.</h2><p>{site.settings.introduction}</p><Link to="/about" className="text-link">More About Asepsis</Link></div></Reveal></section>
    <section className="section mint"><div className="wrap"><div className="section-heading"><div><span className="eyebrow">Transportation services</span><h2>Plan a ride for scheduled care</h2></div><Button to="/services" secondary>View All Services</Button></div><ServiceGrid items={site.services.slice(0,3)}/>{site.preview&&site.services.some(item=>!item.published)&&<p className="catalog-note">Proposed services shown for development review.</p>}</div></section>
    <section className="section"><Reveal className="wrap"><span className="eyebrow">Why choose Asepsis</span><h2>What guides every trip</h2><Values/></Reveal></section>
    <section className="section journey-section"><Reveal className="wrap"><span className="eyebrow">From request to arrival</span><h2>How it works</h2><ol className="steps">{['Request transportation','Receive scheduling confirmation','Prepare for pickup','Travel to your destination'].map((step,index)=><li key={step}><span>{index+1}</span><strong>{step}</strong></li>)}</ol><p className="notice">A request becomes a reservation once our scheduling team confirms it.</p></Reveal></section>
    <section className="section"><div className="wrap"><div className="section-heading"><h2>Who we serve</h2><Button to="/who-we-serve" secondary>Explore Who We Serve</Button></div><AudienceGrid/></div></section>
    <section className="partners-band"><img src="/images/clinic.jpg" loading="lazy" alt={imageAlt['/images/clinic.jpg']}/><Reveal className="wrap"><span className="eyebrow">Healthcare partnerships</span><h2>Connecting Healthcare Providers With Dependable Transportation.</h2><Button to="/partners">Become a Partner</Button></Reveal></section>
    <section className="section"><div className="wrap"><h2>Vehicle categories</h2><p>Confirm vehicle availability and specifications with our scheduling team.</p><div className="fleet-grid">{(site.fleet.length?site.fleet:fleet.map(([title,description])=>({title,description,specifications:''}))).map((item,index)=><article key={item.title}>{index<2&&<img src={index===0?'/images/van.jpg':'/images/hero.jpg'} alt={index===0?'Illustrative passenger van':imageAlt['/images/hero.jpg']} loading="lazy"/>}<div><h3>{item.title}</h3><p>{item.description}</p>{item.specifications&&<p>{item.specifications}</p>}</div></article>)}</div></div></section>
    <Testimonials items={site.testimonials}/><FAQ/><FinalCTA/>
  </>
}
export function About() {
  const {settings,team} = useSite()
  return <><PageHead title="About Us" description={settings.introduction}/><section className="section"><div className="wrap split"><img className="split-photo" src="/images/passenger.jpg" alt={imageAlt['/images/passenger.jpg']}/><div><h2>Our mission</h2><p>{settings.mission}</p><h2>Our vision</h2><p>{settings.vision}</p></div></div></section><section className="section mint"><div className="wrap"><h2>Accessible, passenger-centered transportation</h2><p>Tell us about boarding, mobility aids or caregiver seating so our team can discuss what your trip requires.</p><Values/></div></section>{team.length>0&&<section className="section"><div className="wrap"><h2>Our team</h2>{team.map(member=><article key={member.slug}><h3>{member.title}</h3><p>{member.description}</p></article>)}</div></section>}<section className="section"><div className="wrap"><h2>Healthcare partnerships</h2><p>We welcome conversations about referral coordination and recurring rides.</p><Button to="/partners">Partner With Us</Button></div></section><FinalCTA/></>
}
export function Services() {
  const {services,preview} = useSite()
  const {slug} = useParams()
  const service = services.find(s=>s.slug===slug)
  if (slug&&!service) return <Missing/>
  if (service) return <><PageHead title={service.title} description={service.description} eyebrow="Transportation services"/><section className="section"><div className="wrap split"><img className="split-photo" src={service.image} alt={imageAlt[service.image||'']||''}/><div><h2>Plan your trip</h2>{!service.published&&<p className="notice">Proposed service. Availability awaits confirmation.</p>}<p>Share your pickup and destination, preferred time and accessibility needs. Our scheduling team will review your request and confirm availability.</p><Button to={'/schedule?service='+service.slug}>Request Transportation</Button></div></div></section><FAQ/></>
  return <><PageHead title="Transportation Services" description="Explore scheduled transportation for healthcare appointments and related trips."/><section className="section"><div className="wrap">{preview&&services.some(s=>!s.published)&&<p className="notice">Development preview includes proposed services awaiting publication.</p>}<ServiceGrid items={services}/></div></section><FinalCTA/></>
}
export function Who() {
  return <><PageHead title="Who We Serve" description="Transportation planning for passengers, caregivers and the organizations that support them."/><section className="section"><div className="wrap"><AudienceGrid detailed/><div className="actions"><Button to="/schedule">Schedule a Ride</Button><Button to="/partners" secondary>Partner With Us</Button></div></div></section><FinalCTA/></>
}
export function Areas() {
  const {locations,services} = useSite()
  const {slug} = useParams()
  const location = locations.find(item=>item.slug===slug)
  if (slug&&!location) return <Missing/>
  return <><PageHead title={location?.title||'Service Areas'} description={location?.description||'Find published service areas and check availability for your specific route.'}/><section className="section"><div className="wrap">
  {location?<><h2>{location.city}, {location.county}</h2><p>{location.region}</p><ServiceGrid items={services.filter(item=>location.serviceSlugs?.includes(item.slug))}/><div className="actions"><Button to={'/schedule?area='+location.slug}>Request Transportation in {location.city}</Button></div></>:
  locations.length?<div className="audience-grid">{locations.map(item=><article key={item.slug}><MapPin/><h3><Link to={'/service-areas/'+item.slug}>{item.title}</Link></h3><p>{item.city} · {item.county} · {item.region}</p></article>)}</div>:<><h2>Check availability for your route</h2><p>Verified service locations will appear here as they are published.</p><Button to="/contact">Ask About Coverage</Button></>}
  {locations.length>0&&<Suspense fallback={<p>Loading map…</p>}><CoverageMap locations={location?[location]:locations}/></Suspense>}
  {!location&&locations.length>0&&<div className="coverage-inquiry"><h2>Looking for another U.S. location?</h2><p>Share your city and state with our team to check availability for your route.</p><Button to="/contact" secondary>Ask About Coverage</Button></div>}
  </div></section></>
}
export function Partners() {
  return <><PageHead title="Healthcare Partnerships" description="Connecting healthcare providers with dependable transportation."/><section className="section"><div className="wrap form-layout"><div><h2>Coordinate care across organizations</h2><p>Discuss referrals, scheduled discharges, recurring appointments and communication needs with our team.</p><ul>{audiences.slice(1).map(item=><li key={item}>{item}</li>)}</ul></div><Inquiry kind="partners" title="Partnership inquiry"/></div></section></>
}
function JobListing({item}:{item:Entry}) {
  return <article className="listing"><h3>{item.title}</h3><p>{item.description}</p><Link className="text-link" to={'/careers?role='+encodeURIComponent(item.title)+'#employment-inquiry'}>Inquire about this role</Link></article>
}
export function Careers() {
  const {jobs} = useSite()
  return <><PageHead title="Careers" description="Explore opportunities in non-emergency medical transportation."/><section className="section"><div className="wrap form-layout"><div><h2>Current openings</h2>{jobs.length?jobs.map(item=><JobListing key={item.slug} item={item}/>):<p>There are no published openings at this time.</p>}</div><Inquiry kind="careers" title="Employment inquiry"/></div></section></>
}
export function Contact() {
  const {settings} = useSite()
  return <><PageHead title="Contact Us" description="Get in touch about transportation, scheduling and partnership inquiries."/><section className="section"><div className="wrap form-layout"><div><h2>Contact our team</h2><dl className="contact-data"><dt>Phone</dt><dd>{settings.phone?<a href={'tel:'+settings.phone}>{settings.phone}</a>:'Pending publication'}</dd><dt>Email</dt><dd>{settings.email?<a href={'mailto:'+settings.email}>{settings.email}</a>:'Pending publication'}</dd><dt>Office address</dt><dd>{settings.address||'Pending publication'}</dd><dt>Operating hours</dt><dd>{settings.hours||'Pending publication'}</dd></dl><p className="notice">{emergency}</p></div><Inquiry kind="contact" title="General inquiry"/></div>{settings.address&&<div className="wrap"><iframe className="coverage-map" title="Asepsis office on Google Maps" loading="lazy" src={'https://maps.google.com/maps?output=embed&q='+encodeURIComponent(settings.address)}/></div>}</section><FAQ/></>
}
const legal = {
  privacy:['Privacy Policy','Ride requests ask for contact information and the minimum trip and accessibility details needed to review scheduling. Keep diagnoses, medical records, government identifiers and insurance identification numbers out of all forms.','Authorized staff use submitted information to review inquiries, coordinate service and maintain records for configured retention periods. Contact our team with privacy questions or requests about your information.'],
  terms:['Terms of Service','The website supports inquiries about scheduled non-emergency transportation. A ride is reserved once the scheduling team confirms it. Service, routes, vehicles and scheduling depend on availability.','For an emergency, call 911. Contact our team with your reference about changing or cancelling a confirmed ride.'],
  accessibility:['Accessibility Statement','We aim to make trip planning and information usable with a keyboard, assistive technology and mobile devices.','Contact our team to report an accessibility barrier or to discuss an alternate way to request transportation.']
}
export function Legal({kind}:{kind:keyof typeof legal}) {
  const [title,...paragraphs] = legal[kind]
  return <><PageHead title={title} description={paragraphs[0]}/><section className="section"><div className="wrap narrow">{paragraphs.slice(1).map(p=><p key={p}>{p}</p>)}<Button to="/contact">Contact Our Team</Button></div></section></>
}
export function Missing() {
  return <><SEO title="Page unavailable" description="Find another page on Asepsis Medical Transportation." missing/><section className="section"><div className="wrap"><h1>Page unavailable</h1><p>This page may have moved or be awaiting publication.</p><Button to="/">Return Home</Button></div></section></>
}
