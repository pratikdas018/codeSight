import { generateSearchSteps, generateSortingSteps, type SearchAlgorithmId, type SortingAlgorithmId } from '../../algorithms/visualizationEngine';
import { generateActivitySelectionFrames } from '../../algorithms/greedy/activitySelection';
import { createStructure, runStructureOperation } from './structureEngine';
import { MAX_ARRAY_SIZE, MAX_TRACE_FRAMES, type LabFrame, type LabVisual, type ElementState } from './types';

export interface AlgorithmInput { values: number[]; target: number; size: number; text: string; pattern: string; weights: number[]; capacity: number }
export const defaultAlgorithmInput:AlgorithmInput={values:[42,17,8,31,24,12,36,5,28,19,7,33],target:24,size:4,text:'ALGORITHM',pattern:'LOGARITHM',weights:[2,3,4,5],capacity:7};
export function parseLabNumbers(text:string,limit=MAX_ARRAY_SIZE){
 if(!text.trim())return [];
 const tokens=text.split(',');if(tokens.length>limit)throw new Error(`Use at most ${limit} values.`);
 if(tokens.some(t=>!t.trim()))throw new Error('Separate numbers with commas; empty entries are not valid.');
 const values=tokens.map(Number);if(values.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6))throw new Error('Use finite numbers between -1,000,000 and 1,000,000.');return values;
}
const range=(from:number,to:number)=>Array.from({length:Math.max(0,to-from+1)},(_,i)=>from+i);
export function generateAlgorithmTrace(id:string,input:AlgorithmInput):LabFrame[]{
 const {values,target}=input;if(values.length>MAX_ARRAY_SIZE||values.some(v=>!Number.isFinite(v)||Math.abs(v)>1e6))throw new Error('Use at most 48 finite values between -1,000,000 and 1,000,000.');
 if(id.endsWith('-sort'))return generateSortingSteps(values,id as SortingAlgorithmId).map((step,index)=>({id:step.id,event:step.operation,title:step.operation,explanation:step.explanation,detail:step.technicalExplanation,visual:{kind:'bars',items:step.values.map((value,i)=>({id:step.itemIds?.[i]??`item-${i}`,value}))},marks:{...Object.fromEntries(step.sortedIndices.map(i=>[step.itemIds?.[i]??`item-${i}`,'done' as ElementState])),...Object.fromEntries(step.activeIndices.map(i=>[step.itemIds?.[i]??`item-${i}`,step.operation==='Swap values'?'swap' as ElementState:'compare' as ElementState]))},metrics:{comparisons:step.comparisons,swaps:step.swaps,assignments:step.assignments??0,steps:index+1},variables:step.variables,codeLine:step.codeLine}));
 if(id.endsWith('-search')){
  if(!Number.isFinite(target)||Math.abs(target)>1e6)throw new Error('Enter a finite target between -1,000,000 and 1,000,000.');
  let probes=0;return generateSearchSteps(values,target,id as SearchAlgorithmId).map((step,index)=>{
   if(step.activeIndices.length)probes++;
   const pointer=step.variables.middle??step.variables.position??step.variables.index??step.variables.bound??step.variables.blockEnd;
   const marks:Record<string,ElementState>=Object.fromEntries(step.activeIndices.map(i=>[`item-${i}`,'active']));if(pointer!==undefined)marks[`item-${pointer}`]='compare';if(step.foundIndex!==null)marks[`item-${step.foundIndex}`]='done';
   return {id:step.id,event:step.operation,title:step.operation,explanation:step.explanation,detail:step.technicalExplanation,visual:{kind:'sequence',structure:'array',nextId:values.length,items:step.values.map((value,i)=>({id:`item-${i}`,value}))},marks,metrics:{probes,steps:index+1},variables:{...step.variables,...(step.foundIndex!==null?{resultIndex:String(step.foundIndex)}:{})}};
  });
 }
 if(id==='activity-selection')return generateActivitySelectionFrames().map((step,index)=>({id:`activity-${index}`,event:step.visualState.kind==='timeline'&&step.visualState.intervals.some(i=>i.state==='rejected')?'reject':'accept',title:step.summaryBannerText,explanation:step.stepDetailText,detail:'Finish-time order is prepared once. Accept an interval only when it starts at or after the selected finish boundary.',visual:step.visualState.kind==='timeline'?step.visualState:{kind:'bars',items:[]},marks:{},metrics:{decisions:index+1,selected:step.visualState.kind==='timeline'?step.visualState.intervals.filter(i=>i.state==='accepted').length:0},variables:{},codeLine:step.codeLine===4?3:4}));
 if(id==='graph-bfs'||id==='graph-dfs')return runStructureOperation(createStructure('graph'),{type:id==='graph-bfs'?'bfs':'dfs',start:'A'}).frames;
 const frames:LabFrame[]=[];
 const push=(event:string,title:string,explanation:string,visual:LabVisual,marks:Record<string,ElementState>={},variables:Record<string,string>={},metrics:Record<string,number>={},codeLine?:number)=>{
  if(frames.length>=MAX_TRACE_FRAMES)throw new Error('The trace exceeded the supported size. Choose a smaller input.');
  frames.push({id:`frame-${frames.length}`,event,title,explanation,detail:explanation,visual:structuredClone(visual),marks:{...marks},variables:{...variables},metrics:{...metrics,steps:frames.length+1},codeLine});
 };
 if(id==='n-queens'){
  const size=input.size;if(!Number.isInteger(size)||size<4||size>8)throw new Error('Use a board size from 4 to 8.');
  const board=Array.from({length:size},()=>Array<number>(size).fill(0));let placements=0,backtracks=0,attempts=0;
  const record=(event:string,title:string,explanation:string,row:number,column:number,line:number)=>push(event,title,explanation,{kind:'board',board,row,column},{[`${row}:${column}`]:event==='reject'?'rejected':event==='backtrack'?'backtrack':'active'},{row:String(row+1),column:String(column+1)},{placements,backtracks,attempts},line);
  record('ready','Empty board',`Place ${size} queens, one in each row.`,0,0,0);
  const solve=(row:number):boolean=>{if(row===size){record('complete','Solution found',`All ${size} queens have distinct columns and diagonals.`,size-1,board[size-1].indexOf(1),5);return true;}for(let col=0;col<size;col++){attempts++;record('visit','Try position',`Test row ${row+1}, column ${col+1}.`,row,col,1);let safe=true;for(let previous=0;previous<row;previous++){const previousCol=board[previous].indexOf(1);if(previousCol===col||Math.abs(previousCol-col)===row-previous){safe=false;break;}}if(!safe){record('reject','Conflict detected','This square shares a column or diagonal with an earlier queen.',row,col,2);continue;}board[row][col]=1;placements++;record('insert','Place queen','Keep this safe choice and explore the next row.',row,col,3);if(solve(row+1))return true;board[row][col]=0;placements--;backtracks++;record('backtrack','Undo placement','No solution follows this choice. Remove this queen before trying the next column.',row,col,4);}return false;};solve(0);return frames;
 }
 if(id==='fibonacci'){
  const n=input.size;if(!Number.isInteger(n)||n<0||n>30)throw new Error('Use n from 0 to 30.');
  const cells=Array.from({length:n+1},()=>null as number|null);cells[0]=0;if(n>=1)cells[1]=1;
  const table=(active:number|null,dependencies:number[]):LabVisual=>({kind:'table',rows:['F(i)'],columns:cells.map((_,i)=>String(i)),cells:[[...cells]],active:active===null?null:[0,active],dependencies:dependencies.map(i=>[0,i])});
  push('compute','Set base cases','F(0) = 0; set F(1) = 1 only when that state exists.',table(n===0?0:1,[]),{},{},{cells:Math.min(n+1,2)},1);
  for(let i=2;i<=n;i++){const a=cells[i-2]!,b=cells[i-1]!;push('compare',`Read dependencies of F(${i})`,`${a} + ${b} supplies this state.`,table(i,[i-2,i-1]),{},{recurrence:'F(i) = F(i−1) + F(i−2)'},{cells:i},2);cells[i]=a+b;push('compute',`Compute F(${i})`,`${a} + ${b} = ${cells[i]}.`,table(i,[i-2,i-1]),{},{result:String(cells[i])},{cells:i+1},3);}
  push('complete',`F(${n}) = ${cells[n]}`,'The final stored answer is returned.',table(n,[]),{},{result:String(cells[n])},{cells:n+1},4);return frames;
 }
 if(id==='knapsack'){
  const weights=input.weights,capacity=input.capacity;if(weights.length!==values.length||weights.length>8||weights.some(w=>!Number.isInteger(w)||w<=0)||!Number.isInteger(capacity)||capacity<0||capacity>20)throw new Error('Use up to 8 value/weight pairs, positive integer weights, and capacity 0–20.');
  const cells=Array.from({length:values.length+1},(_,r)=>Array.from({length:capacity+1},(_,c)=>r===0||c===0?0:null as number|null));let computed=0;
  const table=(row:number,col:number,deps:Array<[number,number]>):LabVisual=>({kind:'table',rows:cells.map((_,i)=>i===0?'No items':`Item ${i}`),columns:range(0,capacity).map(String),cells,active:[row,col],dependencies:deps});
  push('ready','Initialize base cases','With no items or no capacity, the maximum value is zero.',table(0,0,[]),{},{},{cells:0},0);
  for(let r=1;r<cells.length;r++)for(let c=1;c<=capacity;c++){const skip=cells[r-1][c]!;const fits=weights[r-1]<=c;const take=fits?values[r-1]+cells[r-1][c-weights[r-1]]!:-Infinity;const deps:Array<[number,number]>=[[r-1,c]];if(fits)deps.push([r-1,c-weights[r-1]]);cells[r][c]=Math.max(skip,take);computed++;push('compute',`Solve item ${r}, capacity ${c}`,fits?`Skip gives ${skip}; include once gives ${take}. Store ${cells[r][c]}.`:`Weight ${weights[r-1]} does not fit. Keep the previous row value ${skip}.`,table(r,c,deps),{},{skip:String(skip),include:fits?String(take):'does not fit',weight:String(weights[r-1])},{cells:computed},3);}
  const result=cells[values.length][capacity]!;push('complete',`Maximum value = ${result}`,'The final item/capacity state supplies the optimal value.',table(values.length,capacity,[]),{},{result:String(result)},{cells:computed},4);return frames;
 }
 if(id==='lcs'){
  const first=Array.from(input.text),second=Array.from(input.pattern);if(first.length>12||second.length>12)throw new Error('Use at most 12 characters in each string.');
  const cells=Array.from({length:first.length+1},(_,r)=>Array.from({length:second.length+1},(_,c)=>r===0||c===0?0:null as number|null));let computed=0;
  const table=(r:number,c:number,deps:Array<[number,number]>):LabVisual=>({kind:'table',rows:['∅',...first],columns:['∅',...second],cells,active:[r,c],dependencies:deps});
  push('ready','Initialize empty prefixes','The LCS with an empty sequence has length zero.',table(0,0,[]),{},{},{cells:0},0);
  for(let r=1;r<cells.length;r++)for(let c=1;c<cells[0].length;c++){const match=first[r-1]===second[c-1];cells[r][c]=match?cells[r-1][c-1]!+1:Math.max(cells[r-1][c]!,cells[r][c-1]!);computed++;push('compute',`Compare ${first[r-1]} and ${second[c-1]}`,match?`Characters match: diagonal ${cells[r-1][c-1]} + 1 = ${cells[r][c]}.`:`Characters differ: max(top ${cells[r-1][c]}, left ${cells[r][c-1]}) = ${cells[r][c]}.`,table(r,c,match?[[r-1,c-1]]:[[r-1,c],[r,c-1]]),{},{match:String(match)},{cells:computed},3);}
  const result=cells[first.length][second.length]!;push('complete',`LCS length = ${result}`,'The full-prefix state gives the subsequence length.',table(first.length,second.length,[]),{},{result:String(result)},{cells:computed},4);return frames;
 }
 if(id==='max-window'){
  const size=input.size;if(!Number.isInteger(size)||size<1||size>values.length)throw new Error('Window size must be between 1 and the number of values.');
  const visual:LabVisual={kind:'sequence',structure:'array',nextId:values.length,items:values.map((value,i)=>({id:`item-${i}`,value}))};let sum=values.slice(0,size).reduce((a,b)=>a+b,0),best=sum,bestStart=0;
  for(let left=0;left<=values.length-size;left++){if(left>0)sum+=values[left+size-1]-values[left-1];if(sum>best){best=sum;bestStart=left;}push('update',left===0?'Build first window':`Slide to [${left}…${left+size-1}]`,left===0?`The first window sums to ${sum}.`:`Remove ${values[left-1]} and add ${values[left+size-1]}. Window sum = ${sum}; best = ${best}.`,visual,Object.fromEntries(range(left,left+size-1).map(i=>[`item-${i}`,'active'])),{left:String(left),right:String(left+size-1),sum:String(sum),best:String(best),bestStart:String(bestStart)},{windows:left+1},left===0?0:3);}
  push('complete',`Best sum = ${best}`,`Window [${bestStart}…${bestStart+size-1}] has the maximum fixed-size sum.`,visual,Object.fromEntries(range(bestStart,bestStart+size-1).map(i=>[`item-${i}`,'done'])),{result:String(best)},{windows:values.length-size+1},4);return frames;
 }
 if(id==='unique-substring'){
  const chars=Array.from(input.text);if(chars.length>48)throw new Error('Use at most 48 characters.');const last=new Map<string,number>();let left=0,best=0,bestStart=0;
  // Numeric cells carry code-point positions; readable characters are kept in variables.
  const visual:LabVisual={kind:'table',rows:['character'],columns:chars,cells:[chars.map((_,i)=>i)],active:null,dependencies:[]};
  for(let right=0;right<chars.length;right++){const previous=last.get(chars[right]);const oldLeft=left;if(previous!==undefined&&previous>=left)left=previous+1;last.set(chars[right],right);if(right-left+1>best){best=right-left+1;bestStart=left;}push('update',left>oldLeft?'Shrink past duplicate':'Expand unique window',left>oldLeft?`${JSON.stringify(chars[right])} repeats at ${previous}; move left to ${left}.`:`Add ${JSON.stringify(chars[right])} to the unique window.`,{...visual,active:[0,right],dependencies:range(left,right).map(i=>[0,i])},{},{left:String(left),right:String(right),window:chars.slice(left,right+1).join(''),best:String(best)},{characters:right+1},left>oldLeft?2:3);}
  push('complete',`Longest length = ${best}`,`A longest unique substring is ${JSON.stringify(chars.slice(bestStart,bestStart+best).join(''))}.`,visual,{},{result:String(best),substring:chars.slice(bestStart,bestStart+best).join('')},{characters:chars.length},4);return frames;
 }
 throw new Error('No visualization is available for this topic.');
}
