import { generateArrayTrace } from '../../algorithms/visualizationEngine';
import { MAX_STRUCTURE_SIZE, type LabFrame, type ElementState, type StructureId, type StructureState, type StructureOperation, type StructureTrace, type TreeNode } from './types';

export const cloneStructure = <T extends StructureState>(state: T): T => structuredClone(state);
export function createStructure(id: StructureId): StructureState {
  if (id === 'graph') return { kind: 'graph', nextId: 7, directed: false, nodes: 'ABCDEFG'.split('').map(id => ({ id, label: id })), edges: [['A','B'],['A','C'],['B','D'],['B','E'],['C','F'],['C','G'],['D','E'],['E','F']].map(([from,to]) => ({ from,to })) };
  if (id === 'hash-map') return { kind: 'hash', nextId: 0, buckets: Array.from({ length: 8 }, () => []) };
  if (id === 'bst') {
    let state: StructureState = { kind: 'tree', root: null, nodes: [], nextId: 0 };
    for (const value of [30,15,45,8,22,38,55]) state = runStructureOperation(state, { type: 'tree-insert', value }).final;
    return state;
  }
  const values = id === 'array' ? [10,25,7,42,18,33,5,29] : id === 'linked-list' ? [15,8,23,42,11] : id === 'heap' ? [5,10,8,15,20,12,9] : [15,22,7];
  return { kind: 'sequence', structure: id, nextId: values.length, items: values.map((value,index) => ({ id: `n${index}`, value })) };
}
export const structureSize = (state: StructureState) => state.kind === 'sequence' ? state.items.length : state.kind === 'tree' ? state.nodes.length : state.kind === 'graph' ? state.nodes.length : state.buckets.reduce((n,b) => n+b.length,0);
export const hashKey = (key: string, capacity = 8) => [...key].reduce((sum,char) => sum + char.charCodeAt(0),0) % capacity;

