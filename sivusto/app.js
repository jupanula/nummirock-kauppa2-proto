'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v).toLocaleString('fi-FI',{style:'currency',currency:'EUR'});
const local=t=>typeof t==='string'?t:t?.fi||t?.en||'';
const plain=t=>{const doc=new DOMParser().parseFromString(local(t).replace(/<br\s*\/?\s*>|<\/p>/gi,' '),'text/html');doc.body.querySelectorAll('a').forEach(a=>a.remove());return (doc.body.textContent||'').replace(/\s+\./g,'.').trim();};
const slugTicket='nummirock-2027',slugMerch='nummirock-shop';
const imageFallback={'48384':'assets/48384.png','48612':'assets/48612.png','48610':'assets/48610.png','48611':'assets/hoodie-reference.png','48613':'assets/hoodie-reference.png'};
let records={},states={},diagnostics=false,products=[],shopPromise=null,shopReady=false,lastShop='tickets',pendingRoute='merch';
let returnFocus,returnFocusKey,nativeReturnFocus,nativeReturnKey,renderFocusKey,fragmentLocated=false;
const selectedMerch=new Map(),selectedQuantities=new Map();
let snapshotDate='2026-12-05';
const catalogueRequests=new Map();
let availabilityTimer=null,availabilityDue=false,lastCatalogueCart=null;
const CATALOGUE_RETURN_AGE=60000;
const cartFeedback=new Map(),addButtonStates=new Map();
const liveCart=window.NummirockCart;
const relevant=document.body.dataset.page==='lisapalvelut'?[]:document.body.dataset.page==='liput'?[slugTicket]:[slugMerch];
const safeImage=u=>{if(typeof u!=='string'||!u.trim())return '';try{const url=new URL(u,location.href);return ['https:','http:'].includes(url.protocol)?url.href:'';}catch{return '';}};
function available(p){const now=Date.now();return p.is_visible!==false&&p.is_available!==false&&!p.sold_out&&(!p.available_from||Date.parse(p.available_from)<=now)&&(!p.available_to||Date.parse(p.available_to)>now);}
function validRows(rows){return Array.isArray(rows)&&rows.every(p=>p&&Number.isFinite(Number(p.product_category_id))&&typeof p.name==='string'&&Array.isArray(p.variants)&&p.variants.every(v=>Number.isFinite(Number(v.price))));}
function normalize(p,slug){
 const variants=p.variants,prices=variants.map(v=>Number(v.price)),result={id:String(p.product_category_id),kind:slug===slugTicket?'ticket':'merch',name:local(p.display_name)||p.name,description:plain(p.translated_description)||plain(p.description),price:prices.length?Math.min(...prices):null,image:safeImage(p.image||variants.find(v=>v.image)?.image)||imageFallback[p.product_category_id]||'',isAvailable:available(p),raw:p,source:slug};
 // Calendar, seat and registration products need Liveto's own selection flow.
 // Merchandise participant/delivery details are collected in Liveto checkout.
 if(((result.kind==='ticket'&&p.product_type==='ticket'&&!p.receiver_info)||(result.kind==='merch'&&p.product_type==='merchandise'))&&!p.is_seat&&!p.use_timespans&&!p.timespan_info&&!p.is_signup){
  const min=Math.max(1,Number(p.min_order_quantity)||1),max=Number(p.max_order_quantity);
  result.options=variants.filter(v=>Number.isInteger(Number(v.id))&&Number(v.id)>0&&!(v.series_cards?.length)).map(v=>({id:String(v.id),categoryId:result.id,name:local(v.display_name)||v.name||result.name,price:Number(v.price),available:result.isAvailable,soldOut:!!p.sold_out,min,max:Number.isInteger(max)&&max>=min?max:null}));
  if(!result.options.length)delete result.options;
  result.singleOption=result.options?.length===1;
  result.range=prices.some(v=>v!==result.price);
 }
 return result;
}
function buildProducts(){
 const all=Object.entries(records).flatMap(([slug,rows])=>rows.filter(p=>p.is_visible!==false&&String(p.product_category_id)!=='48663').map(p=>normalize(p,slug)));
 const groups=new Map(),output=[];
 for(const p of all){
  const sub=p.raw.subcategory;
  if(p.kind!=='merch'||p.raw.product_type!=='merchandise'||!sub?.slug){output.push(p);continue;}
  const key=p.source+':'+sub.slug;
  let group=groups.get(key);
  if(!group){group={...p,id:'group:'+key,groupSlug:sub.slug,name:local(sub.display_name)||sub.name||p.name,description:plain(sub.description)||p.description,members:[],options:[],singleOption:false};groups.set(key,group);output.push(group);}
  group.members.push(p.raw);
  for(const v of p.raw.variants){
   if(!Number.isInteger(Number(v.id))||Number(v.id)<=0)continue;
   const min=Math.max(1,Number(p.raw.min_order_quantity)||1),max=Number(p.raw.max_order_quantity);
   group.options.push({id:String(v.id),categoryId:p.id,name:local(v.display_name)||v.name||p.name,price:Number(v.price),available:p.isAvailable,soldOut:!!p.raw.sold_out,min,max:Number.isInteger(max)&&max>=min?max:null});
  }
  if(!group.image&&p.image)group.image=p.image;
 }
 const sizes=['XXS','XS','S','M','L','XL','XXL','2XL','3XL','4XL','5XL'];
 for(const g of groups.values()){
  g.options.sort((a,b)=>{const ai=sizes.indexOf(a.name.toUpperCase()),bi=sizes.indexOf(b.name.toUpperCase());return ai>=0&&bi>=0?ai-bi:a.name.localeCompare(b.name,'fi',{numeric:true});});
  const prices=g.options.map(o=>o.price);g.price=prices.length?Math.min(...prices):null;g.range=prices.some(v=>v!==g.price);g.isAvailable=g.options.some(o=>o.available);
 }
 // Existing catalogue has two legacy model categories without individually stocked sizes.
 const uni=output.find(p=>p.id==='48611'),lady=output.find(p=>p.id==='48613');
 if(uni)delete uni.options;if(lady)delete lady.options;
 if(uni&&lady){uni.name='Nummirock 2027 – Huppari';uni.description='Musta vetoketjullinen korkeakauluksinen huppari. Unisex ja Ladyfit.';uni.image='assets/hoodie-reference.png';uni.models=[uni.raw,lady.raw].map(p=>({name:p.variants.map(v=>local(v.display_name)||v.name).join(', '),available:available(p),price:Math.min(...p.variants.map(v=>Number(v.price)))}));uni.price=Math.min(...uni.models.map(m=>m.price));uni.isAvailable=uni.models.some(m=>m.available);uni.rawRelated=lady.raw;uni.range=uni.models.some(m=>m.price!==uni.price);return output.filter(p=>p.id!==lady.id);}
 return output;
}
function choiceFor(p){
 const previous=selectedMerch.get(p.id),option=p.options?.find(o=>o.id===(previous?.id||(p.singleOption?p.options[0]?.id:null))&&o.available);
 if(!option){selectedMerch.delete(p.id);return null;}
 const quantity=Math.max(option.min,Math.min(Math.min(10,option.max??10),Math.trunc(Number(previous?.quantity??selectedQuantities.get(p.id))||option.min)));
 const choice={id:option.id,quantity};selectedMerch.set(p.id,choice);return {...choice,option};
}
function choiceMessage(p,choice){return choice?`Valittu: ${choice.option.name}, ${choice.quantity} kpl.`:p.kind==='ticket'?'Valitse lipputyyppi ja kappalemäärä.':p.groupSlug?'Valitse koko ja kappalemäärä lisätäksesi tuotteen koriin.':'Valitse tuotevaihtoehto ja kappalemäärä.';}
// Keep the activated button focusable while an asynchronous addition completes.
// aria-disabled blocks repeat activation via submitMerch's guards without losing focus.
function addButton(p,choice,keepFocus=false){
 keepFocus=keepFocus||(renderFocusKey?.id===p.id&&renderFocusKey.type==='add');
 const state=liveCart.getState(),phase=addButtonStates.get(p.id),busy=phase==='adding',success=phase==='success';
 const disabled=!choice||state.busy||busy||success||[...addButtonStates.values()].includes('adding')||!states[p.source]?.live;
 const label=busy?'<span class="spinner" aria-hidden="true"></span> Lisätään…':success?'✓ Lisätty koriin':'Lisää koriin';
 return `<button class="button merch-add ${success?'is-success':''}" data-cart-add="${esc(p.id)}" ${disabled&&!keepFocus?'disabled':''} aria-disabled="${disabled}" aria-busy="${busy}">${label}</button>`;
}
function focusKey(element=document.activeElement){
 const group=element?.closest?.('[data-merch-group]');
 const article=element?.closest?.('[data-product-id]');
 if(group)return {id:group.dataset.merchGroup,type:element.matches('[data-merch-size]')?'size':element.matches('[data-merch-quantity]')?'quantity':element.matches('[data-cart-add]')?'add':'group'};
 if(article&&element.matches('[data-image]'))return {id:article.dataset.productId,type:'image'};
 return null;
}
function focusTarget(key){
 if(!key)return null;
 if(key.type==='image')return [...document.querySelectorAll('[data-product-id]')].find(e=>e.dataset.productId===key.id)?.querySelector('[data-image]');
 const group=[...document.querySelectorAll('[data-merch-group]')].find(e=>e.dataset.merchGroup===key.id);
 if(!group)return null;
 const selector={size:'[data-merch-size]',quantity:'[data-merch-quantity]',add:'[data-cart-add]'}[key.type];
 const control=selector&&group.querySelector(selector);
 if(control&&!control.disabled)return control;
 return [...group.querySelectorAll('select')].find(e=>!e.disabled&&!e.closest('[hidden]'))||group;
}
function restoreProductFocus(key){focusTarget(key)?.focus({preventScroll:true});}
function announce(text){const el=$('#shop-announcement');if(el)el.textContent=text;}
function rememberNativeFocus(){nativeReturnFocus=document.activeElement;nativeReturnKey=focusKey();}
function restoreNativeFocus(focusAtClose){
 const current=document.activeElement;
 // A delayed cart read must not steal focus after the user resumes browsing.
 if(current!==focusAtClose&&current!==document.body&&!current?.closest?.('#liveto-embed-container'))return;
 const target=liveCart.getState().active?document.querySelector('[data-cart-open]'):focusTarget(nativeReturnKey);
 (target||(nativeReturnFocus?.isConnected&&!nativeReturnFocus.closest('[hidden]')?nativeReturnFocus:$('#main-content')))?.focus({preventScroll:true});
}

