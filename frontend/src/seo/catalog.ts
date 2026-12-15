import {
  algorithmTopics,
  structureTopics,
} from "../features/visual-learning/catalog";
import { getLabExample, labExampleLink } from "../config/labExamples";
import { FACTORIAL_CODE } from "../config/playgroundLinks";
import { BRAND } from "../brand";
import { additionalGuides, topicConnections, workedExamples } from "./learningContent";

export const SITE_URL = "https://algoloom-code.vercel.app";
export const SOURCE_URL = "https://github.com/pratikdas018/codeSight";
export const GOOGLE_VERIFICATION =
  "o_AbIaACjH--EyMxEREqo1zk4zEGUt82Ade_879VUIs";
export type Section = {
  heading: string;
  text: string;
  items?: string[];
  code?: string;
  table?: { caption: string; columns: string[]; rows: string[][] };
  links?: { label: string; href: string }[];
};
export type PublicPage = {
  path: string;
  title: string;
  heading: string;
  description: string;
  sections: Section[];
  action?: { label: string; href: string };
  related?: string[];
};
export const answers: Section[] = [
  {
    heading: "What is AlgoLoom?",
    text: "AlgoLoom is an open-source interactive programming learning platform. It combines code execution traces, algorithm visualizations, data structure experiments, and developer tools so you can connect source code with the steps it performs.",
  },
  {
    heading: "Who is AlgoLoom for?",
    text: "Students can follow an algorithm one decision at a time. Educators can demonstrate changing state. Developers can experiment with small programs, compare theoretical growth, and inspect regular expressions or binary operations.",
  },
  {
    heading: "Which languages are supported?",
    text: "The Playground supports JavaScript, Python, C, C++, and Java. Execution requires sign-in and an available runtime backend. Trace detail varies by language and construct; the visualizations do not expose every internal detail of a production language engine.",
  },
  {
    heading: "How does code visualization work?",
    text: "Write or load a program, run it, and inspect the recorded execution steps, variables, and output. Algorithm Lab uses bounded educational traces for its built-in algorithms. The homepage factorial demo is a predefined trace; running your own program happens in the Playground.",
  },
  {
    heading: "How can I learn algorithms and data structures?",
    text: "Choose a topic, inspect its assumptions, change a small input, and step through the resulting state changes. Compare the trace with the pseudocode and complexity explanation. Algorithm Lab is public; personal workspaces and Structure Lab require sign-in.",
  },
  {
    heading: "How is AlgoLoom different from an online compiler?",
    text: "A compiler or runtime answers whether a program runs and what it prints. AlgoLoom adds recorded execution steps, variable inspection, and connected learning labs to help explain why. Start with a small example, predict its result, and compare the recorded state with your reasoning.",
  },
];