/** One operation commits one immutable result. Playback snapshots never mutate it. */
export function runStructureOperation(input: StructureState, op: StructureOperation): StructureTrace {
  const state = cloneStructure(input); const frames: LabFrame[] = [];
  let comparisons = 0, writes = 0, result = '';
  const record = (event: string, title: string, explanation: string, active: string[] = [], mark: ElementState = 'active', variables: Record<string,string> = {}) => {
    frames.push({ id: `operation-${frames.length}`, event, title, explanation, detail: explanation, visual: cloneStructure(state), marks: Object.fromEntries(active.map(id=>[id,mark])), variables, metrics: { comparisons, writes, size: structureSize(state) } });
  };
  const ensureRoom = () => { if (structureSize(state) >= MAX_STRUCTURE_SIZE) throw new Error(`This lab supports at most ${MAX_STRUCTURE_SIZE} elements.`); };
  if ('value' in op && typeof op.value === 'number' && (!Number.isFinite(op.value) || Math.abs(op.value)>1e6)) throw new Error('Use a finite number between -1,000,000 and 1,000,000.');
  record('ready', 'Operation ready', 'The captured starting state is shown. Step forward to inspect each change.');
  if (op.type === 'clear') {
    if (state.kind === 'sequence') state.items = []; else if (state.kind === 'tree') { state.root = null; state.nodes = []; } else if (state.kind === 'hash') state.buckets = state.buckets.map(()=>[]); else { state.nodes=[]; state.edges=[]; }
    writes++; result='Structure cleared'; record('delete','Clear structure','Remove all elements. The structure is now empty.');
  } else if (state.kind === 'sequence') {
    const items = state.items;
    const newItem = (value: number) => ({ id: `n${state.nextId++}`, value });
    if (state.structure === 'array' && ['insert','delete','update','access','search'].includes(op.type)) {
      if (op.type === 'insert') ensureRoom();
      if (!['insert','delete','update','access','search'].includes(op.type)) throw new Error('Unsupported array operation.');
      const arrayOp = op as Extract<StructureOperation,{type:'insert'|'update'}> | Extract<StructureOperation,{type:'delete'|'access'}> | Extract<StructureOperation,{type:'search'}>;
      if ('index' in arrayOp && !Number.isInteger(arrayOp.index)) throw new Error('Index must be an integer.');
      const trace=generateArrayTrace(items.map(item=>item.value),arrayOp);
      if(trace.steps[0]?.operation === 'Invalid operation') throw new Error(trace.steps[0].explanation);
      // Preserve source-item identities while adapting the existing array trace.
      const inserted=op.type==='insert'?newItem(op.value):null;
      for(const step of trace.steps){
        let visualItems = items.map(item=>({...item}));
        const mutated=step.values.length!==items.length || step.statistics.mutations>0;
        if(mutated && op.type==='insert') visualItems.splice(op.index,0,inserted!);
        if(mutated && op.type==='delete') visualItems.splice(op.index,1);
        if(mutated && op.type==='update') visualItems[op.index]={...visualItems[op.index],value:op.value};
        // The existing engine exposes complete before/after snapshots, not fictitious physical shift frames.
        if(visualItems.length!==step.values.length) visualItems=items.map(item=>({...item}));
        state.items=visualItems;
        comparisons=step.statistics.comparisons;writes=step.statistics.mutations;
        const active=step.activeIndices.map(index=>visualItems[index]?.id).filter((id):id is string=>Boolean(id));
        record(step.operation,step.operation,step.explanation,active,op.type==='search'?'compare':op.type==='delete'?'delete':op.type==='insert'?'insert':op.type==='update'?'update':'active',step.variables);
      }
      state.items = [...items.map(item=>({...item}))];
      if(op.type==='insert')state.items.splice(op.index,0,inserted!);
      if(op.type==='delete')state.items.splice(op.index,1);
      if(op.type==='update')state.items[op.index]={...state.items[op.index],value:op.value};
      result=op.type==='search' ? trace.result===null?'Value not found':`Found at index ${trace.result}` : op.type==='access'?`Value: ${trace.result}`:`${op.type} completed`;
    } else if (state.structure === 'linked-list' && ['insert','delete','access','update','search'].includes(op.type)) {
      if(op.type==='search') {
        result='Value not found';
        for(let i=0;i<items.length;i++){comparisons++;const found=items[i].value===op.value;record(found?'found':'visit',found?'Match found':`Follow node ${i}`,found?`${op.value} is at position ${i}.`:`Visit ${items[i].value}; follow its next reference.`,[items[i].id],found?'done':'compare',{position:String(i),next:items[i+1]?.id??'null'});if(found){result=`Found at position ${i}`;break;}}
      } else if ('index' in op) {
        if(!Number.isInteger(op.index)||op.index<0||op.index>=items.length+(op.type==='insert'?1:0))throw new Error(`Position must be between 0 and ${Math.max(0,items.length-(op.type==='insert'?0:1))}.`);
        for(let i=0;i<Math.min(op.index,items.length);i++){comparisons++;record('visit','Follow next reference',`Visit ${items[i].value} on the way to position ${op.index}.`,[items[i].id]);}
        if(op.type==='insert'){ensureRoom();const item=newItem(op.value);items.splice(op.index,0,item);writes++;record('link','Link the new node',`Insert ${op.value} at position ${op.index}. ${op.index===0?'Head now points to the new node.':'The preceding node now points to the new node.'} Its next reference is ${items[op.index+1]?.id??'null'}.`,[item.id],'insert');}
        else if(op.type==='delete'){record('delete','Select node to remove',`Remove ${items[op.index].value}; preserve its next reference.`,[items[op.index].id],'delete');items.splice(op.index,1);writes++;record('link','Reconnect the list',op.index===0?'Head advances to the next node.':'The previous node bypasses the removed node.');}
        else if(op.type==='update'){items[op.index].value=op.value;writes++;record('update','Update node value',`The node at position ${op.index} now stores ${op.value}.`,[items[op.index].id],'update');}
        else record('found','Access node',`Position ${op.index} stores ${items[op.index].value}.`,[items[op.index].id],'done');
        result=`${op.type} completed`;
      }
    } else if(state.structure==='stack'||state.structure==='queue'){
      const top=state.structure==='stack'?items.length-1:0;
      if(op.type==='push'||op.type==='enqueue'){ensureRoom();const item=newItem(op.value);items.push(item);writes++;record('insert',state.structure==='stack'?'Push onto top':'Enqueue at rear',`${op.value} enters at the ${state.structure==='stack'?'top':'rear'}.`,[item.id],'insert');result=`Added ${op.value}`;}
      else if(op.type==='pop'||op.type==='dequeue'||op.type==='peek'){
        if(!items.length)throw new Error(`The ${state.structure} is empty; nothing to ${op.type}.`);
        const item=items[top];result=`${op.type==='peek'?'Peek':'Removed'}: ${item.value}`;record(op.type==='peek'?'found':'delete',result,`${state.structure==='stack'?'LIFO selects the most recently added value.':'FIFO selects the earliest value.'} ${op.type==='peek'?'Peek leaves the structure unchanged.':''}`,[item.id],op.type==='peek'?'done':'delete');
        if(op.type!=='peek'){items.splice(top,1);writes++;record('update','Update boundary',`The ${state.structure==='stack'?'top':'front'} now points to ${items[state.structure==='stack'?items.length-1:0]?.value??'nothing'}.`);}
      }else throw new Error('Choose a valid operation for this structure.');
    } else if(state.structure==='heap'){
      const swap=(a:number,b:number)=>{[items[a],items[b]]=[items[b],items[a]];writes+=2;record('swap','Restore the heap order',`Swap positions ${a} and ${b}; smaller values move toward the root.`,[items[a].id,items[b].id],'swap');};
      if(op.type==='heap-insert'){ensureRoom();items.push(newItem(op.value));writes++;let i=items.length-1;record('insert','Append the leaf',`Append ${op.value} to preserve the complete-tree shape.`,[items[i].id],'insert');while(i>0){const p=Math.floor((i-1)/2);comparisons++;record('compare','Compare with parent',`Compare ${items[i].value} with parent ${items[p].value}.`,[items[i].id,items[p].id],'compare');if(items[p].value<=items[i].value)break;swap(i,p);i=p;}result=`Inserted ${op.value}`;}
      else if(op.type==='extract'){if(!items.length)throw new Error('The heap is empty.');result=`Extracted minimum: ${items[0].value}`;record('delete','Extract the root',result,[items[0].id],'delete');const last=items.pop()!;if(items.length){items[0]=last;writes++;record('update','Replace the root',`Move the last leaf ${last.value} to the root.`,[last.id],'update');let i=0;while(2*i+1<items.length){let child=2*i+1;if(child+1<items.length){comparisons++;if(items[child+1].value<items[child].value)child++;}comparisons++;record('compare','Choose the smaller child',`Compare parent ${items[i].value} with child ${items[child].value}.`,[items[i].id,items[child].id],'compare');if(items[i].value<=items[child].value)break;swap(i,child);i=child;}}}
      else if(op.type==='peek'){if(!items.length)throw new Error('The heap is empty.');result=`Minimum: ${items[0].value}`;record('found','Inspect minimum',result,[items[0].id],'done');}
      else throw new Error('Choose Insert, Extract minimum, or Peek.');
    } else throw new Error('This operation does not apply to the selected structure.');
  } else if(state.kind==='tree') {
    const node=(id:string|null)=>state.nodes.find(n=>n.id===id);
    if(op.type==='tree-insert'||op.type==='tree-delete'||op.type==='search'){
      let current=node(state.root),parent:TreeNode|undefined;let side:'left'|'right'='left';
      while(current){comparisons++;record('compare',`Compare with ${current.value}`,`${op.value} ${op.value===current.value?'equals':op.value<current.value?'is smaller than':'is larger than'} ${current.value}.`,[current.id],'compare');if(op.value===current.value)break;parent=current;side=op.value<current.value?'left':'right';current=node(current[side]);}
      if(op.type==='search'){result=current?`Found ${op.value}`:`${op.value} not found`;record(current?'found':'miss',result,current?'The search reached the matching node.':'The search reached an empty child reference.',current?[current.id]:[],current?'done':'active');}
      else if(op.type==='tree-insert'){if(current){result='Duplicate ignored';record('reject',result,'This BST stores distinct values; existing nodes are unchanged.',[current.id],'rejected');}else{ensureRoom();const added:TreeNode={id:`n${state.nextId++}`,value:op.value,left:null,right:null};state.nodes.push(added);if(parent)parent[side]=added.id;else state.root=added.id;writes++;result=`Inserted ${op.value}`;record('insert',result,parent?`Attach ${op.value} as the ${side} child of ${parent.value}.`:'The new node becomes the root.',[added.id],'insert');}}
      else if(!current){result='Value not found';record('miss',result,'No node was removed.');}
      else {const removedValue=current.value;if(current.left&&current.right){let successor=node(current.right)!;let successorParent=current;while(successor.left){comparisons++;record('visit','Find inorder successor',`Follow the left child from ${successor.value}.`,[successor.id]);successorParent=successor;successor=node(successor.left)!;}current.value=successor.value;writes++;record('update','Use inorder successor',`Replace ${removedValue} with successor ${successor.value}; preserve the BST ordering.`,[current.id,successor.id],'update');parent=successorParent;side=successorParent===current?'right':'left';current=successor;}
        const replacement=current.left??current.right;if(parent)parent[side]=replacement;else state.root=replacement;state.nodes=state.nodes.filter(n=>n.id!==current!.id);writes++;result=`Deleted ${removedValue}`;record('link',result,'Reconnect the parent to the remaining child, or to null for a leaf.');}
    }else if(['inorder','preorder','postorder','levelorder'].includes(op.type)){
      const order:number[]=[];const visit=(n:TreeNode)=>{order.push(n.value);record('visit',`Visit ${n.value}`,`Traversal so far: ${order.join(' → ')}`,[n.id],'done',{order:order.join(', ')});};
      const walk=(id:string|null)=>{const n=node(id);if(!n)return;if(op.type==='preorder')visit(n);walk(n.left);if(op.type==='inorder')visit(n);walk(n.right);if(op.type==='postorder')visit(n);};
      if(op.type==='levelorder'){const q=state.root?[state.root]:[];while(q.length){const n=node(q.shift()!)!;visit(n);if(n.left)q.push(n.left);if(n.right)q.push(n.right);}}else walk(state.root);
      result=order.length?order.join(' → '):'Empty traversal';
    }else throw new Error('Choose a BST operation.');
  } else if(state.kind==='hash') {
    if(!('key' in op))throw new Error('Choose a hash table operation.');
    const key=op.key.trim();if(!key||key.length>64)throw new Error('Use a key of 1–64 characters.');if(op.type==='put'&&op.value.length>128)throw new Error('Values support at most 128 characters.');
    const index=hashKey(key,state.buckets.length);const bucket=state.buckets[index];
    record('compute','Hash the key',`Sum Unicode code points (first UTF-16 code unit per character), then take modulo ${state.buckets.length}. ${JSON.stringify(key)} maps to bucket ${index}.`,[`bucket-${index}`],'active',{key,bucket:String(index)});
    let found=-1;for(let i=0;i<bucket.length;i++){comparisons++;record('compare','Inspect the collision chain',`Compare ${JSON.stringify(key)} with ${JSON.stringify(bucket[i].key)}.`,[bucket[i].key],'compare');if(bucket[i].key===key){found=i;break;}}
    if(op.type==='put'){if(found<0){ensureRoom();bucket.push({key,value:op.value});}else bucket[found]={key,value:op.value};writes++;result=found<0?'Entry inserted':'Entry updated';record(found<0?'insert':'update',result,`${key} → ${op.value} is stored in bucket ${index}.`,[key],found<0?'insert':'update');}
    else if(op.type==='get'){result=found<0?'Key not found':`${key} → ${bucket[found].value}`;record(found<0?'miss':'found',result,found<0?'The collision chain was exhausted.':'The matching key supplies the value.',found<0?[]:[key],found<0?'active':'done');}
    else {result=found<0?'Key not found':'Entry removed';if(found>=0){bucket.splice(found,1);writes++;}record('delete',result,'Other entries retain their bucket and chain order.');}
  } else if(state.kind==='graph') {
    const valid=(id:string)=>state.nodes.some(node=>node.id===id);
    if(op.type==='bfs'||op.type==='dfs'){
      if(!valid(op.start))throw new Error('Select an existing start node.');
      const pending=[op.start],discovered=new Set([op.start]),visited:string[]=[];
      while(pending.length){const id=op.type==='bfs'?pending.shift()!:pending.pop()!;visited.push(id);record('visit',`Visit ${id}`,`${op.type.toUpperCase()} visit order: ${visited.join(' → ')}.`,[...visited],'done',{current:id,[op.type==='bfs'?'queue':'stack']:pending.join(', ')||'empty',order:visited.join(', ')});
        const neighbors=state.edges.flatMap(edge=>edge.from===id?[edge.to]:!state.directed&&edge.to===id?[edge.from]:[]);if(op.type==='dfs')neighbors.reverse();for(const next of neighbors){comparisons++;if(!discovered.has(next)){discovered.add(next);pending.push(next);record('link',`Discover ${next}`,`Follow the existing edge ${id} ${state.directed?'→':'—'} ${next}; add ${next} to the ${op.type==='bfs'?'queue':'stack'}.`,[...visited,`${id}:${next}`],'active',{current:id,frontier:pending.join(', ')});}}
      }result=visited.join(' → ');record('complete','Traversal complete',`${visited.length} of ${state.nodes.length} nodes are reachable from ${op.start}. Disconnected nodes stay unvisited.`,visited,'done',{order:result});
    }else if(op.type==='add-node'){const label=op.label.trim();if(!/^[A-Za-z0-9]{1,4}$/.test(label))throw new Error('Node labels need 1–4 letters or digits.');if(valid(label))throw new Error('This node already exists.');ensureRoom();state.nodes.push({id:label,label});writes++;result=`Added node ${label}`;record('insert',result,'The new node has no edges until connected.',[label],'insert');}
    else if(op.type==='remove-node'){if(!valid(op.label))throw new Error('Choose an existing node.');state.nodes=state.nodes.filter(n=>n.id!==op.label);state.edges=state.edges.filter(e=>e.from!==op.label&&e.to!==op.label);writes++;result='Node and incident edges removed';record('delete',result,'No edge retains a missing endpoint.');}
    else if(op.type==='add-edge'||op.type==='remove-edge'){if(!valid(op.from)||!valid(op.to))throw new Error('Both endpoints must exist.');const same=(e:{from:string;to:string})=>e.from===op.from&&e.to===op.to||!state.directed&&e.from===op.to&&e.to===op.from;if(op.type==='add-edge'){if(state.edges.some(same))throw new Error('This edge already exists.');if(state.edges.length>=64)throw new Error('At most 64 edges are supported.');state.edges.push({from:op.from,to:op.to});}else state.edges=state.edges.filter(e=>!same(e));writes++;result=op.type==='add-edge'?'Edge added':'Edge removed';record('link',result,`${op.from} ${state.directed?'→':'—'} ${op.to}`,[op.from,op.to]);}
    else throw new Error('Choose a graph operation.');
  }
  if(frames[frames.length-1]?.event!=='complete')record('complete',result||'Operation complete',result||'The resulting structure is ready for another operation.');
  return {frames,final:cloneStructure(state),result};
}
