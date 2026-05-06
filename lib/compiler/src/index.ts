import { scanTokens } from "@infra/compiler/lexer/scanTokens.lexer";
import { parse } from "@infra/compiler/parser/parse.parser";
import { analyzeProgram } from "@infra/compiler/semantic/scopeAnalyzer.semantic";
import { typecheckProgram } from "@infra/compiler/semantic/typeChecker.semantic";
import { generate6502 } from "@infra/compiler/codegen/index.codegen";

export function compileSource(source: string): {
  ok: boolean;
  compilerOutput: string;
  codegenHex: string;
} {
  const tokens = scanTokens(source);
  const result = parse(tokens);
  const semantic = analyzeProgram(result.ast);
  const types = typecheckProgram(result.ast, semantic.rootScope, semantic.blockToScope);

  const compilerOutput = [
    "== TOKENS ==",
    ...tokens.map((t) => `${t.line}:${t.column} ${t.type} ${t.lexeme}`),
    "",
    "== CST ==",
    result.cstString,
    "",
    "== AST ==",
    JSON.stringify(result.ast, null, 2),
    "",
    "== SEMANTIC ==",
    ...(semantic.errors.length
      ? semantic.errors.map((e) => `${e.severity.toUpperCase()} ${e.line}:${e.column} ${e.message}`)
      : ["(none)"]),
    "",
    "== TYPECHECK ==",
    ...(types.errors.length
      ? types.errors.map((e) => `${e.severity.toUpperCase()} ${e.line}:${e.column} ${e.message}`)
      : ["(none)"]),
  ].join("\n");

  const hasSemanticErrors = semantic.errors.some((e) => e.severity === "error");
  const hasTypeErrors = types.errors.some((e) => e.severity === "error");
  if (hasSemanticErrors || hasTypeErrors) {
    return { ok: false, compilerOutput, codegenHex: "" };
  }

  const image = generate6502(result.ast, semantic, types);
  return { ok: true, compilerOutput, codegenHex: image.hex };
}