const guides: PublicPage[] = [
  {
    path: "/learn",
    title: "Programming Learning Guides & Examples | AlgoLoom",
    heading: "Programming guides and examples",
    description:
      "Explore AlgoLoom guides to code visualization, algorithms, data structures, developer tools, and runnable programming examples.",
    sections: answers,
    related: [
      "/algorithms",
      "/learn/playground",
      "/learn/compiler",
      "/learn/data-structures",
      "/learn/developer-tools",
      "/learn/examples",
      "/learn/javascript",
      "/learn/python",
      "/learn/javascript-event-loop",
      "/about",
    ],
  },
  {
    path: "/learn/playground",
    title: "AlgoLoom Coding Playground | Step-by-Step Code Execution",
    heading: "AlgoLoom coding playground and execution traces",
    description:
      "Learn how AlgoLoom visualizes JavaScript, Python, C, C++, and Java programs with execution traces, variables, output, and playback controls.",
    sections: [
      {
        heading: "From source code to changing state",
        text: "The Playground, also called Flow Studio, brings an editor, runtime inspector, console, and execution timeline together. Use it to understand loop iterations, function calls, and changing variables in small programs.",
      },
      {
        heading: "Try a recursive function",
        text: "Run factorial(4). The calls reduce the argument until the base case returns 1; the pending multiplications then produce 24. Follow the calls and returns instead of treating recursion as a single unexplained result.",
        code: FACTORIAL_CODE,
      },
      {
        heading: "A practical workflow",
        text: "Sign in before opening the execution workspace. Start with a small example and increase complexity gradually.",
        items: [
          "Select JavaScript, Python, C, C++, or Java.",
          "Load an example or enter your own source code.",
          "Run and visualize, then inspect the recorded steps and final output.",
          "Change one input and compare the resulting behavior.",
        ],
      },
      {
        heading: "Execution and privacy",
        text: "Executing a program sends its source to the configured backend. Do not enter credentials or confidential source code. Available tracing features depend on the runtime and supported syntax; traces are learning aids, not complete virtual-machine recordings.",
      },
    ],
    action: {
      label: "Open the Playground (sign-in required)",
      href: "/playground?language=javascript&example=factorial",
    },
    related: ["/learn/javascript", "/learn/python", "/learn/examples", "/learn/compiler", "/algorithms"],
  },
  {
    path: "/learn/compiler",
    title:
      "Online Compiler & Code Execution Guide | AlgoLoom",
    heading: "Compile and run code in AlgoLoom Playground",
    description:
      "Use AlgoLoom Playground to execute JavaScript, Python, C, C++, and Java. Learn how code execution differs from a recorded visualization.",
    sections: [
      {
        heading: "Five languages in one Playground",
        text: "AlgoLoom provides code execution through the Playground. JavaScript and Python use their runtimes; C, C++, and Java depend on the available backend toolchains. The separate Compiler module is a foundation page, so use the Playground for working execution controls.",
      },
      {
        heading: "Execution versus visualization",
        text: "Console output tells you what a program printed. An execution trace helps explain intermediate state. A successful run does not imply that every language feature has a detailed visualization. Read runtime errors and diagnostics when a program cannot execute.",
      },
      {
        heading: "Start with a predictable result",
        text: "In JavaScript, console.log(2 + 3) should print 5. Then replace the expression with a function call or loop. Compare the output with your prediction before looking at the trace.",
        code: "console.log(2 + 3); // expected output: 5",
      },
      {
        heading: "Before you run",
        text: "Sign-in and a reachable runtime backend are required. Keep examples small, respect execution limits, and avoid entering secrets. The guides and built-in Algorithm Lab can be read without executing source code.",
      },
    ],
    action: {
      label: "Run code in Playground",
      href: "/playground?language=javascript&mode=run",
    },
    related: ["/learn/playground", "/learn/examples"],
  },
  {
    path: "/learn/data-structures",
    title: "Data Structure Visualizer: Arrays, Trees, Graphs & More | AlgoLoom",
    heading: "AlgoLoom data structure visualizer",
    description:
      "Explore arrays, linked lists, stacks, queues, binary search trees, graphs, hash maps, and heaps with AlgoLoom Structure Lab guides.",
    sections: [
      {
        heading: "Operations make the model visible",
        text: "Structure Lab records small operations so you can inspect insertions, deletions, traversals, and their intermediate states. Open the authenticated lab to manipulate data; read the public guides below to understand each representation first.",
      },
      {
        heading: "Representation changes complexity",
        text: "A FIFO queue describes an ordering policy, not an implementation cost. AlgoLoom’s array-backed queue shifts elements on dequeue. A linked or ring-buffer queue can avoid that shift. Each guide states the model and assumptions used by the visualizer.",
      },
      {
        heading: "Try an experiment",
        text: "Push 8 and then 13 onto a stack. Pop once: 13 leaves first. Put those same values into a queue and dequeue once: 8 leaves first. The same values reveal two different access policies.",
      },
    ],
    action: {
      label: "Open Structure Lab (sign-in required)",
      href: "/data-structures",
    },
    related: structureTopics.map((t) => `/learn/data-structures/${t.id}`),
  },
  {
    path: "/learn/developer-tools",
    title: "Developer Tools: Big-O, Regex, Bitwise & Code Analysis | AlgoLoom",
    heading: "AlgoLoom developer tools and Dev Studio",
    description:
      "Discover AlgoLoom Dev Studio: compare Big-O growth, inspect JavaScript regular expressions, explore bitwise operations, and review code complexity evidence.",
    sections: [
      {
        heading: "Four focused workspaces",
        text: "Dev Studio brings Big-O Explorer, Regex Studio, Bitwise Lab, and Code Analyzer into one workspace. Each answers a different question: how a function grows, what a pattern matches, how bits combine, or what evidence supports a complexity estimate.",
      },
      {
        heading: "Understand the limits",
        text: "Growth curves are mathematical models, not timing benchmarks. Regex results use the browser’s JavaScript engine. Fixed-width bit arithmetic is an educational model. Code analysis is heuristic and should be checked against the program’s assumptions.",
      },
      {
        heading: "Keep experiments local",
        text: "These utilities calculate in the browser. Regex evaluation runs in a bounded worker; Code Analyzer inspects source without executing it. Transferring a program to Playground and running it is a separate action that uses the execution backend.",
      },
      {
        heading: "Choose the tool by the question",
        text: "If you are comparing how work grows as n increases, start with Big-O Explorer. If a JavaScript pattern gives an unexpected result, inspect offsets and capture groups in Regex Studio. For signed binary values or shifts, use Bitwise Lab. If you want an initial explanation of loops and allocations in pasted code, inspect Code Analyzer's source evidence and uncertainty before drawing a conclusion.",
        table: { caption: "Dev Studio questions and learning tools", columns: ["Question", "Tool"], rows: [["How do theoretical functions grow?", "Big-O Explorer"], ["What does this pattern match?", "Regex Studio"], ["Which bits change?", "Bitwise Lab"], ["What supports this estimate?", "Code Analyzer"]] },
      },
    ],
    action: { label: "Open Dev Studio (sign-in required)", href: "/tools" },
    related: [
      "/learn/tools/big-o",
      "/learn/tools/regex",
      "/learn/tools/bitwise",
      "/learn/tools/code-analyzer",
    ],
  },
  {
    path: "/learn/tools/big-o",
    title: "Big-O Complexity Visualizer & Growth Explorer | AlgoLoom",
    heading: "Big-O complexity visualizer and growth explorer",
    description:
      "Compare constant, logarithmic, linear, quadratic, and exponential growth with AlgoLoom Big-O Explorer. Learn scales, assumptions, and overflow limits.",
    sections: [
      {
        heading: "What does a complexity curve show?",
        text: "Big-O describes asymptotic growth under stated assumptions. Explorer plots selected theoretical functions against input size. These values are not milliseconds and do not predict a particular machine’s execution time.",
      },
      {
        heading: "Compare n and n squared",
        text: "At n = 10, the functions n and n² give 10 and 100. At n = 100, they give 100 and 10,000. Increasing input tenfold increases the linear function tenfold and the quadratic function a hundredfold.",
      },
      {
        heading: "Choose a useful scale",
        text: "A linear scale shows absolute differences. A logarithmic scale makes functions with very different magnitudes easier to compare. Logarithms cannot represent zero; inspect the scale labels and numerical readout rather than estimating values from curve height alone.",
      },
      {
        heading: "Use the simulator thoughtfully",
        text: "Select functions, change the maximum input, and play the growth simulation. Large exponential values can exceed ordinary floating-point range. Read the overflow or magnitude indication rather than treating it as a finite exact value.",
      },
    ],
    action: { label: "Open Big-O Explorer", href: "/tools?tool=big-o" },
    related: [
      "/learn/tools/code-analyzer",
      "/learn/algorithms/binary-search",
      "/learn/algorithms/bubble-sort",
    ],
  },
  {
    path: "/learn/tools/regex",
    title: "JavaScript Regex Tester & Match Inspector | AlgoLoom",
    heading: "JavaScript Regex Studio and match inspector",
    description:
      "Inspect JavaScript regular expression matches, capture groups, offsets, flags, and replacement previews in AlgoLoom Regex Studio.",
    sections: [
      {
        heading: "Patterns, flags, and matches",
        text: "Regex Studio uses the browser’s JavaScript RegExp engine. Enter a pattern and sample text, then inspect matching ranges and groups. Supported flags depend on the JavaScript engine; this is not a PCRE or Python regex implementation.",
      },
      {
        heading: "Capture a named value",
        text: "The pattern below captures a word followed by a number. With the global flag and text “item 42, task 7”, it matches “item 42” and “task 7”. The named group label contains item or task; the second capture contains the digits.",
        code: "(?<label>\\w+)\\s+(\\d+)",
      },
      {
        heading: "Inspect both matches and a replacement",
        text: "Set the pattern to (?<label>\\w+)\\s+(\\d+), enable the g flag, and use item 42, task 7 as sample text. The first match starts at UTF-16 offset 0; the second starts at offset 9. Try a replacement that reorders captured parts, and compare the preview with the original. An unmatched optional group can be empty; a zero-length match marks a position rather than visible text.",
        table: { caption: "Match ranges in the example", columns: ["Match", "Start", "End", "Named label"], rows: [["item 42", "0", "7", "item"], ["task 7", "9", "15", "task"]] },
      },
      {
        heading: "Offsets and Unicode",
        text: "JavaScript match offsets count UTF-16 code units, so a visible character may occupy more than one unit. Unicode flags change pattern interpretation. Zero-length matches identify positions rather than painted characters; inspect their offsets.",
      },
      {
        heading: "Bounded evaluation",
        text: "Regexes can take unexpectedly long on some inputs. Studio uses worker isolation and timeouts, allowing an unresponsive evaluation to be terminated. An evaluation that exceeds a limit is incomplete, not evidence that the pattern has no matches.",
      },
    ],
    action: { label: "Open Regex Studio", href: "/tools?tool=regex" },
    related: ["/learn/developer-tools", "/learn/playground"],
  },
  {
    path: "/learn/tools/bitwise",
    title: "Bitwise Visualizer: AND, OR, XOR, NOT & Shifts | AlgoLoom",
    heading: "Make binary operations tangible",
    description:
      "Explore fixed-width binary arithmetic, signed values, bitwise truth tables, and shifts in AlgoLoom Bitwise Lab.",
    sections: [
      {
        heading: "Combine one bit at a time",
        text: "AND produces 1 only when both inputs are 1. OR produces 1 when either input is 1. XOR produces 1 when the inputs differ. NOT flips each bit within the selected width.",
      },
      {
        heading: "Try 5 XOR 3",
        text: "In eight bits, 5 is 00000101 and 3 is 00000011. XOR gives 00000110, which is 6. Click individual bits and watch the binary, decimal, hexadecimal, and octal representations change together.",
        code: "00000101\n00000011\n-------- XOR\n00000110",
      },
      {
        heading: "Width and signedness matter",
        text: "The eight-bit pattern 11111111 is 255 when unsigned and −1 in two’s-complement signed interpretation. Left shifts can discard high bits. Right shifts may fill with zero or extend the sign, depending on the selected operation.",
      },
      {
        heading: "Educational arithmetic versus JavaScript",
        text: "The lab models selected fixed widths explicitly. JavaScript Number bitwise operators ordinarily coerce operands to 32-bit integers, and shift counts use their low five bits. Do not assume a lab operation at another width has identical JavaScript semantics.",
      },
    ],
    action: { label: "Open Bitwise Lab", href: "/tools?tool=bits" },
    related: ["/learn/developer-tools", "/learn/tools/regex"],
  },
  {
    path: "/learn/tools/code-analyzer",
    title: "Code Complexity Analyzer with Evidence & Assumptions | AlgoLoom",
    heading: "Inspect the evidence behind a complexity estimate",
    description:
      "Use AlgoLoom Code Analyzer to inspect supported loops, recursion, and allocations with source evidence, uncertainty, and conditional suggestions.",
    sections: [
      {
        heading: "An estimate you can question",
        text: "Code Analyzer inspects supported syntax without executing pasted code. Its time and auxiliary-space estimates are heuristic. Select evidence to locate the relevant source lines, then check whether the stated assumptions match your program.",
      },
      {
        heading: "A simple loop example",
        text: "A loop that visits n array elements once suggests linear work if each operation inside it has constant cost. If the body calls an unknown function, that function’s cost remains an assumption; a loop count alone cannot establish the whole program’s complexity.",
        code: "for (let i = 0; i < values.length; i++) {\n  console.log(values[i]);\n}",
      },
      {
        heading: "Space includes more than explicit arrays",
        text: "An allocation may depend on input size. Recursion can add call-stack space. A reported auxiliary-space estimate excludes input storage under its assumptions; unsupported library calls or syntax can prevent a reliable estimate.",
      },
      {
        heading: "Act on suggestions conditionally",
        text: "Review suggested changes with their trade-offs. A faster lookup structure may use more memory. Explore the estimated growth in Big-O Explorer or deliberately transfer the code to Playground for execution. Static analysis itself does not run the source.",
      },
    ],
    action: { label: "Open Code Analyzer", href: "/tools?tool=complexity" },
    related: ["/learn/tools/big-o", "/learn/playground"],
  },
  {
    path: "/learn/examples",
    title:
      "Programming Examples: Recursion, Search & Data Structures | AlgoLoom",
    heading: "Programming examples to predict, trace, and explain",
    description:
      "Read runnable AlgoLoom examples for recursion, search, sorting, stacks, and queues, with explanations and links to the visual learning labs.",
    sections: [
      {
        heading: "Recursion: factorial of four",
        text: "The base case prevents further calls when n reaches 1. Pending multiplications return 2, then 6, then 24. This function assumes a nonnegative integer input; it is not a validated arbitrary-precision factorial calculator.",
        code: FACTORIAL_CODE,
      },
      {
        heading: "Binary search: keep the right half",
        text: "For [8, 17, 31, 42] and target 31, the first midpoint is index 1, containing 17. Discard the left half. The next midpoint is index 2, containing 31. Sorting and random access are prerequisites.",
        code: getLabExample("binary-search")?.source,
      },
      {
        heading: "Sort four values and compare the first pass",
        text: "For [42, 17, 8, 31], the first bubble-sort pass swaps 42 past 17, 8, and 31. It ends at [17, 8, 31, 42], with only the last position guaranteed final. Continue the visual trace in Algorithm Lab; the guide explains why a single pass is not a sorted result.",
        code: getLabExample("bubble-sort")?.source,
      },
      {
        heading: "Compare access policies",
        text: "Use the stack and queue guides to compare last-in-first-out with first-in-first-out. Inspect the implementation as well as the policy: an array-backed queue can incur shifting costs.",
        items: [
          "Predict the output before running.",
          "Explain each change in state.",
          "Try a boundary case: empty input, one value, or a missing target.",
          "Read the model limitations before generalizing from the visualization.",
        ],
      },
    ],
    action: {
      label: "Try the factorial example",
      href: "/playground?language=javascript&example=factorial",
    },
    related: [
      "/learn/algorithms/binary-search",
      "/learn/data-structures/stack",
      "/learn/data-structures/queue",
    ],
  },
];

