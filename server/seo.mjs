import {company,nav,extraPages} from '../shared/content.mjs'

const pages = {
  '/':['Non-Emergency Medical Transportation','Dependable, compassionate and accessible rides for scheduled healthcare.'],
  '/about':['About Us','Learn about our mission to reduce transportation barriers to accessing healthcare.'],
  '/services':['Transportation Services','Explore scheduled transportation for healthcare appointments and related trips.'],
  '/who-we-serve':['Who We Serve','Transportation planning for passengers, caregivers and the organizations that support them.'],
  '/service-areas':['Service Areas','Find published service areas and check availability for your specific route.'],
  '/contact':['Contact Us','Get in touch about transportation, scheduling and partnership inquiries.'],
  '/schedule':['Schedule a Ride','Request non-emergency transportation for a scheduled healthcare trip.'],
  '/partners':['Healthcare Partnerships','Connecting healthcare providers with dependable transportation.'],
  '/careers':['Careers','Explore opportunities in non-emergency medical transportation.'],
  '/admin':['Staff Dashboard','Manage transportation requests, inquiries and website information.']
}
const escape = value => String(value).replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]))
export function metadata(path,content,production) {
  const origin = content.origin
  const listing = [...nav,...extraPages].find(([route])=>route===path)
  const dynamic = path.startsWith('/services/') ? content.services.find(item=>item.slug===path.slice(10)) :
    path.startsWith('/service-areas/') ? content.locations.find(item=>item.slug===path.slice(15)) : undefined
  const [title,description] = Object.hasOwn(pages,path) ? pages[path] : dynamic ? [dynamic.title,dynamic.description] :
    listing ? [listing[1],listing[1]+' for '+company+'.'] : ['Page unavailable','Find another page on Asepsis Medical Transportation.']
  const known = Boolean(listing||dynamic||path==='/admin')
  const canonical = escape(origin+(known?path:'/'))
  const fullTitle = escape(title+' | '+company)
  const detail = escape(description)
  const tags = [
    '<title>'+fullTitle+'</title>',
    '<meta data-rh="true" name="description" content="'+detail+'">',
    '<link data-rh="true" rel="canonical" href="'+canonical+'">',
    '<meta data-rh="true" property="og:title" content="'+fullTitle+'">',
    '<meta data-rh="true" property="og:description" content="'+detail+'">',
    '<meta data-rh="true" property="og:url" content="'+canonical+'">',
    '<meta data-rh="true" property="og:type" content="website">',
    '<meta data-rh="true" property="og:image" content="'+escape(origin)+'/images/hero.jpg">'
  ]
  if (!production || !known || path==='/admin') tags.push('<meta data-rh="true" name="robots" content="noindex, nofollow">')
  if (path==='/') tags.push('<script data-rh="true" type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:company,url:origin}).replace(/</g,'\\u003c')+'</script>')
  return {known,tags:tags.join('\n')}
}
