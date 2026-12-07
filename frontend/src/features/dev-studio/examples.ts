export const regexPresets: Record<
  string,
  { pattern: string; flags: string; sample: string }
> = {
  Email: {
    pattern: "[\\w.+-]+@[\\w-]+\\.[\\w.-]+",
    flags: "gi",
    sample: "Email us at hello@algoloom.dev or team@example.com",
  },
  URL: {
    pattern: "https?://[^\\s]+",
    flags: "gi",
    sample: "Visit https://algoloom.dev/docs and https://example.com",
  },
  Phone: {
    pattern: "\\+?[0-9][0-9\\s().-]{7,}",
    flags: "g",
    sample: "Call +1 (555) 123-4567 or 555 555 0100",
  },
  "Hex Color": {
    pattern: "#[0-9a-fA-F]{3,8}\\b",
    flags: "g",
    sample: "Brand colors: #27D3C2, #9278F5, #fff",
  },
  "IP Address": {
    pattern: "\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b",
    flags: "g",
    sample: "Servers: 127.0.0.1 and 192.168.1.10",
  },
  Date: {
    pattern: "\\b\\d{4}-\\d{2}-\\d{2}\\b",
    flags: "g",
    sample: "Releases: 2026-11-15 and 2027-01-01",
  },
};

export const complexitySamples: Record<string, string> = {
  "Two Sum":
    "function twoSum(values, target) {\n  for (let i = 0; i < values.length; i++) {\n    for (let j = i + 1; j < values.length; j++) {\n      if (values[i] + values[j] === target) return [i, j];\n    }\n  }\n  return [];\n}",
  "Bubble Sort":
    "function bubbleSort(values) {\n  for (let i = 0; i < values.length; i++) {\n    for (let j = 0; j < values.length - i - 1; j++) {\n      if (values[j] > values[j + 1]) [values[j], values[j + 1]] = [values[j + 1], values[j]];\n    }\n  }\n  return values;\n}",
  "Binary Search":
    "function binarySearch(values, target) {\n  let left = 0, right = values.length - 1;\n  while (left <= right) {\n    const mid = Math.floor((left + right) / 2);\n    if (values[mid] === target) return mid;\n    if (values[mid] < target) left = mid + 1; else right = mid - 1;\n  }\n  return -1;\n}",
  "Fibonacci (Recursive)":
    "function fibonacci(n) {\n  if (n < 2) return n;\n  return fibonacci(n - 1) + fibonacci(n - 2);\n}",
  "Merge Sort":
    "function mergeSort(values) {\n  if (values.length < 2) return values;\n  const mid = Math.floor(values.length / 2);\n  return merge(mergeSort(values.slice(0, mid)), mergeSort(values.slice(mid)));\n}",
};