// Reuse the reviewed teaching catalog and examples; do not invent parallel claims.
const topics: PublicPage[] = [
  ...algorithmTopics.map((topic) => ({
    topic,
    kind: "algorithms",
    href: `/algorithms?algorithm=${topic.id}`,
  })),
  ...structureTopics.map((topic) => ({
    topic,
    kind: "data-structures",
    href: `/data-structures?structure=${topic.id}`,
  })),
].map(({ topic, kind, href }) => ({
  path: `/learn/${kind}/${topic.id}`,
  title: `${topic.title} Visualizer & Complexity | AlgoLoom`,
  heading: `${topic.title}, step by step`,
  description: `${topic.description} Explore the AlgoLoom model, complexity assumptions, pseudocode, and interactive visualization.`,
  sections: [
    {
      heading: `How ${topic.title} works`,
      text: topic.description,
      items: topic.pseudocode,
    },
    {
      heading: "Complexity and model",
      text: `Time: ${topic.time}. Space: ${topic.space}. ${topic.assumption}`,
    },
    { heading: "When to use it", text: topic.use },
    { heading: "What to watch for", text: topic.caution },
    ...(workedExamples[topic.id] ?? []),
    ...(getLabExample(topic.id)
      ? [
          {
            heading: "Try the JavaScript example",
            text: "Read the source, predict its output, then open the Playground to run it. The code is a small teaching example, not a production implementation.",
            code: getLabExample(topic.id)!.source,
            links: [{ label: `Open ${topic.title} example in Playground (sign-in required)`, href: labExampleLink(topic.id) }],
          },
        ]
      : []),
    {
      heading: "Explore the visualization",
      text: "Start with the default input, step through the operation story, and compare each state with the pseudocode. Then change one input and repeat. Trace recording and rendering add overhead; animation duration is not an algorithm benchmark.",
    },
  ],
  action: {
    label:
      kind === "algorithms"
        ? "Explore in Algorithm Lab"
        : "Open Structure Lab (sign-in required)",
    href,
  },
  related: [...new Set([
    ...(kind === "algorithms"
      ? ["/algorithms", "/learn/tools/big-o", "/learn/examples"]
      : ["/learn/data-structures", "/learn/examples"]),
    ...(topicConnections[topic.id] ?? []),
  ])],
}));

