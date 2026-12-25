const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const uid=()=>crypto.randomUUID(), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const num=x=>Number(x)||0,round=x=>Math.round((x+1e-9)*100)/100, money=x=>'₹'+round(x).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
const families={Red:'#ec444f',Orange:'#ff8a36',Yellow:'#fac934',Green:'#35b467',Teal:'#23b7b1',Blue:'#3f83ef',Purple:'#8854d9',Pink:'#f067aa',Brown:'#925936',Beige:'#e4c7a1',White:'#fff',Grey:'#989da9',Black:'#20212b'}
const rgb=h=>h.slice(1).match(/../g).map(t=>parseInt(t,16))
function describe(s){
 const [r,g,b]=rgb(s.hex),m=Math.max(r,g,b),l=Math.min(r,g,b),d=m-l,v=(m+l)/2
 const h=!d?0:((m===r?(g-b)/d:m===g?(b-r)/d+2:(r-g)/d+4)*60+360)%360
 const family=m<40||m<58&&d<15?'Black':d<22&&m>=202?'White':d<25?'Grey':h<14||h>345?v>150?'Pink':'Red':h<48&&m<178?'Brown':h<58&&l>105?'Beige':h<42?'Orange':h<69?'Yellow':h<164?'Green':h<188?'Teal':h<248?'Blue':h<305?'Purple':'Pink'
 return {family,v,h}
}
const dist=(a,b)=>rgb(a.hex).reduce((n,v,i)=>n+(v-rgb(b.hex)[i])**2*[.3,.59,.11][i],0)
function initial(){
 const shades=Array.from({length:401},(_,i)=>structuredClone(original.find(t=>t.code==i+101))||{code:String(i+101),off:true,hex:'#dddddd'})
 return {version:1,suppliers:[{id:'first',name:'Supplier A',phone:'',location:'',notes:''}],cats:[{id:'terry',sid:'first',name:'Terry Rubia',brand:'',price:23.5,length:20,width:'',breadth:'',tax:0,inclusive:true,shades,source:true}],active:'terry',sid:'first',orders:{},lists:[],prefs:{columns:0,mobile:0,texture:true,gaps:true,metres:false,dark:false,density:'Regular',names:false,controls:false,mode:'Catalogue',family:'',tone:'Any',sort:'Chart order',query:''},compare:[]}
}
let db,D,c,s,p,o,tab='Catalogue',dialog=$('#modal'),draft=null,swap=null,historyUndo=null,sharedId=null,staged=null,editor=null,noticeTimer,oldRevision
const small=()=>matchMedia('(max-width:760px)').matches
const byCat=id=>D.cats.find(q=>q.id===id),bySup=id=>D.suppliers.find(q=>q.id===id)
const ofSup=id=>D.cats.filter(q=>q.sid===id)
const shade=id=>c?.shades.find(q=>q.code===id)
function bind(){
 p=D.prefs;s=bySup(D.sid);c=byCat(D.active);o=c?(D.orders[c.id]??=fresh(c)):null
}
function fresh(q){return {qty:{},recent:[],price:q.price,length:q.length,tax:q.tax,inclusive:q.inclusive,transport:0,other:0,discount:0,percent:false,sell:0,notes:'',received:{},name:'',status:'Draft',updated:Date.now()}}
function calc(t){
 const items=Object.entries(t.qty).filter(a=>a[1]>0), count=items.reduce((v,[k,q])=>v+q,0),m=round(count*t.length),base=round(t.price*m),discount=Math.min(base,round(t.percent?base*t.discount/100:t.discount)),net=round(base-discount),tax=round(net*t.tax/(t.inclusive?100+num(t.tax):100)),total=round(net+(t.inclusive?0:tax)+num(t.transport)+num(t.other))
 return {items,count,m,base,discount,tax,total,profit:round(m*t.sell-total)}
}
function toast(msg){$('#toast').textContent=msg;$('#toast').className='visible';clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#toast').className='',3600)}
function store(){
 try{
 if(!db){localStorage.setItem('shadebook-v1',JSON.stringify(D));return}
 const tx=db.transaction('book','readwrite')
 tx.objectStore('book').put(D,'main')
 tx.onabort=()=>alert('Unable to save. Export a backup before closing ShadeBook.')
 }catch(e){alert('Browser storage unavailable. Please export a backup before closing.')}
}
async function start(){
 try{
 db=await new Promise((res,rej)=>{const r=indexedDB.open('shadebook',1);r.onupgradeneeded=()=>r.result.createObjectStore('book');r.onsuccess=()=>res(r.result);r.onerror=rej})
 D=await new Promise((res,rej)=>{const r=db.transaction('book').objectStore('book').get('main');r.onsuccess=()=>res(r.result);r.onerror=rej})
 }catch(e){db=null;try{D=JSON.parse(localStorage.getItem('shadebook-v1'))}catch{}}
 D??=initial();bind();render()
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
function setCat(id,sid){D.active=id||'';D.sid=sid||byCat(id).sid;bind();p.query=p.family='';p.mode='Catalogue';p.tone='Any';historyUndo=null;tab='Catalogue';dialog.close();render();scrollTo(0,0)}
function mutate(values){
 historyUndo={qty:{...o.qty},recent:[...o.recent]}
 for(let [key,v] of Object.entries(values)){
 if(!shade(key)||shade(key).off)continue
 if(v>0){o.qty[key]=Math.min(99999,Math.round(v));o.recent=[key,...o.recent.filter(i=>i!==key)]}
 else delete o.qty[key]
 }
 o.updated=Date.now();render(true)
}
const safeCode=x=>typeof x==='string'&&/^[\p{L}\d][\p{L}\d ._/-]{0,29}$/u.test(x)&&!(x in Object.prototype)
function validState(d){
 const id=x=>typeof x==='string'&&/^[a-zA-Z0-9-]+$/.test(x)&&!(x in Object.prototype)
 const unique=a=>new Set(a).size===a.length
 const validQty=x=>x&&Object.entries(x).every(([k,v])=>safeCode(k)&&Number.isInteger(v)&&v>=0&&v<=99999)
 const validOrder=(x,cat)=>cat&&Object.keys(x.qty).every(k=>cat.shades.some(a=>a.code===k&&!a.off))&&validQty(x.qty)&&validQty(x.received)&&Array.isArray(x.recent)&&[x.price,x.tax,x.transport,x.other,x.discount,x.sell].every(k=>Number.isFinite(k)&&k>=0)&&x.length>0&&Number.isFinite(x.length)
 try{
 return d.version===1&&d.suppliers.some(v=>v.id===d.sid)&&d.suppliers.every(v=>id(v.id)&&typeof v.name==='string')&&unique(d.suppliers.map(v=>v.id))&&(!d.active||d.cats.some(v=>v.id===d.active&&v.sid===d.sid))&&d.cats.every(v=>id(v.id)&&d.suppliers.some(w=>w.id===v.sid)&&typeof v.name==='string'&&v.length>0&&typeof v.length==='number'&&Number.isFinite(v.tax)&&typeof v.inclusive==='boolean'&&Number.isFinite(v.price)&&v.price>=0&&v.shades.length&&unique(v.shades.map(a=>a.code))&&v.shades.every(a=>safeCode(a.code)&&/^#[0-9a-f]{6}$/i.test(a.hex)&&(a.tile==null||Number.isInteger(a.tile)&&a.tile>=0&&a.tile<351)&&(!a.photo||/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(a.photo))))&&unique(d.cats.map(v=>v.id))&&d.lists.every(v=>validOrder(v,d.cats.find(q=>q.id===v.cid))&&id(v.id)&&d.cats.some(u=>u.id===v.cid))&&Object.entries(d.orders).every(([k,v])=>d.cats.some(u=>u.id===k)&&validOrder(v,d.cats.find(q=>q.id===k)))&&Array.isArray(d.compare)&&typeof d.prefs.query==='string'&&typeof d.prefs.mode==='string'&&[d.prefs.columns,d.prefs.mobile].every(i=>Number.isInteger(i)&&i>=0&&i<=12)
 }catch{return false}
}
