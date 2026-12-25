let installPrompt
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
let rs
window.addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(()=>{if(c&&tab==='Catalogue')grid()},160)})
const reset=()=>{Object.assign(p,{family:'',mode:'Catalogue',sort:'Chart order',query:'',tone:'Any'});dialog.close();render()}
function saveList(){
 if(!calc(o).count)return toast('Select a shade to save a list.')
 const old=listBy(o.id)
 modal('Save list',`<p>${esc(s.name)} · ${esc(c.name)} · ${calc(o).count} thaans</p>${input('name','List name',o.name||c.name+' · '+new Date().toLocaleDateString('en-IN'),'text','required autofocus maxlength=90')}${old?check('update','Update the original saved list',true):''}<br>${input('notes','Notes',o.notes)}${actions('Save list')}`,'save')
}
function more(){
 modal('Order options',`<div class="choices">${btn('save','Save list','Bookmark')}${btn('undo','Undo last quantity change','Undo2')}${btn('bulk','Set quantity for all selected shades','ListChecks')}${btn('cost','Cost & profit calculator','Calculator')}${btn('clear','Clear current order','Trash2','dangertext')}</div>`)
}
function takePhoto(){
 choose('image/*',async file=>{
 const img=new Image();const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)})
 img.src=url;await img.decode();photoImg=img;photoForm()
 })
}
function removeCat(id){
 const q=byCat(id)
 if(D.lists.some(t=>t.cid===id)||D.orders[id]&&calc(D.orders[id]).count)return alert('Remove saved lists and clear the order for this catalogue first.')
 if(!confirm('Delete '+q.name+' and its chart?'))return
 D.cats=D.cats.filter(t=>t.id!==id);delete D.orders[id]
 if(D.active===id)D.active=ofSup(D.sid)[0]?.id||''
 bind();render()
}
async function click(act,id){
 switch(act){
 case 'close':dialog.close();return
 case 'tab':tab=id;dialog.close();render();scrollTo(0,0);return
 case 'sup':case 'cats':picker(act);return
 case 'goSup':setCat(ofSup(id)[0]?.id,id);return
 case 'goCat':setCat(id);return
 case 'filter':case 'display':case 'settings':settings(act);return
 case 'install':installPrompt?.prompt();installPrompt=null;dialog.close();return
 case 'family':p.family=p.family===id?'':id;grid();store();return
 case 'selected':case 'faves':{let mode=act==='selected'?'Selected':'Favourites';p.mode=p.mode===mode?'Catalogue':mode;p.family=p.query='';p.tone='Any';break}
 case 'reset':reset();return
 case 'clearSearch':p.query='';$('#search').value='';$('#search').focus();grid();store();return
 case 'pick':case 'plus':case 'minus':case 'remove':{
 let old=num(o.qty[id])
 mutate({[id]:act==='pick'?(old?0:1):act==='plus'?old+1:act==='minus'?old-1:0});return}
 case 'editQty':modal('Shade '+id,`<input type="hidden" name="code" value="${esc(id)}">${input('qty','Quantity in thaans',o.qty[id],'number','required autofocus max=99999')}${actions('Update')}`,'detail');return
 case 'fav':case 'favDetail':{let a=shade(id);a.fav=!a.fav;render(true);if(act==='favDetail')detail(id);return}
 case 'detail':detail(id);return
 case 'pair':{
 let f=formData(),q=byCat(f.compare),a=q.shades.find(b=>b.code===id)
 $('#pair').innerHTML=`<div class="photos">${[shade(f.code),a].map(v=>`<div>${swatch(v,'',true)}<b>${esc(v.code)}</b></div>`).join('')}</div>${btn('compareGo','Open shade '+id,'SwatchBook','outline',id)}`;return}
 case 'compareGo':{const cid=formData().compare;if(cid!==c.id)setCat(cid);detail(id);return}
 case 'review':review();return
 case 'more':more();return
 case 'clear':if(confirm('Clear this catalogue’s current selection and order charges? Saved lists will stay unchanged.')){D.orders[c.id]=fresh(c);historyUndo=null;bind();dialog.close()}break
 case 'undo':if(!historyUndo)return alert('No quantity change to undo.');Object.assign(o,historyUndo);historyUndo=null;dialog.close();break
 case 'bulk':modal('Set all quantities',input('n','Thaans per selected shade',1,'number','max=99999 required')+actions('Apply'),'bulk');return
 case 'cost':costForm();return
 case 'save':saveList();return
 case 'savedOpen':{
 const t=listBy(id)
 if(D.orders[t.cid]&&calc(D.orders[t.cid]).count&&!confirm('Load this list into its catalogue? This replaces the current draft there.'))return
 D.orders[t.cid]=structuredClone(t);setCat(t.cid);return}
 case 'received':savedForm(id);return
 case 'copyList':D.lists.unshift({...structuredClone(listBy(id)),id:uid(),name:listBy(id).name+' copy',status:'Saved',received:{},updated:Date.now()});break
 case 'delList':if(confirm('Delete this saved list?'))D.lists=D.lists.filter(v=>v.id!==id);break
 case 'share':if(!calc(o).count){dialog.close();return toast('Select a shade to start your order.')}shareForm(o,c);return
 case 'savedShare':shareForm(listBy(id),byCat(listBy(id).cid));return
 case 'orderShare':shareForm(D.orders[id],byCat(id));return
 case 'pdf':case 'excel':case 'copyText':case 'wa':case 'sendDirect':case 'shareFile':await exportOrder(act);return
 case 'newSup':case 'editSup':supplierForm(id);return
 case 'delSup':
 if(D.suppliers.length===1||ofSup(id).length)return alert('Keep at least one supplier. Delete this supplier’s catalogues first.')
 if(confirm('Remove supplier?')){D.suppliers=D.suppliers.filter(v=>v.id!==id);if(D.sid===id){D.sid=D.suppliers[0].id;D.active=ofSup(D.sid)[0]?.id||'';bind()}}break
 case 'newCat':catForm(id);return
 case 'editCat':case 'dupCat':catForm(byCat(id).sid,id,act==='dupCat');return
 case 'delCat':removeCat(id);return
 case 'template':download(workbook([['Shade Number','HEX','Name','Available'],['101','#710d18','Red','Yes'],['114','#dddddd','','No']]),'ShadeBook-catalogue.xlsx');return
 case 'photo':cacheForm();takePhoto();return
 case 'sheet':cacheForm();choose('.xlsx,.csv,.tsv',async file=>sheetImport(await readRows(file)));return
 case 'preload':cacheForm();if(!editor.shades.length||confirm('Replace these shades with the Terry Rubia chart?')){editor.shades=structuredClone(initial().cats[0].shades);editor.source=true;editForm()}return
 case 'manual':cacheForm();reviewShades(editor.shades.length?editor.shades:[{code:'101',hex:'#8776bd'}]);return
 case 'backEdit':editForm();return
 case 'nextPage':if(offset+40<working.length)offset+=40;showPage();return
 case 'prevPage':offset=Math.max(0,offset-40);showPage();return
 case 'dropShade':working.splice(+id,1);if(offset>=working.length)offset=Math.max(0,offset-40);showPage();return
 case 'addShade':working.push({code:String(num(working.at(-1)?.code)+1),hex:'#999999'});offset=Math.floor((working.length-1)/40)*40;showPage();$('#editGrid').scrollTop=9999;return
 case 'quick':modal('Quick add',`<p>Enter shade numbers separated by commas or paste one shade and quantity per line.</p><textarea name="text" required autofocus placeholder="101 - 5&#10;120 - 10&#10;150 - 4"></textarea>${actions('Preview matches')}`,'quick');return
 case 'import':case 'imageImport':importMenu(act==='imageImport');return
 case 'newImage':case 'newExcel':catForm(id||s.id);cacheForm();if(act==='newImage')takePhoto();else choose('.xlsx,.csv,.tsv',async file=>sheetImport(await readRows(file)));return
 case 'orderPhoto':choose('image/*',orderPhoto);return
 case 'largerPhoto':{
 const el=$('#orderPic');el.classList.toggle('zoomed');eLabel(el);return}
 case 'backPhoto':photoReview();return
 case 'retryUpload':importMenu(false);return
 case 'orderUpload':choose('.xlsx,.csv,.tsv',async file=>importRows(await readRows(file),'retryUpload'));return
 case 'orderTemplate':download(workbook([['Shade Number','Quantity'],...c.shades.filter(a=>!a.off).slice(0,3).map(a=>[a.code,1])]),'ShadeBook-order-template.xlsx');return
 case 'backup':download(new Blob([JSON.stringify(D)],{type:'application/json'}),'ShadeBook-backup-'+new Date().toISOString().slice(0,10)+'.json');return
 case 'restore':choose('.json',async f=>{
 const next=JSON.parse(await f.text())
 if(!validState(next))throw Error('Unrecognised or incomplete ShadeBook backup. Current data is unchanged.')
 if(!confirm('Restore '+next.suppliers.length+' suppliers, '+next.cats.length+' catalogues and '+next.lists.length+' saved lists? This will replace all ShadeBook data in this browser.'))return
 D=next;bind();tab='Catalogue';historyUndo=null;dialog.close();render();toast('Full backup restored')
 });return
 }
 render()
}
function submit(type,f){
 switch(type){
 case 'filter':Object.assign(p,f);break
 case 'display':Object.assign(p,{columns:+f.columns,mobile:+f.mobile,density:f.density,texture:f.texture==='yes',gaps:!!f.gaps,names:!!f.names,controls:!!f.controls,metres:!!f.metres,dark:!!f.dark});break
 case 'sup':{
 if(!f.name.trim())return alert('Add a supplier name.')
 if(f.id)Object.assign(bySup(f.id),f)
 else{f.id=uid();D.suppliers.push(f);D.sid=f.id;D.active='';bind();tab='Suppliers'}
 break}
 case 'duplicate':{
 let q=byCat(ofSup(editor.sid).find(t=>t.name+' copy'===editor.name)?.id)
 if(!f.price)Object.assign(editor,{price:0,inclusive:true,tax:0})
 if(!f.details)Object.assign(editor,{brand:'',notes:'',min:0})
 if(!f.size)Object.assign(editor,{length:20,breadth:'',width:''})
 if(!f.shades){editor.shades=[];editor.source=false}
 else if(f.fav&&q)editor.shades=structuredClone(q.shades)
 editForm();return}
 case 'cat':saveCat();return
 case 'photo':extract(f);return
 case 'reviewShades':{
 let list=f.merge==='add'?[...editor.shades,...working]:working
 let seen=new Set()
 for(let a of list){
 a.code=a.code.trim()
 if(!safeCode(a.code)||seen.has(a.code))return alert('Check duplicate or invalid shade code “'+a.code+'”. Each code must be unique.')
 seen.add(a.code)
 }
 if(!list.length)return alert('Add at least one shade.')
 if(appendMode||list.length!==editor.shades.length||list.some((v,i)=>v.code!==editor.shades[i].code||!!v.off!==!!editor.shades[i].off))editor.source=false
 editor.shades=list;editForm();return}
 case 'detail':if(!Number.isInteger(+f.qty))return alert('Enter whole thaans.');dialog.close();mutate({[f.code]:+f.qty});return
 case 'bulk':if(!Number.isInteger(+f.n)||+f.n<1)return alert('Enter whole thaans above zero.');dialog.close();mutate(Object.fromEntries(Object.keys(o.qty).map(k=>[k,+f.n])));return
 case 'orderImage':{
 imageDraft.text=f.text
 const rows=photoCodes(f.text)
 if(!rows.length)return alert('Enter at least one shade number from your photo.')
 importRows(rows,'backPhoto');return}
 case 'quick':importRows(quick(f.text));return
 case 'merge':{
 let patch=f.method==='replace'?Object.fromEntries(Object.keys(o.qty).map(k=>[k,0])):{}
 for(let [k,v] of Object.entries(staged)){
 patch[k]=v+(f.method==='add'?num(o.qty[k]):0)
 if(patch[k]>99999)return alert('Quantity exceeds 99,999 for '+k)
 }
 if(f.method==='replace'&&Object.keys(o.qty).length&&!confirm('Replace the current selection with the matched shades?'))return
 dialog.close();imageDraft=null;mutate(patch);tab='Catalogue';reset();p.mode='Selected';grid();store();scrollTo(0,0);toast(Object.keys(staged).length+' shades imported');return}
 case 'cost':{let t=costValues();if(!t.length||t.percent&&t.discount>100)return alert('Check the length or discount.');Object.assign(o,t);break}
 case 'save':{
 const old=f.update&&listBy(o.id),v=structuredClone({...o,name:f.name,notes:f.notes,updated:Date.now(),id:old?old.id:uid(),cid:c.id,status:old?old.status:'Saved',received:old?old.received:{}})
 for(let k in v.received)v.received[k]=Math.min(v.received[k],num(v.qty[k]))
 if(old)Object.assign(old,v);else D.lists.unshift(v)
 Object.assign(o,{name:f.name,id:v.id,notes:f.notes});toast('List saved');break}
 case 'received':{
 let v=listBy(f.id);v.name=f.name;v.status=f.status;v.updated=Date.now()
 calc(v).items.forEach(([k],i)=>v.received[k]=num(f['r'+i]));break}
 default:return
 }
 dialog.close();render()
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-act]')
 if(button)click(button.dataset.act,button.dataset.id||'').catch(err=>{if(err.name!=='AbortError')alert(err.message)})
 if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
})
document.addEventListener('submit',e=>{e.preventDefault();submit(e.target.dataset.form,formData())})
document.addEventListener('input',e=>{
 let t=e.target
 if(t.id==='search'){p.query=t.value;grid();store();return}
 if(t.dataset.key){let a=working[+t.closest('[data-index]').dataset.index];a[t.dataset.key]=t.type==='checkbox'?t.checked:t.value;if(t.dataset.key==='hex'){delete a.tile;delete a.photo;t.parentElement.querySelector('.sw').style.cssText='background:'+a.hex}}
 if(t.dataset.pending)t.nextElementSibling.textContent=Math.max(0,+t.dataset.pending-num(t.value))+' pending'
 if(t.form?.dataset.form==='photo')guide()
 if(t.form?.dataset.form==='cost')previewCost()
 if(t.name==='compare')similar(formData().code,t.value)
})
document.addEventListener('change',e=>{
 let t=e.target
 if(t.dataset.qty){if(!t.value||!Number.isInteger(+t.value)||+t.value<0||+t.value>99999){t.value=o.qty[t.dataset.qty]||0;return}mutate({[t.dataset.qty]:+t.value})}
})
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.dataset.qty){e.preventDefault();e.target.blur()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!dialog.open&&historyUndo&&tab==='Catalogue'&&!e.target.matches('input,textarea')){e.preventDefault();click('undo','')}
})
start()
