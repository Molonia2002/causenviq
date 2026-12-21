import {analyze,buildReport} from '../causenviq/src/core.js'
import {scenarios} from '../causenviq/ui/scenarios.js'
const r=scenarios[0].records;
let a=analyze(r);
console.log(JSON.stringify([r,a.hypotheses,analyze(r.filter(x=>x.id!='INC-8821')).hypotheses,buildReport(a,r[0],[],'demo')]))
