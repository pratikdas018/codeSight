import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, PanelLeftClose, PanelLeftOpen, Pin, PinOff, Shield, X, LayoutDashboard, LineChart, Users, TerminalSquare, MessageSquareQuote } from 'lucide-react';
import { CodeSightLogo } from '../CodeSightLogo';
import { platformNavigation } from '../../platform/navigation';
import './platform-sidebar.css';
import { prefetchRoute } from '../../utils/routePrefetch';

const STORAGE_KEY = 'algoloom:platform-sidebar:pinned:v1';
function readPinned() { try { return localStorage.getItem(STORAGE_KEY) === 'true'; } catch { return false; } }
function canLeave(event: MouseEvent<HTMLAnchorElement>, current: string, destination: string) {
  if (current === destination || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return true;
  return window.dispatchEvent(new Event('algoloom:before-platform-navigation', {cancelable:true}));
}

export function PlatformSidebar({isAdmin=false}:{isAdmin?:boolean}) {
  const [pinned,setPinned]=useState(readPinned),[hovered,setHovered]=useState(false),[manual,setManual]=useState(false),[drawer,setDrawer]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined), location=useLocation();
  const expanded=pinned||hovered||manual;
  useEffect(()=>{try{localStorage.setItem(STORAGE_KEY,String(pinned));}catch{/* Storage may be unavailable. */}},[pinned]);
  useEffect(()=>{setDrawer(false);setHovered(false);setManual(false);clearTimeout(timer.current);},[location.pathname]);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  function enter(){clearTimeout(timer.current);timer.current=setTimeout(()=>setHovered(true),150);}
  function leave(){clearTimeout(timer.current);timer.current=setTimeout(()=>setHovered(false),180);}
  const adminItems = location.pathname.startsWith('/admin') ? [
    {id:'admin',href:'/admin',label:'Overview',description:'Admin overview',icon:LayoutDashboard,group:'Administration' as const},
    {id:'analytics',href:'/admin/analytics',label:'Analytics',description:'Analytics',icon:LineChart,group:'Administration' as const},
    {id:'users',href:'/admin/users',label:'Users',description:'Users',icon:Users,group:'Administration' as const},
    {id:'executions',href:'/admin/executions',label:'Executions',description:'Executions',icon:TerminalSquare,group:'Administration' as const},
    {id:'errors',href:'/admin/errors',label:'Errors',description:'Errors',icon:Shield,group:'Administration' as const},
    {id:'feedback',href:'/admin/feedback',label:'Feedback',description:'Feedback',icon:MessageSquareQuote,group:'Administration' as const},
  ] : [{id:'admin',href:'/admin',label:'Admin',description:'Administration',icon:Shield,group:'Administration' as const}];
  const items=[...platformNavigation,...(isAdmin?adminItems:[])];
  const groups=Array.from(new Set(items.map(item=>item.group)));
  const navigation=(mobile:boolean)=><nav className="smart-sidebar-nav" aria-label={mobile?'Mobile platform navigation':'Platform navigation'}>{groups.map(group=><div key={group} className="smart-sidebar-group"><div className="smart-sidebar-group-title">{group}</div>{items.filter(item=>item.group===group).map(item=><NavLink key={item.id} to={item.href} onPointerEnter={() => prefetchRoute(item.href)} onFocus={() => prefetchRoute(item.href)} end={item.href==='/home'||item.href==='/playground'||item.href==='/admin'} title={!mobile&&!expanded?item.label:undefined} aria-label={item.label} onClick={e=>{if(!canLeave(e,location.pathname,item.href)){e.preventDefault();return;}setDrawer(false);}} className={({isActive})=>`smart-sidebar-link ${isActive?'is-active':''}`}><span className="smart-sidebar-icon"><item.icon size={19}/></span><span className="smart-sidebar-label">{item.label}</span></NavLink>)}</div>)}</nav>;
  return <>
    <div className={`smart-sidebar-slot ${pinned?'is-pinned':''}`}>
      <aside className={`smart-sidebar ${expanded?'is-expanded':''}`} onKeyDown={e=>{if(e.key==="Escape"&&!pinned){setHovered(false);setManual(false);(e.target as HTMLElement).blur();}}} onPointerEnter={e=>{if(e.pointerType==='mouse')enter();}} onPointerLeave={e=>{if(e.pointerType==='mouse')leave();}} onFocusCapture={e=>{if ((e.target as HTMLElement).matches(":focus-visible")) setHovered(true);}} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))leave();}}>
        <div className="smart-sidebar-brand"><span className="smart-sidebar-brand-icon"><CodeSightLogo compact iconOnly/></span><span className="smart-sidebar-brand-name">AlgoLoom<small>Developer workspace</small></span></div>
        <div className="smart-sidebar-actions"><button type="button" onClick={()=>{setManual(!expanded);setHovered(false);if(pinned)setPinned(false);}} aria-label={expanded?'Collapse platform sidebar':'Expand platform sidebar'} aria-expanded={expanded} title={expanded?'Collapse':'Expand'}>{expanded?<PanelLeftClose size={18}/>:<PanelLeftOpen size={18}/>}</button>{expanded&&<button type="button" onClick={()=>{setPinned(!pinned);setManual(false);}} aria-label={pinned?'Unpin platform sidebar':'Pin platform sidebar'} aria-pressed={pinned} title={pinned?'Unpin':'Pin open'}>{pinned?<PinOff size={17}/>:<Pin size={17}/>}</button>}</div>
        {navigation(false)}
      </aside>
    </div>
    <Dialog.Root open={drawer} onOpenChange={setDrawer}><Dialog.Trigger asChild><button className="smart-sidebar-mobile-trigger" aria-label="Open platform navigation"><Menu size={19}/></button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="smart-sidebar-overlay"/><Dialog.Content className="smart-sidebar-drawer"><Dialog.Title className="smart-sidebar-dialog-title">Platform navigation</Dialog.Title><Dialog.Description className="smart-sidebar-dialog-description">Choose a destination in AlgoLoom.</Dialog.Description><div className="smart-sidebar-drawer-header"><CodeSightLogo compact/><Dialog.Close aria-label="Close platform navigation"><X size={20}/></Dialog.Close></div>{navigation(true)}</Dialog.Content></Dialog.Portal></Dialog.Root>
  </>;
}
