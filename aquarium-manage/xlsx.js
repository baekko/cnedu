// Local export. All user-controlled labels are literal inline strings, never formulas.
const xml=v=>String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rels='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
const content='application/vnd.openxmlformats-officedocument.spreadsheetml.';
const rel=(i,type,path)=>`<Relationship Id="rId${i}" Type="${rels}/${type}" Target="${path}"/>`;
const override=(path,type)=>`<Override PartName="/xl/${path}" ContentType="${content}${type}+xml"/>`;
function sheet(rows){
 const cols=rows[0].map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${i===0?28:20}" customWidth="1"/>`).join('');
 const data=rows.map((row,i)=>`<row r="${i+1}" ht="${i?21:27}" customHeight="1">${row.map((value,j)=>{
  const ref=String.fromCharCode(65+j)+(i+1);
  return typeof value==='number'?`<c r="${ref}"><v>${value}</v></c>`:`<c r="${ref}" t="inlineStr" s="${i?0:1}"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
 }).join('')}</row>`).join('');
 return `<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${data}</sheetData><autoFilter ref="A1:${String.fromCharCode(64+rows[0].length)}${rows.length}"/></worksheet>`;
}
export function saveBook(filename,sheets){
 const {zipSync,strToU8}=window.fflate,files={};
 const put=(name,s)=>files[name]=strToU8(doc+s);
 let types=override('workbook.xml','sheet.main')+override('styles.xml','styles'),book='',refs=rel('Styles','styles','styles.xml');
 Object.entries(sheets).forEach(([name,rows],j)=>{
  const i=j+1,path='worksheets/sheet'+i+'.xml';
  put('xl/'+path,sheet(rows));types+=override(path,'worksheet');
  book+=`<sheet name="${xml(name)}" sheetId="${i}" r:id="rId${i}"/>`;refs+=rel(i,'worksheet',path);
 });
 put('[Content_Types].xml',`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${types}</Types>`);
 put('_rels/.rels',`<Relationships xmlns="${pkg}">${rel(1,'officeDocument','xl/workbook.xml')}</Relationships>`);
 put('xl/workbook.xml',`<workbook xmlns="${main}" xmlns:r="${rels}"><sheets>${book}</sheets></workbook>`);
 put('xl/_rels/workbook.xml.rels',`<Relationships xmlns="${pkg}">${refs}</Relationships>`);
 put('xl/styles.xml',`<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF086A70"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
 const url=URL.createObjectURL(new Blob([zipSync(files)],{type:content+'sheet'}));
 const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
