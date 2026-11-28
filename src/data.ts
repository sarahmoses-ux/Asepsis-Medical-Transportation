import {createContext,useContext} from 'react'
import {settings,services,locations} from '../shared/content.mjs'

export interface Entry {
  slug:string; title:string; description:string; published:boolean;
  icon?:string; image?:string; specifications?:string; city?:string; county?:string;
  region?:string; lat?:number; lng?:number; serviceSlugs?:string[]
}
export interface SiteData {
  settings:typeof settings; services:Entry[]; locations:Entry[]; jobs:Entry[]; fleet:Entry[];
  testimonials:Entry[]; team:Entry[]; mode:'off'|'synthetic'|'live'; origin:string; preview:boolean
}
export const initialSite:SiteData = {
  settings,services:import.meta.env.DEV?services:[],locations,jobs:[],fleet:[],testimonials:[],team:[],
  mode:'off',origin:window.location.origin,preview:import.meta.env.DEV
}
export const SiteContext = createContext(initialSite)
export const useSite = () => useContext(SiteContext)
export async function api<T>(path:string,init?:RequestInit):Promise<T> {
  const response = await fetch('/api/'+path,{...init,headers:{...init?.headers,...(init?.body?{'Content-Type':'application/json'}:{})}})
  const result = await response.json()
  if (!response.ok) throw new Error(result.error?.message || 'The request could not be completed.')
  return result.data
}
export const errorText = (error:unknown) => error instanceof Error ? error.message : 'Please try again.'
