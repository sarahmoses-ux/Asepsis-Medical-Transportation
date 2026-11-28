export const company = 'Asepsis Medical Transportation'
export const emergency = 'Asepsis Medical Transportation provides non-emergency transportation services only. If you are experiencing a medical emergency, call 911.'
export const settings = {
  phone:'', email:'', address:'', hours:'', instagram:'', linkedin:'',
  mission:'To reduce transportation barriers by providing dependable, compassionate and accessible non-emergency medical transportation.',
  vision:'To help create communities where transportation is no longer a barrier to accessing healthcare.',
  introduction:'Asepsis Medical Transportation helps individuals and healthcare communities plan accessible rides for scheduled care. We put clear communication and passenger dignity at the center of the journey.'
}
export const services = [
  ['ambulatory','Ambulatory Transportation','Scheduled rides for passengers who can walk independently or with a mobility aid.','person','/images/passenger.jpg'],
  ['wheelchair','Wheelchair Transportation','Trip planning for passengers who need to travel with a wheelchair.','chair','/images/hero.jpg'],
  ['dialysis','Dialysis Transportation','Transportation planning for regularly scheduled dialysis appointments.','calendar','/images/clinic.jpg'],
  ['medical-appointments','Medical Appointment Transportation','Rides for scheduled visits, checkups and outpatient appointments.','calendar','/images/clinic.jpg'],
  ['hospital-discharge','Hospital Discharge Transportation','Plan a ride home or to another care setting after discharge.','hospital','/images/clinic.jpg'],
  ['rehabilitation','Rehabilitation Transportation','Coordinate transportation to scheduled rehabilitation visits.','person','/images/passenger.jpg'],
  ['senior','Senior Transportation','Plan scheduled healthcare trips with the needs of older adults in mind.','person','/images/passenger.jpg'],
  ['long-distance','Long-Distance Medical Transportation','Ask about transportation for appointments farther from home.','van','/images/hero.jpg']
].map(([slug,title,description,icon,image])=>({slug,title,description,icon,image,published:false}))
export const locations = [{
  slug:'edmond-ok',title:'Edmond, Oklahoma',city:'Edmond',county:'Oklahoma County',
  region:'Oklahoma City metro · United States',lat:35.6738,lng:-97.4131,
  description:'Request scheduled non-emergency medical transportation in Edmond, Oklahoma. Our team reviews availability for each route before confirming a ride.',
  serviceSlugs:[],published:true
}]
export const audiences = ['Patients and families','Hospitals and health systems','Nursing homes','Assisted living facilities','Dialysis centers','Rehabilitation centers','Healthcare case managers','Insurance and transportation brokers']
export const fleet = [
  ['Standard passenger vehicles','For ambulatory passengers and eligible mobility aids.'],
  ['Wheelchair-accessible vans','For passengers who need accessible boarding and wheelchair securement.'],
  ['Specialized mobility vehicles','For trips requiring vehicle features beyond standard accessibility.']
]
export const faqs = [
  ['What is non-emergency medical transportation?','Non-emergency medical transportation, or NEMT, helps people travel to scheduled healthcare appointments and related destinations.'],
  ['How do I schedule a ride?','Complete the ride request form and wait for Asepsis to confirm availability and scheduling details.'],
  ['Do you provide wheelchair transportation?','Indicate wheelchair transportation on your request so our team can review vehicle availability and suitability.'],
  ['Can I schedule recurring transportation?','Select recurring transportation on the request form and discuss the schedule with our team during confirmation.'],
  ['Can a caregiver accompany me?','Indicate caregiver accompaniment when you request your trip so our team can confirm seating.'],
  ['What payment methods are accepted?','Ask our team about payment options before confirming your trip.'],
  ['What areas do you serve?','Visit Service Areas for published coverage information or ask our team about your route.'],
  ['How do I cancel or reschedule a ride?','Contact our team with your request reference to discuss changes to your ride.'],
  ['Is this an ambulance service?',emergency]
]
export const nav = [['/','Home'],['/about','About Us'],['/services','Services'],['/who-we-serve','Who We Serve'],['/service-areas','Service Areas'],['/contact','Contact']]
export const extraPages = [['/schedule','Schedule a Ride'],['/partners','Partner With Us'],['/careers','Careers'],['/privacy','Privacy Policy'],['/terms','Terms of Service'],['/accessibility','Accessibility Statement']]
export const statuses = ['Pending Review','Under Review','Confirmed','Assigned','In Progress','Completed','Cancelled']
