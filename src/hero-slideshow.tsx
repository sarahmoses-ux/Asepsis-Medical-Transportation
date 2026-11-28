import {useEffect,useState} from 'react'
import {useReducedMotion} from 'framer-motion'
import {Pause,Play} from 'lucide-react'

const photos = [
  {file:'hero',alt:'Driver beside a wheelchair passenger at an accessible van'},
  {file:'passenger',alt:'Driver speaking with an older passenger outside a clinic'},
  {file:'van',alt:'Passenger van parked outside a healthcare facility'},
  {file:'clinic',alt:'Covered drop-off entrance at a modern outpatient clinic'}
]
const interval = 6000

export function HeroSlideshow() {
  const [selected,setSelected] = useState(0)
  const [running,setRunning] = useState(true)
  const [hovered,setHovered] = useState(false)
  const reduced = useReducedMotion()
  const rotating = running && !reduced

  useEffect(()=>{
    if (!rotating || hovered) return
    const timer = window.setTimeout(()=>setSelected(current=>(current+1)%photos.length),interval)
    return ()=>window.clearTimeout(timer)
  },[rotating,hovered,selected])

  return <div className="hero-slideshow" role="group" aria-label="Transportation photos"
    onPointerEnter={event=>{if(event.pointerType==='mouse')setHovered(true)}}
    onPointerLeave={()=>setHovered(false)}
    onFocus={event=>{if(event.target.matches(':focus-visible')&&!event.currentTarget.contains(event.relatedTarget))setRunning(false)}}>
    <div className="hero-photo">
      {photos.map(({file,alt},index)=><img key={file} className={selected===index?'selected':''}
        src={'/images/'+file+'.jpg'} alt={alt} aria-hidden={selected!==index}
        fetchPriority={index===0?'high':'low'} width="1536" height="1024"/>)}
    </div>
    <div className="hero-photo-controls">
      {!reduced&&<button type="button" className="photo-play" aria-label={rotating?'Pause slideshow':'Play slideshow'}
        onClick={()=>setRunning(!rotating)}>{rotating?<Pause size={17}/>:<Play size={17}/>}</button>}
      {photos.map(({file,alt},index)=><button key={file} type="button" className="photo-dot"
        aria-label={'Show photo '+(index+1)+' of '+photos.length+'. '+alt}
        aria-current={selected===index?'true':undefined}
        onClick={()=>{setSelected(index);setRunning(false)}}/>)}
    </div>
  </div>
}
