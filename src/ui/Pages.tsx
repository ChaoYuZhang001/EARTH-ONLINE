import { Growth } from './Growth.tsx'
import { Social } from './Social.tsx'
import { Market } from './Market.tsx'
import { Archive } from './Archive.tsx'
import './pages.css'
import {useGame} from './context.ts'
import {Birth,EndingPanel,EventPanel,Health,ScenePanel,Timeline} from './Story.tsx'
import {Fast,Finance,Help,Patches,Person,Plans,SavePanel,SettingsPanel} from './Tools.tsx'

export function Panels(){
  const {panel}=useGame()
  const View={birth:Birth,settings:SettingsPanel,saves:SavePanel,person:Person,patch:Patches,time:Fast,health:Health,finance:Finance,timeline:Timeline,event:EventPanel,ending:EndingPanel,help:Help,scene:ScenePanel,plans:Plans,badges:Person,none:null}[panel]
  return View?<View/>:null
}
export function Pages(){
  const {page}=useGame()
  const View={growth:Growth,social:Social,market:Market,archive:Archive,home:null}[page]
  return View?<View/>:null
}
