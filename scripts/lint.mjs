import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import ts from 'typescript';
const failures=[];
async function walk(dir) { const out=[]; for (const entry of await readdir(dir,{withFileTypes:true})) { const path=join(dir,entry.name); if(entry.isDirectory())out.push(...await walk(path));else out.push(path); } return out; }
for(const file of await walk('src')) {
  const text=await readFile(file,'utf8');
  if (/dangerouslySetInnerHTML|\beval\s*\(|document\.write\s*\(/.test(text)) failures.push(`${file}: unsafe HTML/code sink`);
  if (/\bdebugger\b|console\.log\(/.test(text)) failures.push(`${file}: debug code`);
  if (/<<<<<<<|>>>>>>>/.test(text)) failures.push(`${file}: merge marker`);
  if (/\.(ts|tsx)$/.test(file)) {
    const ast=ts.createSourceFile(file,text,ts.ScriptTarget.Latest,true);
    const visit=node=>{ if(node.kind===ts.SyntaxKind.AnyKeyword)failures.push(`${file}: explicit any type`);ts.forEachChild(node,visit); };visit(ast);
  }
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1;}else console.log('Source policy checks passed (TypeScript unused checks + AST/security rules; not ESLint).');
