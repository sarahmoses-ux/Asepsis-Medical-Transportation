import {lazy,Suspense,useCallback,useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,Route,Routes,useLocation} from 'react-router-dom'
import {HelmetProvider} from 'react-helmet-async'
import {SiteContext,initialSite,api,type SiteData} from './data'
import {About,Areas,Careers,Contact,Footer,Header,Home,Legal,Missing,Partners,Services,Who} from './public'
import './style.css'

const Schedule=lazy(()=>import('./forms').then(module=>({default:module.Schedule})))
const Admin=lazy(()=>import('./admin'))
function App() {
  const [site,setSite] = useState<SiteData>()
  const [loading,setLoading] = useState(true)
  const {pathname,hash} = useLocation()
  const reload=useCallback(()=>{
    void api<SiteData>('content').then(setSite).catch(()=>{}).finally(()=>setLoading(false))
  },[])
  useEffect(reload,[reload])
  useEffect(()=>{
    if(hash)requestAnimationFrame(()=>document.getElementById(hash.slice(1))?.scrollIntoView())
    else window.scrollTo(0,0)
  },[pathname,hash])
  useEffect(()=>{
    if(pathname!=='/')document.getElementById('main')?.focus({preventScroll:true})
  },[pathname,loading])
  const routes=<><a className="skip" href="#main">Skip to content</a><Header/><main id="main" tabIndex={-1}>
    {loading&&(/^\/services\/|^\/service-areas\//).test(pathname)?<p className="wrap section" role="status">Loading page…</p>:
    <Suspense fallback={<p className="wrap section" role="status">Loading page…</p>}><Routes>
      <Route index element={<Home/>}/><Route path="about" element={<About/>}/>
      <Route path="services/:slug?" element={<Services/>}/><Route path="who-we-serve" element={<Who/>}/>
      <Route path="service-areas/:slug?" element={<Areas/>}/><Route path="contact" element={<Contact/>}/>
      <Route path="schedule" element={<Schedule/>}/><Route path="partners" element={<Partners/>}/>
      <Route path="careers" element={<Careers/>}/><Route path="privacy" element={<Legal kind="privacy"/>}/>
      <Route path="terms" element={<Legal kind="terms"/>}/><Route path="accessibility" element={<Legal kind="accessibility"/>}/>
      <Route path="admin" element={<Suspense fallback={<p className="wrap section">Loading dashboard…</p>}><Admin onSave={reload}/></Suspense>}/>
      <Route path="*" element={<Missing/>}/>
    </Routes></Suspense>}</main><Footer/></>
  return <SiteContext.Provider value={site||initialSite}>{routes}</SiteContext.Provider>
}
createRoot(document.getElementById('root')!).render(<HelmetProvider><BrowserRouter><App/></BrowserRouter></HelmetProvider>)