export const publicPages: PublicPage[] = [
  {
    path: "/",
    title:
      "AlgoLoom – Interactive Code & Algorithm Visualizer",
    heading: "AlgoLoom",
    description:
      "Visualize code execution, explore algorithms and master data structures with AlgoLoom's interactive coding playground, compilers and developer tools.",
    sections: answers,
  },
  {
    path: "/algorithms",
    title: "AlgoLoom Algorithm Visualizer | Sorting, Search & Graphs",
    heading: "Algorithm Lab",
    description:
      "Step through sorting, searching, graphs, dynamic programming, greedy algorithms, and backtracking with AlgoLoom’s interactive Algorithm Lab.",
    sections: [],
    related: algorithmTopics.map((t) => `/learn/algorithms/${t.id}`),
  },
  ...guides,
  ...topics,
  ...additionalGuides,
];
export const publicPageByPath = new Map(publicPages.map((p) => [p.path, p]));

// One hierarchy shared by visible navigation and structured data.
export function pageBreadcrumbs(page: PublicPage) {
  const paths = ["/"];
  if (page.path.startsWith("/learn/")) paths.push("/learn");
  if (page.path.startsWith("/learn/algorithms/")) paths.push("/algorithms");
  if (page.path.startsWith("/learn/data-structures/")) paths.push("/learn/data-structures");
  if (page.path.startsWith("/learn/tools/")) paths.push("/learn/developer-tools");
  if (page.path !== "/") paths.push(page.path);
  return paths.map((path) => ({ path, name: path === "/" ? BRAND.name : publicPageByPath.get(path)!.heading }));
}
export const privatePaths = [
  "/home",
  "/playground",
  "/compiler",
  "/sql-lab",
  "/tools",
  "/data-structures",
  "/resources",
  "/auth/confirm",
  "/admin",
  "/admin/analytics",
  "/admin/users",
  "/admin/executions",
  "/admin/errors",
  "/admin/feedback",
];
export function resolveMetadata(pathname: string, search = "") {
  const path = pathname.replace(/\/+$/, "") || "/";
  const page = publicPageByPath.get(path);
  const privateEntry = new URLSearchParams(search).get("auth") === "1";
  const indexable = Boolean(page) && !privateEntry;
  return {
    title: privateEntry
      ? "Sign in | AlgoLoom"
      : (page?.title ??
        (privatePaths.includes(path)
          ? "Private workspace | AlgoLoom"
          : "Page not found | AlgoLoom")),
    description: indexable
      ? page!.description
      : "AlgoLoom account and workspace access. Personal programs and account data are not public learning content.",
    canonical: indexable ? `${SITE_URL}${path}` : null,
    robots: indexable
      ? "index,follow,max-image-preview:large"
      : "noindex,nofollow,noarchive",
    page: indexable ? page : undefined,
  };
}
export function pageSchema(page: PublicPage) {
  const url = SITE_URL + page.path;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: BRAND.name,
      // Google's documented domain fallback, not a keyword-stuffed alias.
      alternateName: "algoloom-code.vercel.app",
      url: `${SITE_URL}/`,
      description: publicPages[0].description,
      publisher: { "@id": `${SITE_URL}/#creator` },
      about: { "@id": `${SITE_URL}/#application` },
      sameAs: SOURCE_URL,
      inLanguage: "en",
    },
    {
      "@type": "Person",
      "@id": `${SITE_URL}/#creator`,
      name: "Pratik Chandra Das",
      url: "https://github.com/pratikdas018",
      sameAs: ["https://github.com/pratikdas018", "https://pratik-web.vercel.app/"],
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#application`,
      name: BRAND.name,
      url: `${SITE_URL}/`,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web browser",
      description: publicPages[0].description,
      creator: { "@id": `${SITE_URL}/#creator` },
      sameAs: SOURCE_URL,
      image: `${SITE_URL}/og-image.png`,
      featureList: ["Recorded code execution", "Algorithm visualizations", "Data structure learning models", "Big-O Explorer", "JavaScript Regex Studio", "Bitwise Lab", "Heuristic Code Analyzer"],
    },
    {
      "@type": "WebPage",
      "@id": `${url}#page`,
      url,
      name: page.title,
      description: page.description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#application` },
      inLanguage: "en",
    },
  ];
  if (page.path !== "/")
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: pageBreadcrumbs(page).map((crumb, index) => ({
        "@type": "ListItem", position: index + 1, name: crumb.name, item: SITE_URL + crumb.path,
      })),
    });
  return { "@context": "https://schema.org", "@graph": graph };
}
