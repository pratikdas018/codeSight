// Reviewed examples, addressed by identifier rather than executable URL payloads.
const examples:Record<string,{title:string;source:string}>={
 'bubble-sort':{title:'Bubble Sort',source:`const values = [42, 17, 8, 31];
for (let end = values.length - 1; end > 0; end--) {
  for (let i = 0; i < end; i++) {
    if (values[i] > values[i + 1]) {
      const temporary = values[i];
      values[i] = values[i + 1];
      values[i + 1] = temporary;
    }
  }
}
console.log(values);`},
 'selection-sort':{title:'Selection Sort',source:`const values = [42, 17, 8, 31];
for (let start = 0; start < values.length; start++) {
  let minimum = start;
  for (let i = start + 1; i < values.length; i++) {
    if (values[i] < values[minimum]) minimum = i;
  }
  const temporary = values[start];
  values[start] = values[minimum];
  values[minimum] = temporary;
}
console.log(values);`},
 'linear-search':{title:'Linear Search',source:`const values = [42, 17, 8, 31];
const target = 8;
let result = -1;
for (let i = 0; i < values.length; i++) {
  if (values[i] === target) {
    result = i;
    break;
  }
}
console.log(result);`},
 'binary-search':{title:'Binary Search',source:`const values = [8, 17, 31, 42];
const target = 31;
let low = 0;
let high = values.length - 1;
let result = -1;
while (low <= high) {
  const middle = Math.floor((low + high) / 2);
  if (values[middle] === target) {
    result = middle;
    break;
  }
  if (values[middle] < target) low = middle + 1;
  else high = middle - 1;
}
console.log(result);`},
 fibonacci:{title:'Fibonacci tabulation',source:`const n = 10;
const table = [0, 1];
for (let i = 2; i <= n; i++) {
  table[i] = table[i - 1] + table[i - 2];
}
console.log(table[n]);`},
 array:{title:'Array operations',source:`const values = [10, 25, 7, 42];
values.splice(1, 0, 40);
console.log(values);
console.log(values[1]);
values.splice(1, 1);
console.log(values);`},
 stack:{title:'Stack: last in, first out',source:`const stack = [15, 22, 7];
stack.push(40);
console.log(stack[stack.length - 1]);
console.log(stack.pop());
console.log(stack);`},
 queue:{title:'Queue: first in, first out',source:`const queue = [15, 22, 7];
queue.push(40);
console.log(queue[0]);
console.log(queue.shift());
console.log(queue);`},
};
export const getLabExample=(id:string|null)=>id&&Object.prototype.hasOwnProperty.call(examples,id)?examples[id]:null;
export const labExampleLink=(id:string)=>`/playground?language=javascript&lab=${encodeURIComponent(id)}`;
