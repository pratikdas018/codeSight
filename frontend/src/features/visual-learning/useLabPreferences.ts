import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { readLabPreferences, type LabPreferences } from './preferences';
export function useLabPreferences(lab:string){
 const {user}=useAuth();const key=`algoloom-labs:v1:${user?.id??'guest'}:${lab}`;
 const read=()=>{try{return readLabPreferences(localStorage.getItem(key));}catch{return readLabPreferences(null);}};
 const [stored,setStored]=useState(()=>({key,value:read()}));const prefs=stored.key===key?stored.value:read();
 useEffect(()=>{if(stored.key!==key){setStored({key,value:read()});return;}try{localStorage.setItem(key,JSON.stringify({version:1,...stored.value}));}catch{/* Preferences are optional. */}},[key,stored]);
 const update=(patch:Partial<LabPreferences>)=>setStored(current=>({key,value:{...(current.key===key?current.value:read()),...patch}}));
 return {prefs,update};
}
