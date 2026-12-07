export type LabMode = 'explore' | 'learn' | 'challenge';
export type ElementState = 'default' | 'active' | 'compare' | 'swap' | 'insert' | 'delete' | 'update' | 'done' | 'rejected' | 'backtrack';
export type StructureId = 'array' | 'linked-list' | 'stack' | 'queue' | 'bst' | 'graph' | 'hash-map' | 'heap';
export interface ValueItem { id: string; value: number }
export interface TreeNode extends ValueItem { left: string | null; right: string | null }
export interface GraphNode { id: string; label: string }
export interface GraphEdge { from: string; to: string }
export type StructureState =
  | { kind: 'sequence'; structure: 'array' | 'linked-list' | 'stack' | 'queue' | 'heap'; items: ValueItem[]; nextId: number }
  | { kind: 'tree'; root: string | null; nodes: TreeNode[]; nextId: number }
  | { kind: 'graph'; nodes: GraphNode[]; edges: GraphEdge[]; directed: boolean; nextId: number }
  | { kind: 'hash'; buckets: Array<Array<{ key: string; value: string }>>; nextId: number };
export type LabVisual = StructureState
  | { kind: 'bars'; items: ValueItem[] }
  | { kind: 'board'; board: number[][]; row: number; column: number }
  | { kind: 'table'; rows: string[]; columns: string[]; cells: Array<Array<number | null>>; active: [number, number] | null; dependencies: Array<[number, number]> }
  | { kind: 'timeline'; end: number; intervals: Array<{ id: string; start: number; end: number; state: 'neutral' | 'active' | 'accepted' | 'rejected' }> };
export interface LabFrame {
  id: string;
  event: string;
  title: string;
  explanation: string;
  detail: string;
  visual: LabVisual;
  marks: Record<string, ElementState>;
  metrics: Record<string, number>;
  variables: Record<string, string>;
  codeLine?: number;
}
export interface LabTopic {
  id: string; category: string; title: string; description: string;
  difficulty: 'Beginner' | 'Intermediate'; time: string; space: string;
  assumption: string; use: string; caution: string; pseudocode: string[];
}
export type StructureOperation =
  | { type: 'insert' | 'update'; value: number; index: number }
  | { type: 'delete' | 'access'; index: number }
  | { type: 'search'; value: number }
  | { type: 'push' | 'enqueue' | 'tree-insert' | 'tree-delete' | 'heap-insert'; value: number }
  | { type: 'pop' | 'dequeue' | 'peek' | 'clear' | 'extract' | 'inorder' | 'preorder' | 'postorder' | 'levelorder' }
  | { type: 'put'; key: string; value: string }
  | { type: 'get' | 'remove'; key: string }
  | { type: 'bfs' | 'dfs'; start: string }
  | { type: 'add-node' | 'remove-node'; label: string }
  | { type: 'add-edge' | 'remove-edge'; from: string; to: string };
export interface StructureTrace { frames: LabFrame[]; final: StructureState; result: string; }
export const MAX_STRUCTURE_SIZE = 32;
export const MAX_ARRAY_SIZE = 48;
export const MAX_TRACE_FRAMES = 12000;