function quantityOptions(choice,quantity=1){
 return Array.from({length:10},(_,i)=>{const n=i+1;return `<option value="${n}" ${n===quantity?'selected':''} ${choice&&(n<choice.option.min||n>(choice.option.max??10))?'disabled':''}>${n} kpl</option>`;}).join('');
}
function merchandiseChoices(p){
 const choice=choiceFor(p);
 return `<div class="merch-selection" data-merch-group="${esc(p.id)}" role="group" aria-label="${esc(p.name)}" tabindex="-1">${!p.isAvailable?`<p class="fine" role="status">${p.options.every(o=>o.soldOut)?'Loppuunmyyty':'Ei nyt myynnissä'}</p>`:''}<div class="merch-dropdowns"><label class="option-label" ${p.singleOption?'hidden':''}>Vaihtoehto<select data-merch-size="${esc(p.id)}"><option value="" ${!choice?'selected':''}>Valitse</option>${p.options.map(o=>`<option value="${esc(o.id)}" ${choice?.id===o.id?'selected':''} ${!o.available?'disabled':''}>${esc(o.name)}${!o.available?' – '+(o.soldOut?'Loppuunmyyty':'Ei nyt myynnissä'):''}</option>`).join('')}</select></label><label class="quantity-label">Määrä<select data-merch-quantity="${esc(p.id)}">${quantityOptions(choice,choice?.quantity??selectedQuantities.get(p.id)??1)}</select></label></div>${addButton(p,choice)}<p class="add-feedback ${esc(cartFeedback.get(p.id)?.kind||'')}">${esc(cartFeedback.get(p.id)?.text||'')}</p></div>`;
}
function updateMerchChoice(id){
 const p=products.find(p=>p.id===id);if(!p)return;
 const choice=choiceFor(p);
 document.querySelectorAll('[data-merch-group]').forEach(el=>{if(el.dataset.merchGroup!==id)return;
  const variant=el.querySelector('[data-merch-size]');variant.value=choice?.id??'';variant.disabled=liveCart.getState().busy;
  const q=el.querySelector('[data-merch-quantity]');q.disabled=liveCart.getState().busy;const options=quantityOptions(choice,choice?.quantity??selectedQuantities.get(id)??1);if(q.dataset.options!==options){q.innerHTML=options;q.dataset.options=options;}
  const old=el.querySelector('[data-cart-add]'),focused=document.activeElement===old;
  const template=document.createElement('template');template.innerHTML=addButton(p,choice,focused);
  const next=template.content.firstElementChild;
  for(const name of ['class','aria-disabled','aria-busy'])old.setAttribute(name,next.getAttribute(name));
  old.disabled=next.disabled;if(old.innerHTML!==next.innerHTML)old.innerHTML=next.innerHTML;
  const feedback=cartFeedback.get(p.id),line=el.querySelector('.add-feedback');line.textContent=feedback?.text||'';line.className='add-feedback '+(feedback?.kind||'');
  const priceLabel=(el.closest('article')||el.parentElement).querySelector('.price');if(priceLabel)priceLabel.textContent=choice?money(choice.option.price):price(p);
 });
}

