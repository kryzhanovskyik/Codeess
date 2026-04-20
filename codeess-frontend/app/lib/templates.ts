import type { BlockData } from "@/app/components/UI/BlockNode";
import { blocksToAST } from "./astGenerator";
import type { ASTProgram } from "./types";

export interface Template {
  id: string;
  title: string;
  description: string;
  category: "beginner" | "intermediate" | "data" | "automation";
  difficulty: "beginner" | "intermediate";
  blocks: BlockData[];
}

function b(
  id: string,
  type: BlockData["type"],
  fields: Record<string, string>,
  children?: BlockData[]
): BlockData {
  return { id, type, indent: 0, fields, children };
}

export const TEMPLATES: Template[] = [
  {
    id: "hello-world",
    title: "Hello World",
    description: "Your first program — print a greeting to the console.",
    category: "beginner",
    difficulty: "beginner",
    blocks: [
      b("t1", "print", { value: "Hello, World!" }),
    ],
  },
  {
    id: "fizzbuzz",
    title: "FizzBuzz",
    description: "Classic interview problem: iterate 1–30, print Fizz/Buzz/FizzBuzz.",
    category: "beginner",
    difficulty: "beginner",
    blocks: [
      b("fb1", "for_range", { variable: "i", start: "1", end: "31" }, [
        b("fb2", "if",   { condition: "i % 15 == 0" }, [b("fb3", "print", { value: "FizzBuzz" })]),
        b("fb4", "elif", { condition: "i % 3 == 0"  }, [b("fb5", "print", { value: "Fizz"     })]),
        b("fb6", "elif", { condition: "i % 5 == 0"  }, [b("fb7", "print", { value: "Buzz"     })]),
        b("fb8", "else", {},                            [b("fb9", "print_var", { value: "i"  })]),
      ]),
    ],
  },
  {
    id: "number-guessing",
    title: "Number Guessing Game",
    description: "User guesses a secret number. Uses loops, input, and conditional logic.",
    category: "beginner",
    difficulty: "beginner",
    blocks: [
      b("ng1", "variable_assign",  { name: "secret",  value: "42"   }),
      b("ng2", "variable_assign",  { name: "guessed", value: "False" }),
      b("ng3", "while_loop", { condition: "guessed == False" }, [
        b("ng4", "variable_input", { name: "guess",    prompt: "Guess the number: " }),
        b("ng5", "variable_assign", { name: "guess",  value: "int(guess)"           }),
        b("ng6", "if",   { condition: "guess == secret" }, [
          b("ng7", "print",         { value: "Correct!" }),
          b("ng8", "variable_assign", { name: "guessed", value: "True" }),
        ]),
        b("ng9", "elif", { condition: "guess < secret" }, [
          b("ng10", "print", { value: "Too low!" }),
        ]),
        b("ng11", "else", {}, [
          b("ng12", "print", { value: "Too high!" }),
        ]),
      ]),
    ],
  },
  {
    id: "simple-calculator",
    title: "Simple Calculator",
    description: "Function-based calculator: add, subtract, multiply, divide.",
    category: "beginner",
    difficulty: "intermediate",
    blocks: [
      b("c1", "def_function", { name: "add",      params: "a, b" }, [b("c2",  "return", { value: "a + b"  })]),
      b("c3", "def_function", { name: "subtract", params: "a, b" }, [b("c4",  "return", { value: "a - b"  })]),
      b("c5", "def_function", { name: "multiply", params: "a, b" }, [b("c6",  "return", { value: "a * b"  })]),
      b("c7", "def_function", { name: "divide",   params: "a, b" }, [b("c8",  "return", { value: "a / b"  })]),
      b("c9",  "variable_assign", { name: "a", value: "10" }),
      b("c10", "variable_assign", { name: "b", value: "3"  }),
      b("c11", "variable_assign", { name: "result", value: "add(a, b)"      }),
      b("c12", "print_var",       { value: "result" }),
    ],
  },
  {
    id: "json-formatter",
    title: "JSON Formatter",
    description: "Parse a JSON string, read a field, re-serialise it — essentials of data handling.",
    category: "data",
    difficulty: "intermediate",
    blocks: [
      b("jf1", "variable_assign", { name: "raw", value: '\'{"name": "Alice", "score": 95}\'' }),
      b("jf2", "json_parse",      { source: "raw", result: "obj" }),
      b("jf3", "variable_assign", { name: "name", value: "obj[\"name\"]" }),
      b("jf4", "print_f",         { value: "Name: {name}" }),
      b("jf5", "json_stringify",  { value: "obj", result: "json_out" }),
      b("jf6", "print_var",       { value: "json_out" }),
    ],
  },
  {
    id: "rest-api-caller",
    title: "REST API Caller",
    description: "Fetch data from a public REST API and print a field from the response.",
    category: "automation",
    difficulty: "intermediate",
    blocks: [
      b("ra1", "http_get",        { url: "https://jsonplaceholder.typicode.com/todos/1", result: "todo" }),
      b("ra2", "variable_assign", { name: "title", value: 'todo["title"]' }),
      b("ra3", "print_f",         { value: "Todo: {title}" }),
    ],
  },
];

export function templateToAST(template: Template): ASTProgram {
  return blocksToAST(template.blocks);
}
