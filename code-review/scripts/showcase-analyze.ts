// Runs the platform's own analysis flow on the showcase versions (dev helper).
import { analyzeCode } from '../src/ai/flows/analyze-code-flow';
import { calculateLOC } from '../src/lib/loc';
import { SHOWCASE_VERSIONS } from '../src/lib/showcase-data';

(async () => {
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(SHOWCASE_VERSIONS)) {
    const loc = calculateLOC(v.code);
    out[key] = { loc, ...(await analyzeCode({ code: v.code, editorLanguage: 'python', detectedLanguage: 'python', loc })) };
  }
  console.log(JSON.stringify(out, null, 2));
})();
