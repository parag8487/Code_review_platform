import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

/** Main model for code analysis. */
export const PRIMARY_MODEL = 'googleai/gemini-2.5-flash';
/** Rolling alias for the current Flash-Lite model (own quota, never retired): simple tasks and rate-limit fallback. */
export const FALLBACK_MODEL = 'googleai/gemini-flash-lite-latest';

export const ai = genkit({
  plugins: [googleAI()],
  model: PRIMARY_MODEL,
});
