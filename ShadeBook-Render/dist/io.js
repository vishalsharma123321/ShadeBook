const enc=new TextEncoder(),dec=new TextDecoder()
function download(data,name){
 const a=document.createElement('a'),url=URL.createObjectURL(data)
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function choose(accept,cb){
 const host=dialog.open?dialog:document.body
 host.querySelector('input[data-picker]')?.remove()
 const inp=document.createElement('input')
 inp.type='file'
 inp.accept=accept
 inp.dataset.picker='true'
 inp.hidden=true
 host.appendChild(inp)
 inp.addEventListener('cancel',()=>inp.remove(),{once:true})
 inp.onchange=async()=>{
   const file=inp.files[0]
   inp.remove()
   if(!file)return
   try{await cb(file)}catch(e){alert(e.message||'Could not read file.')}
 }
 inp.click()
}
function pack(entries){
 const local=[],central=[]
 const bytes=(...fields)=>{let a=[];for(let n of fields){let q=Array.isArray(n)?n[0]:n;a.push(q&255,q>>>8&255);if(Array.isArray(n))a.push(q>>>16&255,q>>>24&255)}return Uint8Array.from(a)}
 let offset=0,total=0
 for(let [k,v] of Object.entries(entries)){
 const name=enc.encode(k),raw=enc.encode(v),n=raw.length
 let crc=-1;for(let b of raw){crc^=b;for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}crc=~crc
 const common=[20,0,0,0,33,[crc],[n],[n],name.length,0]
 const head=bytes([0x04034b50],...common),meta=bytes([0x02014b50],20,...common,0,0,0,[0],[offset])
 local.push(head,name,raw);central.push(meta,name);total+=meta.length+name.length;offset+=head.length+name.length+n
 }
 let n=central.length/2
 return new Blob([...local,...central,bytes([0x06054b50],0,0,n,n,[total],[offset],0)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function workbook(rows){
 const ns='http://schemas.openxmlformats.org/',xl=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships'
 const sheet=rows.map((row,i)=>`<row r="${i+1}">${row.map((v,j)=>`<c r="${String.fromCharCode(j+65)}${i+1}" ${typeof v==='number'?`t="n"><v>${v}</v>`:`t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is>`}</c>`).join('')}</row>`).join('')
 const links=(t,path)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${t}" Target="${path}"/></Relationships>`
 return pack({
 '[Content_Types].xml':`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
 '_rels/.rels':links('officeDocument','xl/workbook.xml'),
 'xl/workbook.xml':`<workbook xmlns="${xl}" xmlns:r="${rel}"><sheets><sheet name="ShadeBook" sheetId="1" r:id="rId1"/></sheets></workbook>`,
 'xl/_rels/workbook.xml.rels':links('worksheet','worksheets/sheet1.xml'),
 'xl/worksheets/sheet1.xml':`<worksheet xmlns="${xl}"><cols><col min="1" max="10" width="24" customWidth="1"/></cols><sheetData>${sheet}</sheetData></worksheet>`})
}
async function readRows(file){
 if(file.size>16000000)throw Error('Choose a smaller workbook under 16 MB.')
 if(file.name.match(/\.(csv|tsv)$/i))return (await file.text()).trim().split(/\r?\n/).map(l=>l.split(/[,;\t]/).map(v=>v.trim().replace(/^"|"$/g,'')))
 const buf=await file.arrayBuffer(),raw=new Uint8Array(buf),v=new DataView(buf),u=i=>v.getUint16(i,true),z=i=>v.getUint32(i,true)
 let e=buf.byteLength-22;while(e>=0&&z(e)!==0x06054b50)e--
 if(e<0)throw Error('Use an Excel .xlsx file or a CSV.')
 let docs={},size=0
 for(let i=0,j=z(e+16);i<u(e+10);i++){
 if(z(j)!==0x02014b50)throw Error('Invalid Excel file.')
 const name=dec.decode(raw.slice(j+46,j+46+u(j+28)))
 if(/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(name)){
 let a=z(j+42),off=a+30+u(a+26)+u(a+28),src=raw.slice(off,off+z(j+20))
 size+=z(j+24);if(size>30000000)throw Error('Sheet too large. Export a smaller selection.')
 let txt=''
 if(u(j+10)===0)txt=dec.decode(src)
 else{
 let stream=new Blob([src]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),d=new TextDecoder()
 for(;;){const r=await stream.read();if(r.done)break;txt+=d.decode(r.value,{stream:true});if(txt.length>24000000){stream.cancel();throw Error('Sheet too large.')}}
 txt+=d.decode()
 }
 if(/<!DOCTYPE/i.test(txt))throw Error('Unsupported sheet format.')
 docs[name]=new DOMParser().parseFromString(txt,'application/xml')
 }
 j+=46+u(j+28)+u(j+30)+u(j+32)
 }
 const ss=Array.from(docs['xl/sharedStrings.xml']?.getElementsByTagNameNS('*','si')||[],a=>a.textContent)
 const doc=docs['xl/worksheets/sheet1.xml']||docs[Object.keys(docs).find(k=>k.includes('/worksheets/'))]
 if(!doc)throw Error('No worksheet found. Save as .xlsx and try again.')
 const rows=[]
 for(let r of doc.getElementsByTagNameNS('*','row')){
 const arr=[]
 for(let cell of r.getElementsByTagNameNS('*','c')){
 let code=cell.getAttribute('r')||'',pos=code?code.charCodeAt(0)-65:arr.length
 if(/^[A-Z]{2}/.test(code))continue
 let t=cell.getAttribute('t'),value=cell.getElementsByTagNameNS('*','v')[0]?.textContent
 if(t==='inlineStr')value=cell.textContent
 if(value!=null)arr[pos]=(t==='s'?ss[+value]:value)?.trim()
 }
 if(arr.some(Boolean))rows.push(arr)
 }
 return rows
}
function importRows(rows,retry=''){
 let head=rows[0]||[],ci=head.findIndex(v=>/shade|colou?r|code|number/i.test(String(v))),qi=head.findIndex(v=>/qty|quantity|thaa?ns?/i.test(String(v)))
 const skip=ci>=0||qi>=0;ci=ci<0?0:ci;qi=qi<0?(skip?-1:1):qi
 let qty={},invalid=[]
 for(let r of rows.slice(skip?1:0)){
 if(skip&&head.includes('Catalogue')&&r[0]==='Total thaans')break
 let id=String(r[ci]??'').trim(),n=Number(r[qi]==null||r[qi]===''?1:r[qi])
 if(!id||!shade(id)||shade(id).off||!Number.isInteger(n)||n<=0||n+num(qty[id])>99999){invalid.push(id||'(blank)');continue}
 qty[id]=num(qty[id])+n
 }
 staged=qty
 modal('Check your selection',`<p>${esc(s.name)} · ${esc(c.name)} · ${Object.keys(qty).length} matched shades</p>
 ${invalid.length?`<p class="dangertext">Unavailable or invalid rows skipped (${invalid.length}) · ${esc(invalid.slice(0,30).join(', '))}</p>`:''}
 ${retry?btn(retry,retry==='backPhoto'?'Edit numbers':'Choose a different file',retry==='backPhoto'?'Pencil':'FileUp','link importRetry'):''}
 <div class="mgrid">${Object.entries(qty).map(([k,v])=>`<div class="itemrow">${swatch(shade(k))}<b class="grow">${esc(k)}</b>${v} ${v===1?'thaan':'thaans'}</div>`).join('')}</div>
 ${Object.keys(qty).length?select('method','Apply matched shades',[['add','Add quantities to current order'],['overwrite','Update matching quantities'],['replace','Replace the entire selection']],'add')+actions('Apply selection'):btn('close','Close','','outline')}`,'merge')
}
function quick(text){
 return text.trim().split(/[\n,;]+/).filter(t=>t.trim()).map(t=>{
 const raw=t.trim()
 if(shade(raw))return [raw,1]
 const m=raw.match(/^(.*?)\s*(?:[-–—:×=]|\s+|x)\s*(\d+)\s*(?:thaa?ns?)?$/i)
 return m?[m[1].trim(),m[2]]:[raw,1]
 })
}
function pdf(pages){
 let blobs=[],offset=0,refs=[0]
 const add=b=>{let v=typeof b==='string'?enc.encode(b):b;blobs.push(v);offset+=v.length}
 const obj=(id,val,payload)=>{refs[id]=offset;add(id+' 0 obj\n'+val);if(payload){add('\nstream\n');add(payload);add('\nendstream')}add('\nendobj\n')}
 add('%PDF-1.4\n')
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>')
 obj(2,`<< /Type /Pages /Kids [${pages.map((_,i)=>3+3*i+' 0 R').join(' ')}] /Count ${pages.length} >>`)
 pages.forEach((raw,i)=>{
 let a=3+i*3
 obj(a,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${a+1} 0 R >> >> /Contents ${a+2} 0 R >>`)
 obj(a+1,`<< /Type /XObject /Subtype /Image /Width 1190 /Height 1684 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${raw.length} >>`,raw)
 let cmds=enc.encode('q 595 0 0 842 0 0 cm /Im Do Q')
 obj(a+2,'<< /Length '+cmds.length+' >>',cmds)
 })
 let start=offset
 add('xref\n0 '+refs.length+'\n0000000000 65535 f \n'+refs.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+refs.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n')
 return new Blob(blobs,{type:'application/pdf'})
}
function makePdf(r){
 const pages=[],a=document.createElement('canvas');a.width=1190;a.height=1684
 const ctx=a.getContext('2d');ctx.scale(2,2)
 const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
 const txt=(v,x,y,bold=false,size=11,col='#1d1e32',width=470)=>{ctx.font=(bold?'bold ':'')+size+'px DM, Arial, sans-serif';ctx.fillStyle=col;ctx.fillText(v,x,y,width)}
 let chunks=[]
 for(let i=0;i<r.items.length;i+=17)chunks.push(r.items.slice(i,i+17))
 for(let [i,rows] of chunks.entries()){
 rect(0,0,595,842,'white');txt('ShadeBook',34,42,true,19,'#6448d7');txt(r.internal?'INTERNAL REPORT':'PURCHASE ORDER',420,40,true,11)
 txt(r.supplier+'   /   '+r.cat,34,78,true,19,'#1a1832',520);txt(new Date().toLocaleDateString('en-IN')+'    ·    '+r.meta,34,100)
 rect(34,119,527,27,'#efedfa')
 ;['Shade','Number','Thaans',...(r.metres?['Metres']:['']),...(r.pricing?['Amount']:[])].forEach((t,j)=>txt(t,[45,117,260,355,454][j],137,true))
 let y=147
 for(let row of rows){
 rect(34,y+31,526,.6,'#e5e6eb');rect(45,y+5,42,21,row.hex);txt(row.code,117,y+20,true,11,'#1a1931',131);txt(row.n,260,y+20)
 if(r.metres)txt(row.m,355,y+20);if(r.pricing)txt(money(row.amount),454,y+20,false,11,'#1a1931',106)
 y+=32
 }
 y+=17
 if(i===chunks.length-1){
 txt(r.totalText,34,y,true,12)
 if(r.pricing)txt('Fabric '+money(r.a.base),395,y,true,11,'#1a1931',163)
 if(r.internal){y+=20;txt(r.extra,34,y,false,11,'#252642',520);y+=20;txt(r.final,34,y,true,12,'#6448d7',520)}
 if(r.note){y+=19;txt(r.note.replace(/\n/g,' '),34,y,false,11,'#343647',525)}
 }
 txt('Use shade numbers when ordering. Screen and printed colours may vary.',34,814,false,10,'#676a79')
 txt((i+1)+' / '+chunks.length,517,814)
 pages.push(Uint8Array.from(atob(a.toDataURL('image/jpeg',.94).split(',')[1]),ch=>ch.charCodeAt(0)))
 }
 return pdf(pages)
}
let sharing
function shareForm(t,q){
 const v=bySup(q.sid)
 if(!calc(t).count)return toast('Select at least one shade first.')
 sharing={t,q,v}
 modal('Share order',`<h3>${esc(v.name)} · ${esc(q.name)}</h3><p>${calc(t).items.length} shades · ${calc(t).count} thaans</p>
 ${select('kind','Report type',[['supplier','Supplier order'],['internal','Internal purchase report']],'supplier')}${check('price','Include fabric prices') }${check('metres','Include metres',p.metres)}
 <label>Order notes<textarea name="note" maxlength="220" placeholder="Optional instructions">${esc(t.notes)}</textarea></label>
 <div class="choices" style="margin-top:16px">${v.phone?btn('sendDirect','WhatsApp supplier','MessageCircle'):''}${btn('wa','WhatsApp any contact','MessageCircle')}${btn('pdf','Download PDF','FileText')}${btn('excel','Export Excel','FileSpreadsheet')}${btn('shareFile','Share PDF via device','Share2')}${btn('copyText','Copy order text','Copy')}</div><small>Supplier orders exclude transport, profit and internal charges. Internal reports include all costs.</small>`,'share')
}
async function exportOrder(action){
 const {t,q,v}=sharing,f=formData(),a=calc(t),internal=f.kind==='internal',pricing=!!f.price||internal,metres=!!f.metres
 const items=a.items.map(([code,n])=>({code,n,m:round(n*t.length),amount:round(n*t.length*t.price),hex:q.shades.find(s=>s.code===code)?.hex||'#dddddd'}))
 const meta=[q.brand,q.width?'Width '+q.width:'',q.breadth?'Breadth '+q.breadth:'',metres?t.length+' m/thaan':'',pricing?money(t.price)+'/m':''].filter(Boolean).join(' · ')
 const totalText=items.length+' shades · '+a.count+' thaans'+(metres?' · '+a.m+' m':'')
 const extra='Discount '+money(a.discount)+' · GST '+(t.inclusive?'incl. ':'extra ')+t.tax+'% '+money(a.tax)+' · Transport '+money(t.transport)+' · Other '+money(t.other)
 const final='Total '+money(a.total)+(t.sell?' · Expected profit '+money(a.profit):'')
 const r={supplier:v.name,cat:q.name,items,meta,totalText,internal,pricing,metres,extra,final,a,note:f.note}
 const text=[internal?'INTERNAL PURCHASE REPORT':'PURCHASE ORDER',v.name+' · '+q.name,meta,...items.map(u=>'Shade '+u.code+' — '+u.n+' thaans'+(metres?' · '+u.m+' m':'')+(pricing?' · '+money(u.amount):'')),totalText,pricing?'Fabric '+money(a.base):'',internal?extra:'',internal?final:'',f.note].filter(Boolean).join('\n')
 const name=(v.name+'-'+q.name+(internal?'-internal':'-order')).replace(/[\\/:*?"<>|]/g,'_')
 if(q.min>a.count&&['wa','sendDirect','shareFile','pdf','excel'].includes(action)&&!confirm('This order is below the catalogue minimum of '+q.min+' thaans. Continue?'))return
 if(internal&&['wa','sendDirect','shareFile'].includes(action)&&!confirm('This contains private costs and profit. Share the internal report?'))return
 if(action==='excel'){
 let rows=[['Shade Number','Quantity (Thaans)',...(metres?['Metres']:[]),...(pricing?['Amount (INR)']:[]),'Supplier','Catalogue','HEX'],...items.map(i=>[i.code,i.n,...(metres?[i.m]:[]),...(pricing?[i.amount]:[]),v.name,q.name,i.hex]),[],['Total thaans',a.count],['Details',meta],['Notes',f.note]]
 if(pricing)rows.push(['Fabric (INR)',a.base])
 if(internal)rows.push(['Discount',a.discount],['GST '+(t.inclusive?'included':'added'),a.tax],['Transport',t.transport],['Other charges',t.other],['Final total',a.total],...(t.sell?[['Expected profit',a.profit]]:[]))
 download(workbook(rows),name+'.xlsx')
 }else if(action==='pdf'||action==='shareFile'){
 let file=new File([makePdf(r)],name+'.pdf',{type:'application/pdf'})
 if(action==='shareFile'&&navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:name})
 else{download(file,file.name);if(action==='shareFile')alert('Device sharing is unavailable. Attach the downloaded PDF in WhatsApp.')}
 }else if(action==='copyText'){await navigator.clipboard.writeText(text);dialog.close();toast('Order copied')}
 else{
 if(encodeURIComponent(text).length>7000)return alert('This order is long. Share a PDF or copy the text into WhatsApp.')
 window.open('https://wa.me/'+(action==='sendDirect'?v.phone.replace(/\D/g,''):'')+'?text='+encodeURIComponent(text),'_blank','noopener,noreferrer')
 }
 t.notes=f.note;store()
}

function importMenu(image){
 const option=(act,ic,title,help,id='')=>`<button type="button" data-act="${act}" data-id="${esc(id)}"><i>${icon(ic,22)}</i><div><b>${title}</b><small>${help}</small></div>${icon('ChevronRight',16)}</button>`
 const order=image?option('orderPhoto','ClipboardList','Order photo','Open a photo of your list and review or enter shade numbers.'):option('orderUpload','FileSpreadsheet','Choose order file','Excel (.xlsx), CSV or TSV with Shade Number and Quantity in thaans.')
 const catalogue=image?option('newImage','ImagePlus','Supplier shade chart','Create a catalogue from a photo of a fabric grid. Check the shade numbers before saving.',s.id):option('newExcel','SwatchBook','New supplier catalogue','Create a colour chart from shade numbers and HEX colours.',s.id)
 modal(image?'Import image':'Import Excel',`<p>${esc(s.name)} · ${esc(c.name)}</p><div class="choices importOptions">${order}${catalogue}</div><small>Review the matches before changing your order. Files stay on this device.</small><div class="row importTools">${image?'':btn('orderTemplate','Order template','Download','link')}${btn('quick','Paste a list','ClipboardPaste','link')}</div>`)
}
let imageDraft=null
function photoCodes(text){
 const lines=text.split(/[,;\n]+/).map(v=>v.trim()).filter(Boolean)
 let rows=[]
 for(let line of lines){
 if(shade(line)){rows.push([line,1]);continue}
 let pair=line.match(/^(.+?)\s*(?:[-–—:=×]|x)\s*(\d+)\s*(?:thaa?ns?)?$/i)
 if(pair){rows.push([pair[1].trim(),pair[2]]);continue}
 let ids=line.match(/\b\d{3}\b/g)
 if(ids)rows.push(...ids.map(id=>[id,1]))
 else rows.push([line,1])
 }
 return rows
}
function eLabel(el){$('#photoZoom span').textContent=el.classList.contains('zoomed')?'Fit photo':'Zoom in'}
function photoReview(){
 const im=imageDraft
 modal('Review order photo',`<div class="importImageBox"><img id="orderPic" alt="Order for transcription"></div>
 <div class="row photoControl"><button id="photoZoom" type="button" class="link" data-act="largerPhoto">${icon('ZoomIn')}<span>Zoom in</span></button>${btn('orderPhoto','Change photo','Image','link')}</div>
 <label>Shade numbers<textarea name="text" required placeholder="101, 105, 150&#10;or 101 - 2 for two thaans">${esc(im.text)}</textarea></label>
 <p id="readStatus" role="status">${esc(im.msg)}</p>
 <small>One thaan per number by default. Repeated numbers add together.</small>${actions('Preview matches')}`,'orderImage','wide')
 $('#orderPic').src=im.src
}
async function orderPhoto(file){
 const src=await new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('Cannot open this photo.'));reader.readAsDataURL(file)})
 const img=new Image();img.src=src
 try{await img.decode()}catch{throw new Error('Choose a readable JPEG, PNG or WebP photo.')}
 const manual='Type the shade numbers above or paste text copied from your phone’s photo viewer. Check handwriting against the photo.'
 const im=imageDraft={src,text:'',msg:window.TextDetector?'Looking for printed shade numbers on this device…':manual}
 photoReview()
 if(!window.TextDetector)return
 try{
 const results=await new window.TextDetector().detect(img)
 const codes=results.flatMap(r=>r.rawValue.match(/\b\d{3}\b/g)||[])
 im.msg=codes.length?'Check each suggested number against the photo and remove any unrelated entries.':manual
 im.text=codes.join(', ')
 }catch{im.msg=manual}
 const field=$('#modal [name=text]')
 if(imageDraft!==im||!$('#readStatus')||!field||!dialog.open)return
 if(!field.value.trim())field.value=im.text
 else im.msg=manual
 $('#readStatus').textContent=im.msg
}
