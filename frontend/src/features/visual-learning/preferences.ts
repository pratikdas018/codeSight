import type { LabMode } from './types';
export interface LabPreferences { mode:LabMode; explorer:boolean; inspector:boolean; width:number; annotations:boolean; favorites:string[]; recent:string[] }
const defaults:LabPreferences={mode:'explore',explorer:true,inspector:true,width:310,annotations:true,favorites:[],recent:[]};
export function readLabPreferences(raw:string|null):LabPreferences{
 try{const p=JSON.parse(raw??'null');if(!p||p.version!==1)return {...defaults,favorites:[],recent:[]};return {mode:['explore','learn','challenge'].includes(p.mode)?p.mode:'explore',explorer:typeof p.explorer==='boolean'?p.explorer:true,inspector:typeof p.inspector==='boolean'?p.inspector:true,width:Number.isFinite(p.width)?Math.min(440,Math.max(280,p.width)):310,annotations:typeof p.annotations==='boolean'?p.annotations:true,favorites:Array.isArray(p.favorites)?p.favorites.filter((x:unknown)=>typeof x==='string').slice(0,32):[],recent:Array.isArray(p.recent)?p.recent.filter((x:unknown)=>typeof x==='string').slice(0,6):[]};}catch{return {...defaults,favorites:[],recent:[]};}
}
