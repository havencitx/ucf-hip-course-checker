const assert = require('node:assert/strict');
const {convertWorkbook}=require('./hip-section-report.js');
function workbook(rows) {return {sheets:[{name:'sheet1', rows:rows.map((values,i)=>({number:i+1,values}))}]};}
const headers=['Acad Group','Acad Org','Subject','Catalog','Section','Class Nbr','Crse Attr','CrsAtr Val','Term','Last','First Name'];
const data=workbook([
  ['UCF_SR_HIGH_IMPACT_SECTIONS', '5'], headers,
  ['COS','CS','COP','3502C','0001','10917','SPGP','RSCHINTNSV','1890','Smith','Jane'],
  ['COS','CS','COP','3502C','0001','10917','SPGP','INTGRTEXP','1890','Smith','Jane'],
  ['COS','CS','COP','3502C','0001','10917','SPGP','RSCHINTNSV','1890','Smith','Jane'],
  ['COS','CS','COP','3502C','0001','10917','SPGP','RSCHINTNSV','1890','Jones','Alice'],
  ['COS','CS','ENC','1101','0002','10918','SPGP','SERVICELRN','1890','Doe','John'],
]);
const r=convertWorkbook(data);
assert.equal(r.rows.length,2);
assert.equal(r.source_rows,5);
assert.equal(r.duplicates,2);
assert.deepEqual(r.rows[0].hip_designations,['IE','RI']);
assert.equal(r.rows[0].instructor,'Jane Smith | Alice Jones');
assert.equal(r.rows[1].course_code,'ENC 1101');
assert.throws(()=>convertWorkbook(workbook([headers, ['','','','','','','','','','','']])), /No recognized HIP/);
console.log('PASS: UCF section report rows grouped, duplicates removed, tag names normalized');
