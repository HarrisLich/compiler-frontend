import { NextResponse } from "next/server";

import { scanTokens } from "@infra/compiler/lexer/scanTokens.lexer";
import { parse } from "@infra/compiler/parser/parse.parser";
import { analyzeProgram } from "@infra/compiler/semantic/scopeAnalyzer.semantic";
import { typecheckProgram } from "@infra/compiler/semantic/typeChecker.semantic";
import { generate6502 } from "@infra/compiler/codegen/index.codegen";

export const runtime = "nodejs";

function formatCompilerOutput(input: {
  tokens: ReturnType<typeof scanTokens>;
  cstString: string;
  ast: unknown;
  semanticErrors: { severity: string; message: string; line: number; column: number }[];
  typeErrors: { severity: string; message: string; line: number; column: number }[];
}): string {
  const lines: string[] = [];

  lines.push("== TOKENS ==");
  for (const t of input.tokens) lines.push(`${t.line}:${t.column} ${t.type} ${t.lexeme}`);

  lines.push("");
  lines.push("== CST ==");
  lines.push(input.cstString);

  lines.push("");
  lines.push("== AST ==");
  lines.push(JSON.stringify(input.ast, null, 2));

  lines.push("");
  lines.push("== SEMANTIC ==");
  if (input.semanticErrors.length === 0) lines.push("(none)");
  else {
    for (const e of input.semanticErrors) {
      lines.push(`${e.severity.toUpperCase()} ${e.line}:${e.column} ${e.message}`);
    }
  }

  lines.push("");
  lines.push("== TYPECHECK ==");
  if (input.typeErrors.length === 0) lines.push("(none)");
  else {
    for (const e of input.typeErrors) {
      lines.push(`${e.severity.toUpperCase()} ${e.line}:${e.column} ${e.message}`);
    }
  }

  return lines.join("\n");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { source?: unknown };
    if (typeof body.source !== "string") {
      return NextResponse.json({ error: "Invalid request body: expected { source: string }" }, { status: 400 });
    }

    const tokens = scanTokens(body.source);
    const result = parse(tokens);
    const semantic = analyzeProgram(result.ast);
    const types = typecheckProgram(result.ast, semantic.rootScope, semantic.blockToScope);

    const compilerOutput = formatCompilerOutput({
      tokens,
      cstString: result.cstString,
      ast: result.ast,
      semanticErrors: semantic.errors,
      typeErrors: types.errors,
    });

    const hasSemanticErrors = semantic.errors.some((e) => e.severity === "error");
    const hasTypeErrors = types.errors.some((e) => e.severity === "error");

    if (hasSemanticErrors || hasTypeErrors) {
      return NextResponse.json({ ok: false, compilerOutput, codegenHex: "" });
    }

    const image = generate6502(result.ast, semantic, types);
    return NextResponse.json({ ok: true, compilerOutput, codegenHex: image.hex });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
}

