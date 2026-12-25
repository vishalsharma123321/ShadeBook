const $icon=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||''}</svg>`
const icon=$icon
function btn(act,label,ic='',cl='',id='',title=label){return `<button type="button" class="${cl}" data-act="${act}" data-id="${esc(id)}" title="${esc(title)}" aria-label="${esc(title)}">${ic?icon(ic):''}${label?`<span>${esc(label)}</span>`:''}</button>`}
const ib=(a,i,t,id='',cl='')=>btn(a,'',i,'ib '+cl,id,t)
const input=(name,label,value='',type='text',opts='')=>`<label>${esc(label)}<input name="${name}" type="${type}" value="${esc(value)}" ${type==='number'?'min="0" step="0.01" inputmode="decimal"':''} ${opts}></label>`
const check=(name,label,on=false)=>`<label class="tick"><input type="checkbox" name="${name}" ${on?'checked':''}>${esc(label)}</label>`
const select=(name,label,arr,value)=>`<label>${esc(label)}<select name="${name}">${arr.map(z=>{let [k,l]=Array.isArray(z)?z:[z,z];return `<option value="${esc(k)}" ${k==value?'selected':''}>${esc(l)}</option>`}).join('')}</select></label>`
const line=(l,r,cl='')=>`<div class="line ${cl}"><span>${esc(l)}</span><b>${esc(r)}</b></div>`
const actions=(label,more='')=>`<div class="actions">${more}${btn('close','Cancel','','outline')}<button class="primary">${esc(label)}</button></div>`
const empty=(title,sub,ic='Bookmark')=>`<div class="center">${icon(ic,36)}<h3>${esc(title)}</h3><p>${esc(sub)}</p></div>`
function modal(title,html,form='',size=''){
 dialog.dataset.review='';dialog.className=size;dialog.innerHTML=`<div class="dtop"><h2>${esc(title)}</h2>${ib('close','X','Close')}</div><form data-form="${form}">${html}</form>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0;dialog.querySelector('[autofocus]')?.focus()
}
function nav(){
 const items=[['Catalogue','LayoutGrid'],['Orders','ShoppingBag'],['Saved lists','Bookmark'],['Suppliers','Store']]
 const n=items.map(([t,i])=>btn('tab',t,i,tab===t?'on':'',t)).join('')
 const picker=`<button class="picker" data-act="sup" aria-label="Select supplier">${icon('Store')}<span>${esc(s.name)}</span>${icon('ChevronDown',16)}</button>`
 $('#header').innerHTML=`<div class="wrap head"><button class="brand" data-act="tab" data-id="Catalogue"><img src="mark.svg" alt="">ShadeBook</button><nav>${n}</nav><div class="row">${picker}<i class="sep"></i>${ib('settings','Settings','Settings & backup')}</div></div>`
 $('#bottom').innerHTML=`<div id="mobileOrder"></div><nav>${n}${btn('settings','Settings','Settings')}</nav>`
}
function importBar(){
 return `<div class="importbar">${btn('import','Import Excel','FileSpreadsheet','outline')}${btn('imageImport','Import image','ImagePlus','outline')}${btn('quick','Quick add','Plus','primary')}</div>`
}
function catalogue(){
 if(!c)return `<div class="pagehead"><h1>${esc(s.name)}</h1>${btn('newCat','Add catalogue','Plus','primary',s.id)}</div>${empty('No catalogues yet','Start with a supplier shade chart.','SwatchBook')}<div class="importbar firstImport">${btn('newExcel','Import Excel','FileSpreadsheet','outline',s.id)}${btn('newImage','Import image','ImagePlus','outline',s.id)}</div>`
 return `<div class="pagehead withImport"><div class="row title"><button data-act="cats" aria-label="Select catalogue"><h1>${esc(c.name)}</h1>${icon('ChevronDown',23)}</button><span class="badge">${c.shades.filter(v=>!v.off).length} shades</span></div>${importBar()}</div>
 <div class="workspace"><section class="browse"><div class="toolbar"><div class="search">${icon('Search',20)}<input id="search" aria-label="Search shades" placeholder="Search shade number or colour" value="${esc(p.query)}">${ib('clearSearch','X','Clear search')}</div>${btn('filter','Filters','SlidersHorizontal','outline drop'+(p.tone!=='Any'||p.mode!=='Catalogue'||p.sort!=='Chart order'?' active':''))}${btn('display','Display','LayoutGrid','outline drop')}</div>
 <div id="families"></div><div id="grid"></div></section><aside id="order"></aside></div>`
}
function swatch(a,extra='',photo=false){
 let style=`background-color:${a.hex};`
 if((p.texture||photo)&&!a.off){
 if(a.tile!=null)style+=`background-image:url(${photo?'photos':'cloth'}.webp);background-size:1300% 2700%;background-position:${a.tile%13/12*100}% ${Math.floor(a.tile/13)/26*100}%`
 else if(a.photo)style+=`background-image:url(${a.photo});background-size:cover;background-position:center;`
 }
 return `<div class="sw ${extra}" style="${style}"></div>`
}
function step(k,v,cl=''){
 return `<div class="step ${cl}">${ib('minus','Minus','Decrease '+k,k)}<input data-qty="${esc(k)}" aria-label="Thaans for ${esc(k)}" type="number" min="0" max="99999" step="1" inputmode="numeric" value="${v}">${ib('plus','Plus','Increase '+k,k)}</div>`
}
function card(a){
 const k=a.code,v=o.qty[k]||0,sel=!!v,fav=a.fav,tag=esc(k)
 return `<div class="card ${sel?'picked':''} ${a.off?'missing':''}">
 ${a.off?`<div class="na">${icon('Minus')}<small>Unavailable</small></div>`:`<button class="sample" data-act="pick" data-id="${tag}" aria-label="Select shade ${tag}" aria-pressed="${sel}">${swatch(a)}${sel?`<i class="dotcheck">${icon('Check',15)}</i>`:''}</button>
 ${ib('fav','Heart',fav?'Remove favourite':'Add to favourites',k,'fav '+(fav?'liked':''))}`}
 <div class="caption">${a.off?`<b>${tag}</b>`:`<button class="code" data-act="detail" data-id="${tag}" title="View shade ${tag}">${tag}</button>${sel?`<button data-act="editQty" data-id="${tag}" class="pill">×${v}</button>`:ib('plus','Plus','Add '+k,k,'add')}`}</div>
 ${p.names&&!a.off?`<small>${esc(a.name||describe(a).family)}</small>`:''}${(sel||p.controls)&&!a.off?step(k,v,'mini'):''}</div>`
}
function grid(){
 if(!$('#grid'))return
 const f=p.family
 $('#families').innerHTML=`<div class="familybar"><div class="dots"><button data-act="family" class="all ${!f?'on':''}">All</button>${Object.entries(families).map(([family,col])=>`<button data-act="family" aria-label="${family}" data-id="${family}" title="${family}" style="--col:${col}" class="circle ${family===f?'on':''}"></button>`).join('')}</div><div class="views">${ib('faves','Heart','Favourites','','plain '+(p.mode==='Favourites'?'liked':''))}<i class="sep"></i>${btn('selected','Selected'+(calc(o).items.length?' ('+calc(o).items.length+')':''),p.mode==='Selected'?'CircleCheck':'CheckCheck','plain '+(p.mode==='Selected'?'accent':''))}</div></div>`
 const query=p.query.trim().toLowerCase()
 let arr=c.shades.filter(a=>{
 const {v,family}=describe(a)
 if(a.off&&!p.gaps&&p.mode!=='Unavailable'&&!query)return false
 if((f||p.tone!=='Any')&&a.off)return false
 if(f&&family!==f||p.tone==='Dark'&&v>=128||p.tone==='Light'&&v<128)return false
 if(!(a.code+' '+(a.off?'unavailable':(a.name||'')+' '+family)).toLowerCase().includes(query))return false
 return ({Selected:!!o.qty[a.code],Unselected:!a.off&&!o.qty[a.code],Favourites:a.fav===true,Available:!a.off,Unavailable:!!a.off,Recent:o.recent.includes(a.code)})[p.mode]??true
 })
 if(p.mode==='Recent')arr.sort((a,b)=>o.recent.indexOf(a.code)-o.recent.indexOf(b.code))
 else if(p.sort==='Shade number')arr.sort((a,b)=>a.code.localeCompare(b.code,undefined,{numeric:true}))
 else if(p.sort==='Highest quantity')arr.sort((a,b)=>num(o.qty[b.code])-num(o.qty[a.code]))
 else if(p.sort==='Light to dark')arr.sort((a,b)=>describe(b).v-describe(a).v)
 const auto=small()?p.mobile:p.columns, parent=$('#grid'),width=parent.clientWidth||800
 const stop=Math.min(7,Math.max(2,Math.floor((width+12)/117)))
 const col=auto||(small()?3:stop)
 const active=query||f||p.tone!=='Any'||p.mode!=='Catalogue'||p.sort!=='Chart order'
 let body=active?`<div class="line filterline"><span>${esc([p.mode!=='Catalogue'?p.mode:'',f,p.tone==='Any'?'':p.tone,arr.length+' results'].filter(Boolean).join(' · '))}</span>${btn('reset','Reset','X','link')}</div>`:''
 function block(list,count=col){
 const w=width/count
 return `<div class="tiles ${w<104?'narrow':''} ${w<77?'tiny':''} ${p.density==='Compact'?'compact':p.density==='Large'?'large':''}" style="--cols:${count}">${list.map(card).join('')}</div>`
 }
 if(!arr.length)body+=empty('No matching shades','Try another number or change your filters.','Search')
 else if(p.mode==='Colour family'){
 for(const key of [...Object.keys(families),'Unavailable']){
 let group=arr.filter(a=>(a.off?'Unavailable':describe(a).family)===key)
 if(group.length)body+=`<h3 class="group">${key} · ${group.length}</h3>`+block(group)
 }
 }else if(!active&&c.source){
 for(let [i,[from,to]] of [[101,205],[206,311],[312,418],[419,501]].entries()){
 const ranges=[[101,116,131,146,161,176,191],[206,222,237,252,267,282,297],[312,327,342,357,374,389,404],[419,434,449,462,475,489]][i]
 const part=arr.filter(a=>+a.code>=from&&+a.code<=to)
 const cols=ranges.map((start,j)=>part.filter(a=>!a.off&&+a.code>=start&&+a.code<(ranges[j+1]||to+1)))
 const ordered=Array.from({length:Math.max(...cols.map(v=>v.length))},(_,row)=>cols.map(z=>z[row])).flat().filter(Boolean)
 body+=(i?`<h3 class="group">${from}–${to}</h3>`:'')+block(ordered,(!auto&&stop===7&&!small())?ranges.length:col)
 if(p.gaps)body+=block(part.filter(a=>a.off),col)
 }
 let extra=arr.filter(a=>!(+a.code>=101&&+a.code<=501));if(extra.length)body+=block(extra)
 }else body+=block(arr)
 parent.innerHTML=body
}
function bagArt(){return `<svg width="130" height="108" viewBox="0 0 144 120" aria-hidden="true"><ellipse cx="72" cy="106" rx="51" ry="5" fill="#9380e0" opacity=".12"/><g stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><g stroke="#c3b9f6" fill="none"><path d="M18 42h10m-5-5v10m91-21h13m-6.5-7v14M119 81h8m-4-4v8"/><circle cx="35" cy="18" r="2"/><circle cx="130" cy="58" r="2"/></g><g transform="rotate(-26 64 82)"><rect x="48" y="18" width="32" height="67" rx="4" fill="#ffad9e" stroke="#de827e"/><path d="M49 35h30" stroke="#fff"/></g><g transform="rotate(13 73 80)"><rect x="58" y="13" width="31" height="71" rx="4" fill="#a99beb" stroke="#8270d1"/><path d="M59 30h29" stroke="white"/></g><g transform="rotate(35 79 82)"><rect x="67" y="19" width="27" height="59" rx="4" fill="#7dd4c2" stroke="#54ad9b"/><path d="M68 37h25" stroke="white"/></g><path d="M39 49h66l6 49-6 6H39z" fill="#c9bcff" stroke="#9480de"/><path d="M39 49h56l5 55H33Z" fill="#eeeaff" stroke="#9480de"/><path d="M52 62c0 26 30 26 30 0" stroke="#8472ca" stroke-width="3" fill="none"/><circle cx="52" cy="62" r="2.5" fill="#8472ca"/><circle cx="82" cy="62" r="2.5" fill="#8472ca"/></g></svg>`}
function orderContent(){
 const a=calc(o)
 return `<div class="ohead"><h2>${icon('ShoppingBag',21)} Current order</h2>${a.count?ib('more','Ellipsis','Order options'):`<span class="badge">0 shades</span>`}</div>
 <div class="orderitems">${a.count?a.items.map(([key,v])=>`<div class="orderitem"><button type="button" data-act="detail" data-id="${esc(key)}">${swatch(shade(key))}<b>${esc(key)}</b></button>${step(key,v)}${ib('remove','X','Remove '+key,key,'plain')}</div>`).join(''):`<div class="blank">${bagArt()}<h3>No shades selected</h3><p>Tap a shade to add it to your order.</p></div>`}</div>
 <div class="bill">${a.count?line('Selected shades',a.items.length):''}${line('Total thaans',a.count)}${p.metres?line('Total metres',a.m+' m'):''}
 ${line('Price per metre',money(o.price))}
 <button type="button" class="cost" data-act="cost">${icon('SlidersHorizontal',16)}Transport & GST ${icon('ChevronRight',15)}</button>
 ${line('Total',money(a.total),'sum')}
 <div class="fees">${o.inclusive?'GST included':'GST extra · '+o.tax+'%'}${o.transport?' · Transport '+money(o.transport):''}</div>
 <div class="row endactions">${ib('save','Bookmark','Save list','','outline')}${btn('share','Share order','Share2','primary grow')}</div></div>`
}
function order(){
 if(!c||!$('#order'))return
 let q=$('#order .orderitems')?.scrollTop||0
 $('#order').innerHTML=orderContent();$('#order .orderitems').scrollTop=q
 const a=calc(o)
 $('#mobileOrder').innerHTML=`<button class="mobilebar" data-act="review">${icon('ShoppingBag')}<span>${a.count?'View order · '+a.count+' thaans':'Current order'}</span><b>${money(a.total)}</b></button>`
 if(dialog.open&&dialog.dataset.review==='yes')review()
}
function review(){modal('Order details',orderContent(),'','review');dialog.dataset.review='yes'}
function render(only=false){
 document.body.classList.toggle('dark',p.dark)
 if(!only||tab!=='Catalogue'){nav();$('#app').innerHTML=tab==='Catalogue'?catalogue():pages()}
 if(tab==='Catalogue'){grid();order()}
 store()
}
function picker(type){
 const sup=type==='sup'
 modal(sup?'Select supplier':'Select catalogue',`<div class="choices">${(sup?D.suppliers:ofSup(s.id)).map(a=>`<button type="button" data-act="${sup?'goSup':'goCat'}" data-id="${a.id}">${icon(sup?'Store':'SwatchBook')}<div><b>${esc(a.name)}</b><small>${sup?ofSup(a.id).length+' catalogues':esc(a.brand)+' · '+money(a.price)+'/m'}</small></div>${(sup?s.id:c?.id)===a.id?icon('Check'):''}</button>`).join('')}</div>${btn(sup?'newSup':'newCat',sup?'Add supplier':'Add catalogue','Plus','outline full',sup?'':s.id)}
`)
}
function settings(type){
 if(type==='filter')modal('Filter shades',`<div class="fields">${select('mode','View',['Catalogue','Colour family','Selected','Unselected','Favourites','Recent','Available','Unavailable'],p.mode)}${select('family','Colour family',[['','All colours'],...Object.keys(families)],p.family)}${select('tone','Brightness',['Any','Light','Dark'],p.tone)}${select('sort','Sort by',['Chart order','Shade number','Light to dark','Highest quantity'],p.sort)}</div>${actions('Apply filters',btn('reset','Reset','','link'))}`,'filter')
 else if(type==='display')modal('Display',`<div class="fields">${select('columns','Desktop columns',[[0,'Auto'],...Array.from({length:11},(_,i)=>i+2)],p.columns)}${select('mobile','Phone columns',[[0,'Auto'],2,3,4,5,6],p.mobile)}${select('density','Swatch size',['Compact','Regular','Large'],p.density)}${select('texture','Appearance',[['yes','Fabric texture'],['no','Solid colour']],p.texture?'yes':'no')}</div><div class="checks">${check('gaps','Show unavailable shades',p.gaps)}${check('names','Show colour names',p.names)}${check('controls','Always show quantity buttons',p.controls)}${check('metres','Show metres alongside thaans',p.metres)}${check('dark','Dark mode',p.dark)}</div>${actions('Save display')}`,'display')
 else modal('Settings & backup',`<div class="choices">${btn('display','Display settings','LayoutGrid')}${btn('backup','Export full backup','Download')}${btn('restore','Restore from backup','Upload')}${installPrompt?btn('install','Install ShadeBook','Smartphone'):''}</div><p>Your data stays in this browser. Export a full backup before clearing browser data or changing devices. Restore it in ShadeBook on the other device to transfer your suppliers, charts, saved lists, orders and preferences.</p><h3>Offline access</h3><p id="offline">Checking offline availability…</p><p>Fabric colours can vary with light and screen settings. Check the supplier’s shade card before ordering.</p>`)
 if(type==='settings'&&$('#offline')){
 $('#offline').textContent='Connect to the internet to finish the first load. Your browser may restrict offline access.'
 navigator.serviceWorker?.ready.then(()=>{if($('#offline'))$('#offline').textContent='Offline files are ready in this browser. Use Install app or Add to Home Screen in your browser menu for quick access.'})
 }
}
