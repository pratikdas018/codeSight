import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { generateSortingSteps,sortingAlgorithms,generateSearchSteps,searchAlgorithms } from '../src/algorithms/visualizationEngine';
import { createStructure,cloneStructure,runStructureOperation,hashKey } from '../src/features/visual-learning/structureEngine';
import { defaultAlgorithmInput,generateAlgorithmTrace,parseLabNumbers } from '../src/features/visual-learning/algorithmEngine';
import { algorithmTopics,resolveAlgorithm,structureIds } from '../src/features/visual-learning/catalog';
import { readLabPreferences } from '../src/features/visual-learning/preferences';
import { getLabExample } from '../src/config/labExamples';
import { parsePlaygroundLink } from '../src/config/playgroundLinks';
import type { StructureState,StructureOperation } from '../src/features/visual-learning/types';
const seq=(state:StructureState)=>{assert.equal(state.kind,'sequence');if(state.kind!=='sequence')throw new Error('not sequence');return state.items.map(i=>i.value);};
const op=(state:StructureState,operation:StructureOperation)=>runStructureOperation(state,operation).final;
const empty=(id:Parameters<typeof createStructure>[0])=>op(createStructure(id),{type:'clear'});
test('array traces preserve identities, immutable history and all insertion boundaries',()=>{
 for(const index of [0,4,8]){const before=createStructure('array');const original=structuredClone(before);const trace=runStructureOperation(before,{type:'insert',index,value:99});const expected=seq(before);expected.splice(index,0,99);assert.deepEqual(seq(trace.final),expected);assert.deepEqual(before,original);const ids=trace.final.kind==='sequence'?trace.final.items.map(i=>i.id):[];assert.equal(new Set(ids).size,ids.length);assert.deepEqual(trace.frames[0].visual,original);}
 let state=empty('array');state=op(state,{type:'insert',index:0,value:2});state=op(state,{type:'insert',index:1,value:2});state=op(state,{type:'update',index:0,value:-5});assert.deepEqual(seq(state),[-5,2]);assert.equal(runStructureOperation(state,{type:'search',value:2}).result,'Found at index 1');assert.equal(runStructureOperation(state,{type:'access',index:0}).result,'Value: -5');state=op(state,{type:'delete',index:0});assert.deepEqual(seq(state),[2]);assert.throws(()=>op(state,{type:'delete',index:4}));assert.throws(()=>op(state,{type:'access',index:-1}));assert.throws(()=>op(state,{type:'insert',index:.5,value:1}));assert.equal(runStructureOperation(empty('array'),{type:'search',value:1}).result,'Value not found');
});
test('linked list handles empty, head, middle, tail, duplicates and null-safe boundaries',()=>{
 let state=empty('linked-list');for(const [index,value] of [[0,2],[0,1],[2,3],[1,2]])state=op(state,{type:'insert',index,value});assert.deepEqual(seq(state),[1,2,2,3]);for(const index of [3,1,0])state=op(state,{type:'delete',index});assert.deepEqual(seq(state),[2]);assert.equal(runStructureOperation(state,{type:'search',value:9}).result,'Value not found');assert.throws(()=>op(empty('linked-list'),{type:'delete',index:0}));
});
test('stack is LIFO; queue is FIFO; peek is non-mutating and underflow is rejected',()=>{
 for(const id of ['stack','queue'] as const){let state=empty(id);state=op(state,{type:id==='stack'?'push':'enqueue',value:1});state=op(state,{type:id==='stack'?'push':'enqueue',value:2});const original=cloneStructure(state);assert.match(runStructureOperation(state,{type:'peek'}).result,id==='stack'?/2/:/1/);assert.deepEqual(state,original);state=op(state,{type:id==='stack'?'pop':'dequeue'});assert.deepEqual(seq(state),id==='stack'?[1]:[2]);assert.throws(()=>op(empty(id),{type:'peek'}));assert.throws(()=>op(empty(id),{type:id==='stack'?'pop':'dequeue'}));}
});
function bstInvariant(state:StructureState){assert.equal(state.kind,'tree');if(state.kind!=='tree')return;const seen=new Set<string>();const walk=(id:string|null,min:number,max:number):number[]=>{if(!id)return[];assert.ok(!seen.has(id));seen.add(id);const node=state.nodes.find(n=>n.id===id);assert.ok(node);assert.ok(node.value>min&&node.value<max);return [...walk(node.left,min,node.value),node.value,...walk(node.right,node.value,max)];};const sorted=walk(state.root,-Infinity,Infinity);assert.equal(seen.size,state.nodes.length);return sorted;}
test('BST preserves topology and ordering through root, leaf, internal and successor deletion',()=>{
 let state=createStructure('bst');assert.deepEqual(bstInvariant(state),[8,15,22,30,38,45,55]);const duplicate=op(state,{type:'tree-insert',value:30});assert.deepEqual(duplicate,state);for(const value of [30,8,45,15,22,38,55]){state=op(state,{type:'tree-delete',value});bstInvariant(state);}assert.deepEqual(bstInvariant(state),[]);state=op(state,{type:'tree-insert',value:4});assert.match(runStructureOperation(state,{type:'search',value:4}).result,/Found/);assert.equal(runStructureOperation(createStructure('bst'),{type:'preorder'}).result,'30 → 15 → 8 → 22 → 45 → 38 → 55');assert.equal(runStructureOperation(createStructure('bst'),{type:'inorder'}).result,'8 → 15 → 22 → 30 → 38 → 45 → 55');
});
test('heap insertion and extraction restore the min-heap without globally sorting',()=>{
 let state=empty('heap');const values=[8,3,9,1,1,12,-5];for(const value of values){state=op(state,{type:'heap-insert',value});const a=seq(state);for(let i=1;i<a.length;i++)assert.ok(a[Math.floor((i-1)/2)]<=a[i]);}
 const extracted:number[]=[];while(seq(state).length){extracted.push(seq(state)[0]);state=op(state,{type:'extract'});const a=seq(state);for(let i=1;i<a.length;i++)assert.ok(a[Math.floor((i-1)/2)]<=a[i]);}assert.deepEqual(extracted,[...values].sort((a,b)=>a-b));assert.throws(()=>op(state,{type:'extract'}));
});
test('hash table uses its real fixed hash and collision chains for updates, lookup and removal',()=>{
 assert.equal(hashKey('ab'),hashKey('ba'));let state=empty('hash-map');state=op(state,{type:'put',key:'ab',value:'one'});state=op(state,{type:'put',key:'ba',value:'two'});state=op(state,{type:'put',key:'ab',value:'updated'});assert.match(runStructureOperation(state,{type:'get',key:'ab'}).result,/updated/);assert.match(runStructureOperation(state,{type:'get',key:'ba'}).result,/two/);state=op(state,{type:'remove',key:'ab'});assert.equal(runStructureOperation(state,{type:'get',key:'ab'}).result,'Key not found');assert.match(runStructureOperation(state,{type:'get',key:'ba'}).result,/two/);assert.throws(()=>op(state,{type:'put',key:'',value:'x'}));
});
test('graph traversals handle cycles, disconnected nodes, self-loops, direction and endpoint validation',()=>{
 let state=empty('graph');for(const label of ['A','B','C','D'])state=op(state,{type:'add-node',label});for(const [from,to] of [['A','B'],['B','C'],['C','A'],['A','A']])state=op(state,{type:'add-edge',from,to});for(const type of ['bfs','dfs'] as const){const trace=runStructureOperation(state,{type,start:'A'});assert.equal(new Set(trace.result.split(' → ')).size,3);assert.doesNotMatch(trace.result,/D/);}assert.throws(()=>op(state,{type:'bfs',start:'X'}));assert.throws(()=>op(state,{type:'add-edge',from:'A',to:'X'}));assert.throws(()=>op(state,{type:'add-edge',from:'A',to:'B'}));state=op(state,{type:'remove-node',label:'B'});assert.equal(state.kind,'graph');if(state.kind==='graph'){assert.ok(state.edges.every(e=>e.from!=='B'&&e.to!=='B'));state.directed=true;assert.match(runStructureOperation(state,{type:'bfs',start:'A'}).result,/^A$/);}
});
test('all sorting algorithms preserve the multiset, stable identities, snapshots and defined metrics',()=>{
 let seed=17;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed;};const samples=[[],[1],[2,2,1],[-4,0,-1,9],[1,2,3],[5,4,3,2,1],...Array.from({length:12},()=>Array.from({length:random()%24},()=>random()%31-15))];
 for(const algorithm of sortingAlgorithms)for(const values of samples){const original=[...values];const trace=generateSortingSteps(values,algorithm.id);assert.deepEqual(trace[trace.length-1].values,[...values].sort((a,b)=>a-b));assert.deepEqual(values,original);for(const frame of trace){assert.equal(new Set(frame.itemIds).size,values.length);assert.deepEqual([...frame.values].sort((a,b)=>a-b),[...values].sort((a,b)=>a-b));assert.ok(frame.comparisons>=0&&frame.swaps>=0);assert.ok(frame.codeLine!==undefined);}if(algorithm.stable){const last=trace[trace.length-1];for(let i=1;i<last.values.length;i++)if(last.values[i]===last.values[i-1])assert.ok(Number(last.itemIds![i].split('-')[1])>Number(last.itemIds![i-1].split('-')[1]));}}
 const known=generateSortingSteps([3,2,1],'bubble-sort');assert.equal(known[known.length-1].comparisons,3);assert.equal(known[known.length-1].swaps,3);assert.equal(known[known.length-1].assignments,6);assert.throws(()=>generateSortingSteps(Array(49).fill(1),'quick-sort'));
});
test('all search engines return correct sorted-copy or original indexes across boundary cases',()=>{
 for(const algorithm of searchAlgorithms)for(const values of [[],[4],[-5,-5,0,2,9],[9,2,2,-5,0]])for(const target of [-10,-5,0,2,4,9,20]){const trace=generateSearchSteps(values,target,algorithm.id);const found=trace.find(f=>f.foundIndex!==null);assert.equal(Boolean(found),values.includes(target));if(found)assert.equal(found.values[found.foundIndex!],target);}
});
test('DP base cases, recurrence dependencies and final optimum are correct',()=>{
 for(const [n,result] of [[0,0],[1,1],[10,55],[30,832040]]){const frames=generateAlgorithmTrace('fibonacci',{...defaultAlgorithmInput,size:n});assert.equal(frames[frames.length-1].variables.result,String(result));}
 const k=generateAlgorithmTrace('knapsack',{...defaultAlgorithmInput,values:[16,19,23,28],weights:[2,3,4,5],capacity:7});assert.equal(k[k.length-1].variables.result,'44');const emptyK=generateAlgorithmTrace('knapsack',{...defaultAlgorithmInput,values:[],weights:[],capacity:0});assert.equal(emptyK[emptyK.length-1].variables.result,'0');
 for(const [text,pattern,result] of [['ABCBDAB','BDCABA',4],['','ABC',0],['AAA','AA',2]]){const frames=generateAlgorithmTrace('lcs',{...defaultAlgorithmInput,text,pattern});assert.equal(frames[frames.length-1].variables.result,String(result));}
 assert.throws(()=>generateAlgorithmTrace('knapsack',{...defaultAlgorithmInput,values:[1],weights:[0]}));
});
test('sliding windows support negative sums and true duplicate-driven boundary movement',()=>{
 const frames=generateAlgorithmTrace('max-window',{...defaultAlgorithmInput,values:[-5,-2,-8,-1],size:2});assert.equal(frames[frames.length-1].variables.result,'-7');for(const [text,result] of [['abcabcbb',3],['abba',2],['',0],['😀a😀b',3]]){const f=generateAlgorithmTrace('unique-substring',{...defaultAlgorithmInput,text});assert.equal(f[f.length-1].variables.result,String(result));}assert.throws(()=>generateAlgorithmTrace('max-window',{...defaultAlgorithmInput,size:99}));
});
test('N-Queens captures actual rejection and undo; each final board is a valid solution',()=>{
 for(const size of [4,5,6,7,8]){const frames=generateAlgorithmTrace('n-queens',{...defaultAlgorithmInput,size});assert.ok(frames.length<12000);assert.ok(frames.some(f=>f.event==='reject'));const end=frames[frames.length-1];assert.equal(end.event,'complete');assert.equal(end.visual.kind,'board');if(end.visual.kind==='board'){const positions=end.visual.board.map(r=>r.indexOf(1));assert.equal(new Set(positions).size,size);for(let a=0;a<size;a++)for(let b=a+1;b<size;b++)assert.notEqual(Math.abs(positions[a]-positions[b]),b-a);}if(size===4)assert.ok(frames.some(f=>f.event==='backtrack'));}
});
test('activity selection, topic deep links, input limits and preferences are truthful',()=>{
 const frames=generateAlgorithmTrace('activity-selection',defaultAlgorithmInput);const final=frames[frames.length-1];assert.equal(final.visual.kind,'timeline');if(final.visual.kind==='timeline'){const accepted=final.visual.intervals.filter(i=>i.state==='accepted');assert.deepEqual(accepted.map(i=>i.id),['A','C','E','G']);for(let i=1;i<accepted.length;i++)assert.ok(accepted[i].start>=accepted[i-1].end);}
 for(const t of algorithmTopics)assert.equal(resolveAlgorithm(new URLSearchParams({algorithm:t.id})).id,t.id);assert.equal(structureIds.length,8);assert.deepEqual(parseLabNumbers(''),[]);assert.throws(()=>parseLabNumbers('1,,2'));assert.throws(()=>parseLabNumbers('Infinity'));assert.throws(()=>parseLabNumbers(Array(49).fill('1').join(',')));assert.equal(readLabPreferences('{bad').width,310);assert.equal(readLabPreferences('{"version":1,"width":9999}').width,440);
});
test('reviewed examples execute and only known lab IDs can load source into Playground',()=>{
 for(const [id,expected] of [['fibonacci','55'],['linear-search','2'],['binary-search','2']]){const e=getLabExample(id);assert.ok(e);const output:string[]=[];vm.runInNewContext(e.source,{console:{log:(v:unknown)=>output.push(String(v))}},{timeout:1000});assert.deepEqual(output,[expected]);assert.equal(parsePlaygroundLink('?lab='+id).language,'javascript');}
 assert.equal(getLabExample('__proto__'),null);assert.equal(parsePlaygroundLink('?lab=arbitrary-code').labExample,null);
});
