import { createContext,useContext } from 'react'
import type { Command, Game, Profile, Rule } from '../game/model.ts'
import type { Slots, RequestMessage, Snapshot } from '../game/storage.ts'
export type Page='home'|'growth'|'market'|'social'|'archive'
export type Panel='birth'|'settings'|'saves'|'person'|'patch'|'time'|'health'|'finance'|'timeline'|'event'|'ending'|'help'|'scene'|'plans'|'badges'|'none'
export interface Prefs {sound:boolean;music:boolean;motion:boolean;speed:number;auto:Rule}
export interface Screen {
  g:Game; profile:Profile;slots:Slots;available:boolean;page:Page;panel:Panel;busy:boolean;prefs:Prefs
  go:(p:Page,section?:string)=>void;open:(v:Panel)=>void;close:()=>void
  section:string;setSection:(s:string)=>void;notice:(s:string)=>void
  cmd:(c:Command)=>Promise<Snapshot>;request:(m:RequestMessage)=>Promise<Snapshot>
  update:(p:Partial<Prefs>)=>void;advance:(n:number,auto?:Rule)=>void;replay:number;setReplay:(n:number)=>void
}
export const Store=createContext<Screen|null>(null)
export const useGame=()=>useContext(Store)!
