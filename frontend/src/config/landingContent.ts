import { BarChart3, Binary, Braces, Code2, GitBranch, Layers3, ListTree, Network, Palette, Search, Terminal, Workflow } from "lucide-react";
import type { SupportedLanguage } from "../utils/types";
import { playgroundLink } from "./playgroundLinks";

export const popularExamples = [
  { id: "bubble-sort", title: "Bubble Sort", category: "Sorting algorithm", description: "Watch neighboring values swap their way into order.", href: "/algorithms?category=sorting&algorithm=bubble-sort", icon: BarChart3, accent: "violet" },
  { id: "binary-search", title: "Binary Search", category: "Searching algorithm", description: "Find your target by cutting the search space in half.", href: "/algorithms?category=searching&algorithm=binary-search", icon: Search, accent: "blue" },
  { id: "selection-sort", title: "Selection Sort", category: "Sorting algorithm", description: "Find the minimum. Place it. See the pattern emerge.", href: "/algorithms?category=sorting&algorithm=selection-sort", icon: ListTree, accent: "cyan" },
  { id: "factorial", title: "Recursion", category: "Programming concept", description: "Follow each function call, all the way down and back.", href: playgroundLink("javascript", "factorial"), icon: GitBranch, accent: "pink" },
] as const;

export const features = [
  { title: "Five languages. One workspace.", description: "Explore JavaScript, Python, C, C++, and Java without switching your learning environment.", icon: Code2, accent: "blue", href: "#languages" },
  { title: "Execution you can follow", description: "Turn a program into a timeline. Inspect each frame and connect every change to a line of code.", icon: Workflow, accent: "cyan", href: playgroundLink() },
  { title: "Make memory make sense", description: "Inspect supported stack, heap, variable, and pointer snapshots as your program runs.", icon: Layers3, accent: "pink", href: playgroundLink("c") },
  { title: "A step in the right direction", description: "Play, pause, rewind, and move through execution at a pace that works for you.", icon: GitBranch, accent: "green", href: "#live-demo" },
  { title: "Your theme. Your focus.", description: "Thoughtful dark and light themes, with a system setting that follows your device.", icon: Palette, accent: "amber", href: "#theme-controls" },
  { title: "Algorithms, brought to life", description: "See comparisons, swaps, and search decisions unfold through interactive visualizations.", icon: Network, accent: "violet", href: "/algorithms" },
] as const;

export interface LandingLanguage {
  id: SupportedLanguage;
  label: string;
  mark: string;
  accent: string;
  runtime: string;
  title: string;
  description: string;
  concepts: string[];
  code: string;
  filename: string;
}

export const languages: LandingLanguage[] = [
  { id: "javascript", label: "JavaScript", mark: "JS", accent: "amber", runtime: "Node.js execution", title: "Follow the logic. See every call.", description: "Go beyond the console. Step through synchronous JavaScript and understand how each function and variable shapes the result.", concepts: ["Function calls & scope", "Variables & references", "Recursion & stack frames", "Arrays & objects"], code: `function sum(values) {\n  let total = 0;\n  for (const value of values) {\n    total += value;\n  }\n  return total;\n}\n\nconsole.log(sum([2, 4, 6]));`, filename: "main.js" },
  { id: "python", label: "Python", mark: "Py", accent: "blue", runtime: "Python execution", title: "A clearer picture of Python.", description: "Follow loops, function calls, and changing values. Connect Python’s readable syntax to the execution happening behind it.", concepts: ["Function stack frames", "Variables & values", "Lists & dictionaries", "Loops & recursion"], code: `def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nresult = factorial(4)\nprint(result)`, filename: "main.py" },
  { id: "c", label: "C", mark: "C", accent: "cyan", runtime: "GCC compilation", title: "Get closer to the memory.", description: "Compile C programs and inspect available execution snapshots. Build intuition for values, pointers, and the stack.", concepts: ["Stack variables", "Pointers & addresses", "Arrays & iteration", "Function calls"], code: `#include <stdio.h>\n\nint main(void) {\n  int values[] = {2, 4, 6};\n  int total = 0;\n  for (int i = 0; i < 3; i++) {\n    total += values[i];\n  }\n  printf("%d\\n", total);\n  return 0;\n}`, filename: "main.c" },
  { id: "cpp", label: "C++", mark: "C++", accent: "violet", runtime: "G++ compilation", title: "Understand what your C++ is doing.", description: "Compile and run C++ in the shared workspace, then inspect supported variable, container, and call snapshots.", concepts: ["Variables & references", "Containers & iteration", "Stack snapshots", "Function calls"], code: `#include <iostream>\n#include <vector>\n\nint main() {\n  std::vector<int> values = {2, 4, 6};\n  int total = 0;\n  for (int value : values) {\n    total += value;\n  }\n  std::cout << total;\n}`, filename: "main.cpp" },
  { id: "java", label: "Java", mark: "Jv", accent: "pink", runtime: "JDK compilation", title: "Connect each call to the bigger picture.", description: "Run Java programs and inspect supported stack and variable snapshots. Watch familiar object-oriented code become easier to reason about.", concepts: ["Method calls", "Local variables", "Arrays & loops", "Recursion frames"], code: `public class Main {\n  static int factorial(int n) {\n    if (n <= 1) return 1;\n    return n * factorial(n - 1);\n  }\n\n  public static void main(String[] args) {\n    System.out.println(factorial(4));\n  }\n}`, filename: "Main.java" },
];

export const learningTools = [
  { title: "Explore Data Structures", description: "Build intuition for arrays, stacks, queues, trees, and graphs through interactive operations.", href: "/data-structures", icon: Network, accent: "blue" },
  { title: "Explore Algorithms", description: "Connect the dots in sorting, searching, and problem-solving with visual steps.", href: "/algorithms", icon: Binary, accent: "violet" },
  { title: "Your Code Playground", description: "Write a little code. Run it. Discover exactly how your logic comes together.", href: playgroundLink(), icon: Terminal, accent: "cyan" },
] as const;

export const resourceLinks = [
  { label: "About AlgoLoom", href: "/about" },
  { label: "Learning guides & examples", href: "/learn" },
  { label: "Algorithm studio", href: "/algorithms" },
  { label: "Data structure guides", href: "/learn/data-structures" },
  { label: "Developer tool guides", href: "/learn/developer-tools" },
  { label: "Source on GitHub", href: "https://github.com/pratikdas018/codeSight" },
] as const;

export const directoryIcon = Braces;
