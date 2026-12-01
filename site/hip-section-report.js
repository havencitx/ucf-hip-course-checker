/* Read UCF's tagged-section export and prepare one record per class number. */
(function (root) {
  'use strict';
  const str = v => String(v ?? '').trim();
  const head = v => str(v).toLowerCase().replace(/[^a-z0-9]/g,'');
  const hip = Object.freeze({INTGRTEXP:'IE', SERVICELRN:'SL', RSCHINTNSV:'RI', GLBLRNG:'GL'});
  const required = {
    subject:['subject'], catalog:['catalog'], section:['section'],
    class_number:['classnbr','classnumber'], attribute:['crseattr','courseattribute'],
    designation:['crsatrval','courseattributevalue'], term:['term'],
    last:['last','lastname'], first:['firstname','first']
  };
  function headerIndex(row) {
    const headers = row.values.map(head);
    const map = {};
    for (const [key, aliases] of Object.entries(required)) {
      const at = headers.findIndex(h=>aliases.includes(h));
      if(at < 0) return null;
      map[key] = at;
    }
    return map;
  }
  function convertWorkbook(workbook) {
    const options=[];
    for(const sheet of workbook.sheets || []) {
      for(const [i,row] of sheet.rows.slice(0,12).entries()) {
        const mapping=headerIndex(row);
        if(mapping) options.push({sheet,at:i,mapping});
      }
    }
    if(options.length !== 1) {
      throw Error(options.length ? 'More than one tagged-section table was found; select a workbook with just the UCF section report.' :
        'Could not find UCF section report columns. Expected Subject, Catalog, Section, Class Nbr, Crse Attr, CrsAtr Val, Term, Last, First Name.');
    }
    const {sheet,at,mapping}=options[0];
    const sections=new Map();
    let duplicates=0, skipped=0, examined=0;
    for(const row of sheet.rows.slice(at+1)) {
      const get = k => str(row.values[mapping[k]]);
      const kind=get('attribute').toUpperCase();
      const label=get('designation').toUpperCase();
      if(kind !== 'SPGP' || !hip[label]) {skipped++;continue;}
      examined++;
      const code=`${get('subject').toUpperCase()} ${get('catalog').toUpperCase()}`;
      const num=get('class_number');
      const term=get('term');
      if(!/^[A-Z]{2,4} \d{4}[A-Z]?$/.test(code) || !/^\d{4,6}$/.test(num) || !/^\d{4}$/.test(term)) {
        throw Error(`Invalid section identity on Excel row ${row.number}; review the report.`);
      }
      const instructor=[get('first'),get('last')].filter(Boolean).join(' ');
      const section=get('section');
      const key=term+'|'+num;
      let out=sections.get(key);
      if(!out) {
        out={term,course_code:code,course_title:'',section,class_number:num,instructor,
          status:'',hip_designations:[],attribute_evidence:[],hip_observation:'observed',
          source_type:'ucf_hip_section_export',source_sheet:sheet.name,source_rows:[],source_url:'',fetched_utc:''};
        sections.set(key,out);
      } else if(out.course_code!==code || out.section!==section) {
        throw Error(`Conflicting course or section for class ${num} in term ${term}.`);
      }
      // A class can have multiple instructors in the official report.
      if(instructor && !out.instructor.split(' | ').includes(instructor)) {
        out.instructor = [out.instructor, instructor].filter(Boolean).join(' | ');
      }
      const designation=hip[label];
      if(out.hip_designations.includes(designation)) {duplicates++;continue;}
      out.hip_designations.push(designation);
      out.attribute_evidence.push(`UCF tagged-section report row ${row.number}: ${kind} ${label}`);
      out.source_rows.push(row.number);
    }
    if(!examined || !sections.size) throw Error('No recognized HIP tags found in the report. Check the workbook and header columns.');
    const rows=[...sections.values()];
    for(const row of rows) row.hip_designations.sort();
    return {rows,source_rows:examined,duplicates,skipped,sheet_name:sheet.name,
      limitation:'This report contains tagged sections only; absence of a class cannot prove its HIP tags are missing.'};
  }
  const api={convertWorkbook};
  if(typeof module==='object'&&module.exports)module.exports=api;
  root.HIPSectionReport=api;
})(typeof window==='undefined'?globalThis:window);
