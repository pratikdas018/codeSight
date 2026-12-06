// A fixed teaching example, never an evaluator for arbitrary code.
export interface DemoFrame {
  line: number | null;
  stack: number[];
  explanation: string;
  result: number | null;
  output: string[];
}

const frame = (line: number | null, stack: number[], explanation: string, result: number | null = null, output: string[] = []): DemoFrame => ({ line, stack, explanation, result, output });

export const factorialTrace: readonly DemoFrame[] = [
  frame(null, [], "Ready when you are. Run the example or move through one step at a time."),
  frame(6, [], "Call factorial(4). The result will be assigned after the function returns."),
  frame(1, [4], "Enter factorial(4). A new frame holds n = 4."),
  frame(2, [4], "4 is greater than 1, so the base case does not apply."),
  frame(3, [4], "Keep 4 on the stack and call factorial(3)."),
  frame(1, [4, 3], "Enter factorial(3). factorial(4) is waiting for its result."),
  frame(2, [4, 3], "3 is greater than 1. Continue the recursion."),
  frame(3, [4, 3], "Keep 3 on the stack and call factorial(2)."),
  frame(1, [4, 3, 2], "Enter factorial(2). Each call has its own value of n."),
  frame(2, [4, 3, 2], "2 is greater than 1. One more recursive call is needed."),
  frame(3, [4, 3, 2], "Keep 2 on the stack and call factorial(1)."),
  frame(1, [4, 3, 2, 1], "Enter factorial(1), the deepest call in this example."),
  frame(2, [4, 3, 2, 1], "The base case is true. Return 1 without another recursive call.", 1),
  frame(3, [4, 3, 2], "factorial(1) returned 1. factorial(2) now returns 2 × 1 = 2.", 2),
  frame(3, [4, 3], "factorial(2) returned 2. factorial(3) now returns 3 × 2 = 6.", 6),
  frame(3, [4], "factorial(3) returned 6. factorial(4) now returns 4 × 6 = 24.", 24),
  frame(6, [], "All function calls have returned. Assign 24 to result.", 24),
  frame(7, [], "Print result. The program finishes with an output of 24.", 24, ["24"]),
];
