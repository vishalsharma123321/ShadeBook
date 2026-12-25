const statuses=['Draft','Saved','Shared','Confirmed','Received','Cancelled']
const infoCat=q=>[q.brand,q.shades.filter(a=>!a.off).length+' shades',money(q.price)+'/m',q.length+' m per thaan',q.width?'Width '+q.width:'',q.breadth?'Breadth '+q.breadth:''].filter(Boolean).join(' · ')
const listBy=id=>D.lists.find(r=>r.id===id)
function pages(){
 let body=`<div class="pagehead"><h1>${tab}</h1>${tab==='Suppliers'?btn('newSup','Add supplier','Plus','primary'):btn('tab','Browse shades','LayoutGrid','outline','Catalogue')}</div>`
 if(tab==='Orders'&&c)body=`<div class="pagehead withImport"><div><h1>Orders</h1><button type="button" class="link" data-act="sup">${esc(s.name)} · ${esc(c.name)} ${icon('ChevronDown',15)}</button></div>${importBar()}</div>`
 if(tab==='Suppliers')return body+D.suppliers.map(v=>`<div class="panel"><div class="itemrow"><div class="grow"><h2>${esc(v.name)}</h2><p>${esc([v.phone,v.location,v.notes].filter(Boolean).join(' · '))}</p></div>${ib('editSup','Pencil','Edit supplier',v.id)}${ib('delSup','Trash2','Remove supplier',v.id)}${btn('newCat','Add catalogue','Plus','soft',v.id)}</div>
 ${ofSup(v.id).map(q=>`<div class="itemrow"><div class="grow"><button data-act="goCat" data-id="${q.id}">${icon('SwatchBook')}${esc(q.name)}</button><p>${esc(infoCat(q))}</p></div><div class="row">${btn('editCat','Edit','Pencil','outline',q.id)}${btn('dupCat','Duplicate','Copy','outline',q.id)}${ib('delCat','Trash2','Delete catalogue',q.id)}</div></div>`).join('')}</div>`).join('')
 const saved=tab==='Saved lists'
 const rows=saved?D.lists:D.cats.filter(q=>D.orders[q.id]&&calc(D.orders[q.id]).count).map(q=>({...D.orders[q.id],cid:q.id}))
 if(!rows.length)return body+empty(saved?'No saved lists':'No active orders',saved?'Use the bookmark in Current order to save a reusable list.':'Select a shade to start an order. Each supplier catalogue keeps its own order.',saved?'Bookmark':'ShoppingBag')
 for(let v of D.suppliers){
 const orders=rows.filter(t=>byCat(t.cid)?.sid===v.id)
 if(!orders.length)continue
 body+=`<section class="panel"><h2>${icon('Store')}${esc(v.name)}</h2>${orders.map(t=>{
 const a=calc(t),q=byCat(t.cid)
 return `<div class="itemrow"><div class="grow"><h3>${esc(saved?t.name:q.name)} <span class="status">${esc(t.status)}</span></h3><p>${saved?esc(q.name)+' · ':''}${a.items.length} shades · ${a.count} thaans · ${money(a.total)}</p><small>${new Date(t.updated).toLocaleDateString('en-IN',{dateStyle:'medium'})}</small></div><div class="row">${saved?btn('savedOpen','Load','FolderOpen','outline',t.id)+btn('received','Details','ClipboardList','outline',t.id)+ib('copyList','Copy','Duplicate list',t.id)+ib('delList','Trash2','Delete list',t.id):btn('goCat','Edit','Pencil','outline',q.id)}${btn(saved?'savedShare':'orderShare','Share','Share2','primary',t.id||q.id)}</div></div>`
 }).join('')}</section>`
 }
 return body
}
function supplierForm(id){
 let v=bySup(id)||{}
 modal(id?'Edit supplier':'Add supplier',`<input type="hidden" name="id" value="${id}">${input('name','Supplier name',v.name,'text','required maxlength="64" autofocus')}<br><div class="fields">${input('phone','WhatsApp with country code',v.phone,'tel','placeholder="+91…"')}${input('location','Location',v.location)}</div>${input('notes','Notes',v.notes)}${actions('Save supplier')}`,'sup')
}
function catForm(sid,id='',duplicate=false){
 let q=byCat(id)||{price:0,length:20,tax:0,inclusive:true,shades:[]}
 editor=structuredClone({...q,id:duplicate?'':id,sid,name:duplicate?q.name+' copy':q.name||'',shades:q.shades.map(a=>({...a,fav:duplicate?false:a.fav}))})
 if(duplicate)modal('Duplicate catalogue',`<p>Choose what to copy from ${esc(q.name)}. The new catalogue has a separate order.</p>${check('details','Brand, variety details and notes',true)}${check('price','Price and GST settings',true)}${check('size','Dimensions and metres per thaan',true)}${check('shades','Shades and availability',true)}${check('fav','Favourite marks')}${actions('Continue')}`,'duplicate')
 else editForm()
}
function editForm(){
 const q=editor
 modal(q.id?'Edit catalogue':'Add catalogue',`<p>${esc(bySup(q.sid).name)} · ${q.shades.filter(a=>!a.off).length} available shades</p><div class="choices">${btn('photo','Upload catalogue photo','ImagePlus')}${btn('sheet','Import catalogue from Excel','FileSpreadsheet')}</div>
 <div class="row wraprow">${btn('manual',q.shades.length?'Review & edit shades':'Add shades manually','Palette','link')}${btn('template','Excel template','Download','link')}${btn('preload','Use Terry Rubia chart','SwatchBook','link')}</div><br>
 <div class="fields">${input('name','Catalogue / variety',q.name,'text','required maxlength=64')}${input('brand','Brand',q.brand)}${input('price','Price per metre (₹)',q.price,'number','required')}${input('length','Metres per thaan',q.length,'number','required')}${input('width','Width',q.width,'text','placeholder="e.g. 36 in"')}${input('breadth','Breadth',q.breadth,'text','placeholder="Include unit"')}${input('tax','GST rate (%)',q.tax,'number','max=100')}${select('inclusive','GST in price',[['yes','Included'],['no','Extra']],q.inclusive?'yes':'no')}${input('min','Minimum order (thaans)',q.min??0,'number')}${input('notes','Notes',q.notes)}</div>${actions('Save catalogue')}`,'cat','wide')
}
const formData=()=>Object.fromEntries(new FormData($('#modal form')))
function cacheForm(){
 let f=formData()
 Object.assign(editor,f,{price:num(f.price),length:num(f.length),tax:num(f.tax),min:num(f.min),inclusive:f.inclusive==='yes'})
}
function saveCat(){
 cacheForm()
 if(!editor.name.trim()||editor.length<=0||!editor.shades.some(a=>!a.off))return alert('Enter a variety, a positive thaan length and at least one available shade.')
 let q=byCat(editor.id)
 if(q){
 const used=[D.orders[q.id],...D.lists.filter(l=>l.cid===q.id)].filter(Boolean)
 for(let t of used)for(let code of Object.keys(t.qty))if(!editor.shades.some(a=>a.code===code&&!a.off))return alert('Shade '+code+' is in an existing list or order. Duplicate the catalogue to change its numbering.')
 let t=D.orders[q.id]
 if(t)for(let k of ['length','price','tax','inclusive'])if(editor[k]!==q[k])t[k]=editor[k]
 Object.assign(q,editor);dialog.close();bind();render()
 }else{
 editor.id=uid();D.cats.push(editor);setCat(editor.id)
 }
 toast('Catalogue saved')
}
let working,appendMode,photoImg,offset=0
function reviewShades(arr,append=false){
 working=structuredClone(arr);appendMode=append;offset=0
 modal('Review shades',`<p>Verify the number on each sample before saving. Edit its colour or mark it unavailable using the checkbox.</p>
 <div class="row">${btn('prevPage','','ChevronLeft','ib','','Previous page')}<b id="pageLabel" class="grow"></b>${btn('nextPage','','ChevronRight','ib','','Next page')}${btn('addShade','Add row','Plus','link')}</div><div class="mgrid" id="editGrid"></div>
 ${append&&editor.shades.length?select('merge','How to add shades',[['add','Append to existing chart'],['replace','Replace chart']],'add'):''}
 <div class="actions">${btn('backEdit','Back','','outline')}<button class="primary">Use shades</button></div>`,'reviewShades','wide')
 showPage()
}
function showPage(){
 let list=working.slice(offset,offset+40)
 $('#pageLabel').textContent=working.length?(offset+1)+'–'+(offset+list.length)+' of '+working.length:'No shades'
 $('#editGrid').innerHTML=list.map((a,j)=>`<div class="itemrow" data-index="${offset+j}">${swatch(a,'',true)}<input aria-label="Shade code" value="${esc(a.code)}" data-key="code" placeholder="Code"><input type="color" aria-label="Shade colour" data-key="hex" value="${a.hex}"><input aria-label="Shade name" value="${esc(a.name)}" data-key="name" placeholder="Name"><label class="tick"><input type="checkbox" data-key="off" ${a.off?'checked':''}>Off</label>${ib('dropShade','X','Remove row',offset+j)}</div>`).join('')
 $('#editGrid').scrollTop=0
}
function photoForm(){
 modal('Extract shades from a photo',`<p>Use a straight photo with one rectangular grid, cropped closely to the samples. Adjust the grid so each box covers one shade.</p><div class="previewPic"><img id="photo" alt="Uploaded chart"><div id="guide"></div></div><br><div class="fields">
 ${input('rows','Rows',13,'number','required max=60')}${input('cols','Columns',7,'number','required max=60')}${input('first','First shade number',101,'number','required')}${select('dir','Numbering',[['down','Down columns'],['across','Across rows']],'down')}${input('stride','Number step between columns or rows','','number','placeholder="Auto"')}</div>
 <p>Numbers follow your starting number and grid step. Check the suggested codes against the photo, especially any gaps.</p><div class="actions">${btn('backEdit','Back','','outline')}<button class="primary">Extract & review</button></div>`,'photo','wide')
 $('#photo').src=photoImg.src;guide()
}
function guide(){
 const f=formData(),r=Math.floor(Math.min(60,+f.rows)),k=Math.floor(Math.min(60,+f.cols))
 if(r>0&&k>0){$('#guide').style.gridTemplateColumns='repeat('+k+',1fr)';$('#guide').innerHTML='<i></i>'.repeat(r*k)}
}
function extract(f){
 const r=+f.rows,k=+f.cols,down=f.dir==='down'
 if(![r,k,+f.first,+f.stride].every(Number.isInteger)||!r||!k||r*k>1200)return alert('Use whole numbers and a grid of 1–1,200 samples.')
 let canvas=document.createElement('canvas');canvas.width=120;canvas.height=90
 let ctx=canvas.getContext('2d',{willReadFrequently:true}),w=photoImg.width/k,h=photoImg.height/r,arr=[]
 for(let j=0;j<r*k;j++){
 let u=down?Math.floor(j/r):j%k,v=down?j%r:Math.floor(j/k)
 ctx.drawImage(photoImg,w*u,h*v,w,h,0,0,120,90)
 const buf=ctx.getImageData(16,9,88,72).data
 const hex='#'+[0,1,2].map(i=>{let a=[];for(let p=i;p<buf.length;p+=16)a.push(buf[p]);return a.sort((a,b)=>a-b)[a.length>>1].toString(16).padStart(2,'0')}).join('')
 arr.push({code:String(+f.first+(down?u*(+f.stride||r)+v:v*(+f.stride||k)+u)),hex,photo:canvas.toDataURL('image/jpeg',.85)})
 }
 reviewShades(arr,true)
}
function sheetImport(rows){
 const head=rows[0]?.map(v=>String(v).toLowerCase().trim())||[]
 let ci=head.findIndex(v=>/code|shade|number/.test(v)),hi=head.findIndex(v=>/hex/.test(v)),ni=head.findIndex(v=>/name/.test(v)),ai=head.findIndex(v=>/available|status/.test(v))
 const data=rows.slice(ci>=0?1:0).filter(row=>row[ci>=0?ci:0]!=null).map(row=>{
 const code=String(row[ci>=0?ci:0]).trim(),v=String(row[hi>=0?hi:1]||'').trim().replace(/^#/,'')
 const hex=/^[0-9a-f]{6}$/i.test(v)?'#'+v:'#bbbbbb'
 return {code,hex,name:String(row[ni]||''),off:/^(no|unavailable|false|0)$/i.test(row[ai]||'')}
 })
 if(!data.length)throw Error('No shade numbers found. Use the Excel template.')
 if(data.some(v=>v.hex==='#bbbbbb'))alert('Rows without a valid six-digit HEX value use grey. Verify them before saving.')
 reviewShades(data,true)
}
function savedForm(id){
 const t=listBy(id),a=calc(t)
 modal('Saved list',`<input type="hidden" value="${id}" name="id"><div class="fields">${input('name','List name',t.name,'text','required')}${select('status','Order status',statuses,t.status)}</div>
 <h3>Received stock</h3><p>Enter received thaans to check outstanding quantities.</p><div class="mgrid">${a.items.map(([k,q],i)=>`<div class="itemrow"><b>${esc(k)}</b>${q} ordered<input type="number" aria-label="Received ${esc(k)}" name="r${i}" value="${num(t.received[k])}" step="1" min="0" max="${q}" data-pending="${q}"><small>${q-num(t.received[k])} pending</small></div>`).join('')}</div>${actions('Save changes')}`,'received')
}
function costForm(){
 modal('Cost & profit calculator',`<div class="fields">${input('price','Rate per metre (₹)',o.price,'number','required')}${input('length','Metres per thaan',o.length,'number','required')}${input('tax','GST rate (%)',o.tax,'number','max=100')}${select('inclusive','GST in rate',[['yes','Included'],['no','Extra']],o.inclusive?'yes':'no')}${input('transport','Transport (₹)',o.transport,'number')}${input('other','Other charges (₹)',o.other,'number')}${input('discount','Discount',o.discount,'number')}${select('percent','Discount type',[['no','Rupees'],['yes','Percentage']],o.percent?'yes':'no')}${input('sell','Selling price per metre (₹)',o.sell,'number')}</div>
 <p>Discount applies to fabric first. GST is calculated on discounted fabric. Transport and other charges are added afterwards.</p><div class="grouped" id="costPreview"></div>${actions('Apply to order')}`,'cost')
 previewCost()
}
function costValues(){
 const f=formData(),t={...o}
 for(let k of ['price','length','tax','transport','other','discount','sell'])t[k]=num(f[k])
 t.inclusive=f.inclusive==='yes';t.percent=f.percent==='yes';return t
}
function previewCost(){
 const t=costValues(),a=calc(t)
 $('#costPreview').innerHTML=line('Fabric',money(a.base))+line('Discount',money(a.discount))+line(t.inclusive?'GST included':'GST added',t.tax?money(a.tax):'No rate entered')+line('Final total',money(a.total),'sum')+(a.count&&a.m?line('Cost per thaan',money(a.total/a.count))+line('Cost per metre',money(a.total/a.m))+(t.sell?line('Estimated profit',money(a.profit))+line('Margin',round(a.profit*100/(a.m*t.sell))+'%'):''):'')
}
function detail(k){
 const a=shade(k)
 let other=D.cats.filter(v=>v.id!==c.id)
 modal('Shade '+k,`<div class="photos">${swatch(a,'',true)}<div><h3>${esc(a.name||describe(a).family)}</h3><p>${esc(s.name)} · ${esc(c.name)}</p>${btn('favDetail',a.fav?'Favourited':'Favourite','Heart','outline'+(a.fav?' liked':''),k)}</div></div>
 <p>Photo colours are approximate. Confirm with the physical card.${[181,195,226].includes(+k)&&c.source?' This printed number is faint and has been inferred from its position.':''}</p>
 ${input('qty','Quantity in thaans',o.qty[k]||1,'number','required max=99999')}<input type="hidden" name="code" value="${esc(k)}">${actions(o.qty[k]?'Update order':'Add to order')}
 <br>${select('compare','Compare similar shades in',[c,...other].map(q=>[q.id,bySup(q.sid).name+' · '+q.name]),c.id)}<div id="similar" class="similar"></div><div id="pair"></div>`,'detail')
 similar(k,c.id)
}
function similar(k,id){
 let q=byCat(id)
 $('#similar').innerHTML=q.shades.filter(a=>!a.off&&(id!==c.id||k!==a.code)).sort((a,b)=>dist(shade(k),a)-dist(shade(k),b)).slice(0,8).map(a=>`<button type="button" data-act="pair" data-id="${esc(a.code)}">${swatch(a)}${esc(a.code)}</button>`).join('')
 $('#pair').innerHTML=''
}
