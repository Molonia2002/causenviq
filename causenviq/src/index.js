import { analyze as analyzeRecords,parseEvidence } from './core.js';
export function analyzeEvidence(payload){
 const report=analyzeRecords(parseEvidence(payload?.evidence));
 return JSON.stringify({hypotheses:report.hypotheses,limitations:report.limitations});
}
// Handler alias preserved for old integrations.
export {analyzeEvidence as analyze};
