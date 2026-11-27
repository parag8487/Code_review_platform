// Dev check: runs language detection and code analysis once, printing which calls succeed.
import { analyzeCode } from '../src/ai/flows/analyze-code-flow';
import { detectLanguage } from '../src/ai/flows/detect-language-flow';
import { SHOWCASE_VERSIONS } from '../src/lib/showcase-data';

(async () => {
  const code = SHOWCASE_VERSIONS.hashMap.code;
  let t = Date.now();
  console.log('detect:', JSON.stringify(await detectLanguage({ code })), `${Date.now() - t}ms`);
  t = Date.now();
  const r = await analyzeCode({ code, editorLanguage: 'python', detectedLanguage: 'python', loc: 10 });
  console.log('analyze:', r.timeComplexity, r.spaceComplexity, `${Date.now() - t}ms`);
  process.exit(0);
})();