// Landing pages refer to sellable variant IDs configured once in liveto-config.js.
// A category may later gain a subcategory: matching the option ID survives grouping.
// Removed/recreated products intentionally fail closed until the configured ID is updated.
function featuredProduct(key){
 const id=Number(window.NummirockLivetoConfig?.featuredProductIds?.[key]);
 if(!Number.isInteger(id)||id<=0)return null;
 const source=products.find(p=>p.source===slugMerch&&p.options?.some(o=>Number(o.id)===id));
 if(!source)return null;
 const option=source.options.find(o=>Number(o.id)===id);
 return {...source,id:'featured:'+id,options:[option],singleOption:true,price:option.price,range:false,isAvailable:option.available};
}
function valcoDetailsLink(p){
 if(p.source!==slugMerch)return '';
 const ids=window.NummirockLivetoConfig?.featuredProductIds||{};
 const key=Object.keys(ids).find(key=>p.options?.some(o=>Number(o.id)===Number(ids[key])));
 const anchor={valcoHeadphones:'kuulokkeet',valcoSpeaker:'kaiutin'}[key];
 return anchor?`<p><a href="valco.html#${anchor}">Ominaisuudet ja tuotetiedot</a></p>`:'';
}
function price(p){return p.price===null?'':`${p.range?'Alkaen ':''}${money(p.price)}`;}
function selection(p){if(p.options)return merchandiseChoices(p);return `<button class="button" data-select="${p.id}" ${!p.isAvailable?'disabled':''}>${p.isAvailable?'Valitse <span aria-hidden="true">→</span>':p.raw.sold_out?'Loppuunmyyty':'Ei nyt myynnissä'}</button>`;}
function debug(p){return `<aside class="api-info" ${diagnostics?'':'hidden'}><p>Liveto-kategoria ${esc(p.id)} · ${esc(states[p.source]?.label||'')}</p><details><summary>API-tiedot</summary><pre>${esc(JSON.stringify({category:p.members||p.raw,related:p.rawRelated},null,2))}</pre></details></aside>`;}
// A single product renderer for every list. The parent chooses rows/columns;
// product type only decides supported purchase controls, never card markup.
function listItem(p){
 const choice=p.options&&choiceFor(p);
 return `<article class="list-item" data-product-id="${esc(p.id)}" ${p.groupSlug?`id="tuote-${esc(p.groupSlug)}"`:''}>${p.image?`<button class="image-button list-item__image" data-image="${esc(p.image)}" aria-label="Suurenna kuva: ${esc(p.name)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></button>`:''}<div class="list-item__body"><header class="list-item__header"><h3>${esc(p.name)}</h3><span class="price">${choice?money(choice.option.price):price(p)}</span></header>${p.description?`<p class="description list-item__description">${esc(p.description)}</p>`:''}${p.models?`<div class="sizes">${p.models.map(m=>`<p>${esc(m.name)}${!m.available?' · Ei nyt myynnissä':''}</p>`).join('')}<p class="fine">Kokokohtainen saatavuus ei vielä erotu Liveton tiedoista.</p></div>`:''}${valcoDetailsLink(p)}<div class="list-item__action">${selection(p)}</div></div>${debug(p)}</article>`;
}
// View controls are currently for prototype evaluation. If retained in production,
// migrate these controls AND the per-page/per-list preference helpers together.
// Setting this false leaves each list's HTML-defined layout in place.
const prototypeLayoutControlsEnabled=true;
// Stable page + list IDs keep independent preferences through reload/navigation.
// Only UI layout is stored; no product selections, customer or basket data.
function listLayoutStorageKey(list){
 return 'nr-list-layout:v1:'+encodeURIComponent(document.body.dataset.page||location.pathname)+':'+encodeURIComponent(list.id);
}
function restoreListLayout(list){
 try{
  const saved=localStorage.getItem(listLayoutStorageKey(list));
  if(saved==='rows'||saved==='columns')list.dataset.listLayout=saved;
 }catch{} // Blocked/full browser storage must never break the controls or checkout.
}
function rememberListLayout(list){
 try{localStorage.setItem(listLayoutStorageKey(list),list.dataset.listLayout);}catch{}
}
function setupListLayoutControls(){
 if(!prototypeLayoutControlsEnabled)return;
 document.querySelectorAll('.product-list[data-list-layout]').forEach(list=>{
  if(!list.id||document.querySelector(`[data-layout-controls="${list.id}"]`))return;
  restoreListLayout(list);
  const controls=document.createElement('div');
  controls.className='list-layout-controls';controls.dataset.layoutControls=list.id;
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label',(list.getAttribute('aria-label')||'Tuotelistaus')+': näkymä');
  const icons={rows:'<path d="M8 5h12M8 12h12M8 19h12"/><path d="M3 5h1M3 12h1M3 19h1"/>',columns:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'};
  controls.innerHTML=['rows','columns'].map(layout=>`<button type="button" class="list-layout-button" data-layout-target="${esc(list.id)}" data-layout-choice="${layout}" aria-controls="${esc(list.id)}" aria-label="${layout==='rows'?'Rivinäkymä':'Palstanäkymä'}" title="${layout==='rows'?'Rivinäkymä':'Palstanäkymä'}" aria-pressed="${list.dataset.listLayout===layout}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${icons[layout]}</svg></button>`).join('');
  list.before(controls);
 });
}
function render(){const focused=focusKey();renderFocusKey=focused;products=buildProducts();const tickets=products.filter(p=>p.kind==='ticket'),merch=products.filter(p=>p.kind==='merch');if($('#tickets'))$('#tickets').innerHTML=tickets.length?tickets.map(listItem).join(''):'<p>Lippuja ei ole listattuna.</p>';if($('#products'))$('#products').innerHTML=merch.length?merch.map(listItem).join(''):'<p>Tuotteita ei ole listattuna.</p>';if($('#teaser-products'))$('#teaser-products').innerHTML=merch.slice(0,3).map(listItem).join('');document.querySelectorAll('[data-valco-product]').forEach(el=>{const p=featuredProduct(el.dataset.valcoProduct);if(p)products.push(p);el.innerHTML=p?`<div class="feature-buy"><span class="price">${price(p)}</span>${selection(p)}</div>${debug(p)}`:'<p>Tuotetta ei ole tällä hetkellä Liveton listauksessa.</p>';});restoreProductFocus(focused);renderFocusKey=null;setupListLayoutControls();renderStatus();renderDiagnostics();scheduleAvailabilityBoundary();if(!fragmentLocated&&location.hash){const target=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(target){fragmentLocated=true;requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));}}}
function renderStatus(){
 document.querySelectorAll('[data-source-status]').forEach(e=>{
  const errorsOnly=e.hasAttribute('data-status-errors-only');e.replaceChildren();
  for(const slug of relevant){
   const s=states[slug];if(!s||(errorsOnly&&(s.loading||s.live)))continue;
   const line=document.createElement('p');line.textContent=s.label;e.append(line);
   if(!s.loading&&!s.live){const btn=document.createElement('button');btn.className='text-button';btn.textContent='Yritä päivittää tuotetiedot';btn.dataset.retry=slug;e.append(btn);}
  }
  if(errorsOnly)e.hidden=!e.childElementCount;
 });
}
function renderDiagnostics(){const el=$('#global-diagnostics');el.hidden=!diagnostics;el.innerHTML=`<h3>Aineisto ja integraatio</h3><p>Liput ja tuotteet luetaan julkisesta Liveto-APIsta. Varatallenteen päivä: ${esc(snapshotDate)}. Hinta näytetään API:n price-kentästä; service_fee-kenttää ei lisätä toistamiseen.</p><p>Tavallisten pääsylippujen variantti ja määrä lisätään samaan Liveto-koriin. Aikaväli-, istumapaikka- ja ilmoittautumistuotteet ohjataan Livetoon. Alakategorian sisältävät merch-kategoriat ryhmitellään subcategory.slug-tunnisteella. Vaihtoehdot tulevat variants-tiedoista; koriinlisäys käyttää Liveton vahvistettua vastausta ja varaa oikeaa saldoa. Kokoa/määrää ei ylläpidetä omana korina. Vanhan hupparin Unisex- ja Ladyfit-kategoriat yhdistetään esittelyssä. Koot ovat nykyisten tuotteiden nimiin sisältyviä kokovälejä, eivät erikseen varastoitavia kokoja. Keksityt loppuunmyydyt koot on poistettu. Hupparin kuva on nykyisen sivuston viitekuva.</p><p>Liveto on alkuperäinen tuotantoupotus, ei simulaatio. Sen asetuksia tai käyttöliittymää ei muokata. V2-kaupassa ovat Nummirock 2027 ja Nummirock Shop sekä Liput- ja Shop-moduulit. Shopin open/event-avaus näyttää merch-valikoiman; kori avataan Liveton yläpalkista. Proto lataa upotuksen tuotetiedot molemmista tapahtumista tuetulla list/products-komennolla ennen lisäystä ja kaupan avaamista, jotta kassalla on myös Shopin tuotenimet. Tavallisten Shop-tuotteiden lisäys toimii myös ilman kokoryhmää. Toimitus- ja osallistujatiedot täytetään Livetossa. Postituksen yleinen vaatimus odottaa Liveton konfigurointia. Sauna- ja leirintäpalvelut kuuluvat erillisiin tapahtumiin; niiden tunnisteet ja ostopolut varmennetaan myöhemmin.</p><p>Valcon ominaisuudet ja saunan esittely perustuvat nykyisiin julkisiin sivuihin. Saunan vuoden 2027 vuoroja ja hintoja ei ole keksitty. Sivun käyttämättömät linkit ovat aria-disabled-elementtejä ilman hrefiä.</p><pre>${esc(JSON.stringify(states,null,2))}</pre>`;document.querySelectorAll('.list-item>.api-info,[data-valco-product]>.api-info').forEach(e=>e.hidden=!diagnostics);}
// Event-driven reads only: no recurring product polling. Coalesce focus/visibility,
// cart and deadline events so one event can never launch parallel reads for a slug.
function refresh(slug,{quiet=false}={}){
 if(catalogueRequests.has(slug))return catalogueRequests.get(slug);
 const request=fetchCatalogue(slug,quiet).finally(()=>catalogueRequests.delete(slug));
 catalogueRequests.set(slug,request);return request;
}
async function fetchCatalogue(slug,quiet){
 const previous=states[slug]?.label||'';
 states[slug]={...states[slug],loading:true,live:quiet&&states[slug]?.live===true,label:quiet?previous:(previous?previous+' · ':'')+'Päivitetään Livetosta…'};renderStatus();
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000),slow=setTimeout(()=>{if(!quiet){states[slug].label='Liveton tuotehaku on hidas. Näytetään aiemmin tallennetut tiedot.';renderStatus();}},5000),start=Date.now();
 try{
  // no-store alone did not bypass an observed intermediate cached response.
  // Public timestamp only: no cart/session/customer data in the query.
  const response=await fetch('https://api.liveto.io/api/v1/events/'+slug+'/products/?nr_read='+Date.now(),{signal:controller.signal,credentials:'omit',cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const rows=await response.json();if(!validRows(rows))throw Error('Odottamaton tuotevastaus');
  records[slug]=rows;const at=new Date().toISOString();states[slug]={live:true,loading:false,at,ms:Date.now()-start,label:'Tuotetiedot päivitetty Livetosta.'};
  try{localStorage.setItem('nr-proto-catalog-v2:'+slug,JSON.stringify({rows,at}));}catch{}
 }catch(error){
  console.warn('Liveto catalogue',error.name==='AbortError'?'timeout':String(error.message));
  states[slug]={...states[slug],live:false,loading:false,error:error.name==='AbortError'?'Tuotehaku aikakatkaistiin.':'Tuotetietojen haku epäonnistui.',label:'Ajantasaista hakua ei saatu tehtyä. Näytetään tallennetut tiedot '+(states[slug].at?new Date(states[slug].at).toLocaleDateString('fi-FI'):snapshotDate)+'. Saatavuus vahvistetaan Livetossa.'};
 }finally{clearTimeout(timer);clearTimeout(slow);render();}
}
function catalogueNeedsRefresh(slug){const at=Date.parse(states[slug]?.at||'');return !Number.isFinite(at)||Date.now()-at>=CATALOGUE_RETURN_AGE;}
function refreshVisibleCatalogue({force=false}={}){
 if(document.hidden){availabilityDue=availabilityDue||force;return Promise.resolve();}
 return Promise.all(relevant.filter(slug=>force||catalogueNeedsRefresh(slug)).map(slug=>refresh(slug,{quiet:true})));
}
function scheduleAvailabilityBoundary(){
 clearTimeout(availabilityTimer);availabilityTimer=null;
 const now=Date.now(),dates=relevant.flatMap(slug=>(records[slug]||[]).flatMap(p=>[p.available_from,p.available_to])).map(Date.parse).filter(t=>Number.isFinite(t)&&t>now);
 if(!dates.length)return;
 const next=Math.min(...dates);
 availabilityTimer=setTimeout(()=>{
  if(Date.now()<next){scheduleAvailabilityBoundary();return;}
  if(document.hidden){availabilityDue=true;return;}
  // Re-evaluate known sales times immediately, before the network response.
  render();void refreshVisibleCatalogue({force:true});
 },Math.min(next-now+50,2147483647));
}
function resumeCatalogue(){
 if(document.hidden||!relevant.some(slug=>Array.isArray(records[slug])))return;
 const due=availabilityDue;availabilityDue=false;
 // Repaint only when a known time boundary crossed, preserving active controls
 // on ordinary focus events. Hidden tabs can have throttled deadline timers.
 const now=Date.now(),crossed=relevant.some(slug=>(records[slug]||[]).some(p=>[p.available_from,p.available_to].some(value=>{const time=Date.parse(value);return Number.isFinite(time)&&time>Date.parse(states[slug]?.at||'')&&time<=now;})));
 if(due||crossed)render();
 void refreshVisibleCatalogue({force:due||crossed});
}
document.addEventListener('visibilitychange',resumeCatalogue);
window.addEventListener('focus',resumeCatalogue);
window.addEventListener('pageshow',resumeCatalogue);
function showDialog(id){returnFocus=document.activeElement;returnFocusKey=focusKey();$('#'+id).showModal();}
function closeDialog(id){$('#'+id).close();}
function route(kind){if(kind==='tickets'){launchShop('event');return;}if(kind==='merch'){launchShop('merch');return;}pendingRoute=kind;$('#route-title').textContent=kind==='sauna'?'Saunavaraukset eivät vielä ole avoinna':'Oheistuotekauppa odottaa käyttöönottoa';$('#route-copy').textContent=kind==='sauna'?'Saunavuoroja ei vielä ole kytketty tähän Liveto-kauppaan. Varauskalenteria ei siksi voida näyttää. Voit tarkastella nykyistä oikeaa Liveto-kauppaa, jossa on tällä hetkellä vain festariliput.':'Tuotteet näkyvät Liveton julkisessa tuoteluettelossa, mutta oheistuotteet eivät vielä ole käytössä tässä V2-kaupassa. Nykyinen kauppa avautuu siksi lippunäkymään. Tuotteiden ostopolku voidaan tarkistaa, kun oheistuotteet on otettu käyttöön.';showDialog('route-notice');}
function loadShop(){window.NummirockDirectCheckout?.prepare(window.NummirockLivetoConfig);if(typeof window.LIVETO_JS_API==='function')return Promise.resolve();if(shopPromise)return shopPromise;shopPromise=new Promise((resolve,reject)=>{let script,timeout;const cleanup=()=>clearTimeout(timeout);document.addEventListener('liveto:ready',()=>{shopReady=true;},{once:true});script=document.createElement('script');script.dataset.livetoLoader='true';script.src='https://api.liveto.io/api/v1/drop/'+(window.NummirockLivetoConfig?.dropId||'b5eb84b4-a09c-4192-a9ae-0d8dbf535ae0')+'.js';script.async=true;script.onload=()=>{cleanup();if(typeof window.LIVETO_JS_API==='function')resolve();else{shopPromise=null;reject(Error('Liveton avauskomento puuttuu'));}};script.onerror=()=>{cleanup();script.remove();shopPromise=null;reject(Error('Liveton lataus epäonnistui'));};timeout=setTimeout(()=>{shopPromise=null;reject(Error('Liveton lataus aikakatkaistiin'));},12000);document.body.append(script);});return shopPromise;}
async function launchShop(kind){rememberNativeFocus();lastShop=kind;const status=$('#shop-status');status.hidden=false;status.textContent='Avataan oikeaa Liveto-kauppaa…';try{await ensureCartReady();if(typeof window.LIVETO_JS_API!=='function')throw Error('Avauskomento puuttuu');if(kind==='merch')window.LIVETO_JS_API('open/event',{event:slugMerch,view:'merchandise'});else if(kind==='event')window.LIVETO_JS_API('open/event',{event:slugTicket,view:'tickets'});else if(kind==='default')window.LIVETO_JS_API('open');else window.LIVETO_JS_API('open/tickets');renderCartPanel();status.hidden=true;}catch(error){status.hidden=true;showDialog('liveto-error');}}
document.addEventListener('click',event=>{const target=event.target;
 const navToggle=target.closest('.proto-nav-toggle');
 if(navToggle){const expanded=navToggle.getAttribute('aria-expanded')!=='true';navToggle.setAttribute('aria-expanded',String(expanded));navToggle.setAttribute('aria-label',expanded?'Sulje päävalikko':'Avaa päävalikko');return;}

 const layoutButton=target.closest('[data-layout-choice]');
 if(layoutButton){
  const list=document.getElementById(layoutButton.dataset.layoutTarget);
  if(list&&['rows','columns'].includes(layoutButton.dataset.layoutChoice)){
   list.dataset.listLayout=layoutButton.dataset.layoutChoice;
   rememberListLayout(list);
   layoutButton.closest('[data-layout-controls]').querySelectorAll('[data-layout-choice]').forEach(button=>button.setAttribute('aria-pressed',String(button===layoutButton)));
  }
  return;
 }
const add=target.closest('[data-cart-add]');if(add){submitMerch(add.dataset.cartAdd);return;}const close=target.closest('[data-close]');if(close)closeDialog(close.dataset.close);const img=target.closest('[data-image]');if(img){$('#large-image').src=img.dataset.image;$('#large-image').alt=img.querySelector('img')?.alt||'';showDialog('image-modal');}const select=target.closest('[data-select]');if(select){const p=products.find(p=>p.id===select.dataset.select);if(p)route(p.kind==='ticket'?'tickets':'merch');}const open=target.closest('[data-open]');if(open)route(open.dataset.open);const retry=target.closest('[data-retry]');if(retry)refresh(retry.dataset.retry);});
document.addEventListener('change',event=>{
 const input=event.target;
 if(input.matches('[data-merch-size]')){
  const p=products.find(p=>p.id===input.dataset.merchSize);if(!p)return;if(!input.value){selectedMerch.delete(p.id);updateMerchChoice(p.id);return;}const o=p.options.find(o=>o.id===input.value&&o.available);if(!o)return;
  const previous=selectedMerch.get(p.id);selectedMerch.set(p.id,{id:o.id,quantity:previous?.quantity??selectedQuantities.get(p.id)??o.min});updateMerchChoice(p.id);
 }
 if(input.matches('[data-merch-quantity]')){
  const id=input.dataset.merchQuantity,choice=selectedMerch.get(id);selectedQuantities.set(id,Number(input.value));if(choice)selectedMerch.set(id,{...choice,quantity:input.value});updateMerchChoice(id);
 }
 if(input.matches('[data-merch-size],[data-merch-quantity]'))void refreshVisibleCatalogue();
});
document.addEventListener('input',event=>{
 const input=event.target;if(!input.matches('[data-merch-quantity]'))return;
 const id=input.dataset.merchQuantity,choice=selectedMerch.get(id);selectedQuantities.set(id,Number(input.value));if(choice)selectedMerch.set(id,{...choice,quantity:input.value});updateMerchChoice(id);
});
document.addEventListener('focusout',event=>{const button=event.target.closest?.('[data-cart-add]');if(button)setTimeout(()=>{if(document.activeElement!==button)updateMerchChoice(button.dataset.cartAdd);},0);});
let nativeCatalogueReady=false,nativeCataloguePromise=null;
function ensureNativeCatalogue(){
 if(nativeCatalogueReady)return Promise.resolve();
 if(nativeCataloguePromise)return nativeCataloguePromise;
 nativeCataloguePromise=new Promise((resolve,reject)=>{
  const waiting=new Set([slugTicket,slugMerch]);
  const cleanup=()=>{clearTimeout(timer);window.removeEventListener('message',onMessage);};
  const onMessage=event=>{
   const frame=document.querySelector('#liveto-embed-container iframe');
   if(event.origin!=='https://cdnpub.liveto.io'||!frame||event.source!==frame.contentWindow)return;
   let data=event.data;if(typeof data==='string'){try{data=JSON.parse(data);}catch{return;}}
   const message=data?.message;if(message?.command!=='list/products'||!waiting.has(message.event))return;
   if(!message.loaded||!Array.isArray(message.products)){cleanup();reject(Error('Liveto catalogue unavailable'));return;}
   waiting.delete(message.event);
   if(!waiting.size){nativeCatalogueReady=true;cleanup();resolve();}
  };
  const timer=setTimeout(()=>{cleanup();reject(Error('Liveto catalogue timeout'));},15000);
  window.addEventListener('message',onMessage);
  // Supported SDK read command also loads product metadata used by Liveto checkout.
  for(const event of waiting)window.LIVETO_JS_API('list/products',{event});
 }).catch(error=>{nativeCataloguePromise=null;throw error;});
 return nativeCataloguePromise;
}
async function ensureCartReady(){
 if(!shopReady){
  let onReady,timer;
  const ready=new Promise((resolve,reject)=>{
   onReady=()=>{shopReady=true;resolve();};document.addEventListener('liveto:ready',onReady,{once:true});
   timer=setTimeout(()=>reject(Error('Liveto readiness timeout')),25000);
  });
  try{await Promise.all([loadShop(),ready]);}finally{clearTimeout(timer);document.removeEventListener('liveto:ready',onReady);}
 }
 await ensureNativeCatalogue();
}
async function submitMerch(id){
 let p=products.find(p=>p.id===id),choice=p&&choiceFor(p);
 if(!choice||liveCart.getState().busy||!states[p.source]?.live||addButtonStates.has(id)||[...addButtonStates.values()].includes('adding'))return;
 addButtonStates.set(id,'adding');announce('');cartFeedback.delete(id);updateMerchChoice(id);
 // An active shopper can stay on the same tab for a long time. Refresh stale
 // data before sending a USER addition, then resolve the choice again by ID.
 const source=p.source,intended={id:choice.id,quantity:choice.quantity,price:choice.option.price};
 if(catalogueNeedsRefresh(source)){
  await refresh(source,{quiet:true});p=products.find(p=>p.id===id);choice=p&&choiceFor(p);
  if(!choice||!states[source]?.live||choice.id!==intended.id||choice.quantity!==intended.quantity||choice.option.price!==intended.price){
   addButtonStates.delete(id);
   if(p)cartFeedback.set(id,{kind:'error',text:!states[source]?.live?'Ajantasaisia tuotetietoja ei saatu tarkistettua. Yritä uudelleen.':!choice?'Valittu vaihtoehto ei ole enää saatavilla. Valitse toinen vaihtoehto.':'Tuotetiedot muuttuivat. Tarkista vaihtoehto, määrä ja hinta ennen lisäämistä.'});
   announce(cartFeedback.get(id)?.text||'Tuotetta ei voitu lisätä.');render();return;
  }
 }
 const result=await liveCart.add({product:Number(choice.id),quantity:choice.quantity});
 if(result.kind==='success'||result.kind==='warning'){
  announce(`${p.name}, ${choice.option.name}, ${choice.quantity} kpl lisättiin ostoskoriin.${result.kind==='warning'?' '+(result.notice||'Tarkista tilauksen vaatimukset Livetossa.'):''}`);
  selectedMerch.delete(id);selectedQuantities.delete(id);addButtonStates.set(id,'success');
  cartFeedback.set(id,{kind:result.kind,text:result.kind==='warning'?result.notice||'Tuote lisättiin. Tarkista tilauksen vaatimukset Livetossa.':''});updateMerchChoice(id);
  setTimeout(()=>{addButtonStates.delete(id);updateMerchChoice(id);const key=focusKey();if(key?.id===id&&key.type==='add'&&!choiceFor(p))restoreProductFocus({...key,type:'size'});},1200);
 }else{
  announce(result.notice||'Lisäystä ei voitu tehdä.');addButtonStates.delete(id);cartFeedback.set(id,{kind:result.kind,text:result.notice||'Lisäystä ei voitu tehdä.'});updateMerchChoice(id);
 }
 void refresh(p.source,{quiet:true});
}
let expiryChecked='';
function renderCartPanel(){
 const state=liveCart.getState(),panel=$('#cart-notice');if(!panel)return;
 // The cart panel is the only floating entry point; no leftover button after clearing.
 $('#reopen-shop').hidden=true;
 const expiresAt=Date.parse(state.order?.expiration_time),expiryKey=state.order?.uuid+':'+expiresAt;
 if(!document.hidden&&!state.busy&&state.order?.status==='basket'&&Number.isFinite(expiresAt)&&expiresAt<=Date.now()&&expiryChecked!==expiryKey){
  expiryChecked=expiryKey;void liveCart.read();void refreshVisibleCatalogue({force:true});
 }
 const hasItems=state.active===true;
 const cartNotice=state.noticeScope==='product'?'':state.notice;
 panel.hidden=!hasItems;
 if(panel.hidden)return;
 const notice=panel.querySelector('[data-cart-notice]'),timer=panel.querySelector('[data-cart-timer]'),expires=Date.parse(state.order?.expiration_time);
 let message=state.kind==='adding'?'':cartNotice||'';
 timer.textContent='';timer.hidden=true;
 if(state.order?.status==='basket'&&Number.isFinite(expires)){
  const seconds=Math.max(0,Math.ceil((expires-Date.now())/1000));
  if(seconds){timer.textContent=` (${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')})`;timer.hidden=false;}
  else{
   message=message||'Varausaika päättyi. Tarkista korin tilanne Livetossa.';
  }
 }
 const description=panel.querySelector('[data-cart-description]');
 if(description)description.textContent=Number.isFinite(expires)?'Korivaraus päättyy klo '+new Date(expires).toLocaleTimeString('fi-FI',{hour:'2-digit',minute:'2-digit',second:'2-digit'})+'. Korin sisältö ja saatavuus tarkistetaan Livetossa.':'Korin sisältö tarkistetaan Livetossa.';
 notice.textContent=message;notice.hidden=!message;

}
// Only the floating cart button uses this optional adapter. Regular product/event
// links continue to use the official SDK. See directCheckoutEnabled in liveto-config.js.
async function openCartDestination(){
 rememberNativeFocus();lastShop='cart';
 const fallbackKind=['shop','valco'].includes(document.body.dataset.page)?'merch':'event';
 try{
  // Recheck the server before opening. A cancelled/pending/empty/expired
  // historical order must not open the event list through this cart button.
  await liveCart.read();
  if(!liveCart.getState().active)return;
  await ensureCartReady();
  if(window.NummirockLivetoConfig?.directCheckoutEnabled){
   if(await window.NummirockDirectCheckout?.open(window.NummirockLivetoConfig))return;
   throw Error('Checkout adapter unavailable'); // No silent event-list fallback.
  }
  await launchShop(fallbackKind);
 }catch{showDialog('liveto-error');}
}
liveCart.init({ensureReady:ensureCartReady,openShop:openCartDestination,onClose:restoreNativeFocus});
let previousCartOrder=null;
liveCart.subscribe(state=>{
 // Once Liveto confirms the old basket ended, remove its product-level error
 // messages too. A new successful basket must not retain old order warnings.
 if(previousCartOrder&&previousCartOrder!==state.order?.uuid)cartFeedback.clear();
 previousCartOrder=state.order?.uuid||null;
 const signature=JSON.stringify(state.order?[state.order.uuid,state.order.status,state.order.expiration_time,state.order.orderlines]:null);
 if(lastCatalogueCart!==signature){
  const hadPrevious=lastCatalogueCart!==null;lastCatalogueCart=signature;
  if(hadPrevious&&!state.busy)void refreshVisibleCatalogue({force:true});
 }
 products.filter(p=>p.options).forEach(p=>updateMerchChoice(p.id));renderCartPanel();
});
setInterval(renderCartPanel,1000);
$('#open-current-liveto').onclick=()=>{closeDialog('route-notice');launchShop(pendingRoute==='sauna'?'tickets':'merch');};$('#retry-shop').onclick=()=>{closeDialog('liveto-error');return lastShop==='cart'?openCartDestination():launchShop(lastShop);};$('#reopen-shop').onclick=()=>launchShop(lastShop);$('#debug-toggle').onchange=e=>{diagnostics=e.target.checked;renderDiagnostics();};document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('click',e=>{if(e.target===d)d.close();});d.addEventListener('close',()=>{if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});else restoreProductFocus(returnFocusKey);});});
async function init(){try{const response=await fetch('catalog.json');if(!response.ok)throw Error('Fallback puuttuu');const snapshot=await response.json();snapshotDate=snapshot.snapshotDate||snapshotDate;for(const [slug,rows]of Object.entries(snapshot.events)){if(!validRows(rows))throw Error('Virheellinen tallenne');records[slug]=rows;states[slug]={live:false,loading:false,label:'Tallennetut tuotetiedot '+snapshotDate+'.',at:snapshotDate+'T00:00:00Z'};try{const cached=JSON.parse(localStorage.getItem('nr-proto-catalog-v2:'+slug));if(cached&&validRows(cached.rows)&&Number.isFinite(Date.parse(cached.at))&&Date.parse(cached.at)>=Date.parse(states[slug].at)){records[slug]=cached.rows;states[slug].at=cached.at;states[slug].label='Tallennetut tuotetiedot '+new Date(cached.at).toLocaleDateString('fi-FI')+'.';}}catch{}}render();relevant.forEach(refresh);}catch(error){$('#load-error').hidden=false;}}
// Resize-driven clearance also follows wrapped mobile navigation and cart errors.
function initLayoutClearance(){
 if(typeof ResizeObserver==='undefined')return;
 const nav=$('.nav'),panel=$('#cart-notice');
 const update=()=>{document.documentElement.style.setProperty('--nr-nav-height',(nav?.getBoundingClientRect().height||0)+'px');document.documentElement.style.setProperty('--nr-cart-height',panel?.hidden?'0px':(panel?.getBoundingClientRect().height||0)+'px');};
 const observer=new ResizeObserver(update);if(nav)observer.observe(nav);if(panel)observer.observe(panel);update();
}
initLayoutClearance();
init();

// Accessible equivalent of production's mobile menu toggle, prototype shell only.
document.addEventListener('keydown',event=>{
 if(event.key!=='Escape')return;
 const toggle=document.querySelector('.proto-nav-toggle[aria-expanded="true"]');
 if(toggle&&toggle.closest('.nav').contains(document.activeElement)){
  toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Avaa päävalikko');toggle.focus();
 }
});
