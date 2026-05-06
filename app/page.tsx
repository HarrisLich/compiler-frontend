"use client";

import { useMemo, useState } from "react";

const DEFAULT_SOURCE = `{
int a
int b
a = 0
b = 0
while (a != 3) {
  print(a)
  while (b != 3) {
    print(b)
    b = 1 + b
    if (b == 2) {
      print("there is no spoon")
    }
  }
  b = 0
  a = 1 + a
}
}
$`;

export default function Home() {
  const [program, setProgram] = useState(DEFAULT_SOURCE);
  const [compilerOutput, setCompilerOutput] = useState("");
  const [codegenHex, setCodegenHex] = useState("");
  const [status, setStatus] = useState<"idle" | "compiling" | "ok" | "issues" | "error">("idle");
  const [error, setError] = useState("");

  const statusText = useMemo(() => {
    switch (status) {
      case "idle":
        return "";
      case "compiling":
        return "Compiling...";
      case "ok":
        return "OK";
      case "issues":
        return "Done (with issues)";
      case "error":
        return "Error";
      default:
        return "";
    }
  }, [status]);

  async function onCompile() {
    setError("");
    setStatus("compiling");
    setCompilerOutput("");
    setCodegenHex("");

    try {
      const resp = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: program }),
      });
      const data = (await resp.json()) as
        | { ok: true; compilerOutput: string; codegenHex: string }
        | { ok: false; compilerOutput: string; codegenHex: string }
        | { error: string };

      if (!resp.ok) {
        const message = "error" in data ? data.error : "Compile failed";
        throw new Error(message);
      }

      if ("ok" in data) {
        setCompilerOutput(data.compilerOutput ?? "");
        setCodegenHex(data.codegenHex ?? "");
        setStatus(data.ok ? "ok" : "issues");
        return;
      }

      throw new Error("Unexpected response from /api/compile");
    } catch (e) {
      setError(String(e));
      setStatus("error");
    }
  }

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-900 dark:bg-black dark:text-zinc-100">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onCompile}
            disabled={status === "compiling"}
            className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-black"
          >
            Compile
          </button>
          <div className="text-sm text-zinc-600 dark:text-zinc-400">{statusText}</div>
          <div className="text-xs text-zinc-500 dark:text-zinc-500">
            Calls <code className="rounded bg-zinc-200 px-1 py-0.5 dark:bg-zinc-800">/api/compile</code>
          </div>
        </div>

        {error ? (
          <pre className="mt-3 whitespace-pre-wrap rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
            {error}
          </pre>
        ) : null}

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-2">
            <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Program input</div>
            <textarea
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="min-h-[360px] w-full resize-y rounded-md border border-zinc-200 bg-white p-3 font-mono text-xs leading-5 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:focus:border-zinc-600"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Compiler output</div>
            <textarea
              value={compilerOutput}
              readOnly
              className="min-h-[360px] w-full resize-y rounded-md border border-zinc-200 bg-white p-3 font-mono text-xs leading-5 outline-none dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Codegen output (hex)</div>
            <textarea
              value={codegenHex}
              readOnly
              className="min-h-[360px] w-full resize-y rounded-md border border-zinc-200 bg-white p-3 font-mono text-xs leading-5 outline-none dark:border-zinc-800 dark:bg-zinc-950"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
