'use strict';
/* Liveto owns the cart. This bridge only adds rows and reads confirmed state. */
window.NummirockCart=(()=>{
 const ORIGIN='https://cdnpub.liveto.io',API='https://api.liveto.io/api/v1',KEY='nr-liveto-cart-uuid';
 const subscribers=new Set();
 let ensureReady,openShop,pending=null,reading=null,order=null,uuid=null,notice='',kind='idle',noticeScope='cart',verified=false;
 const emit=()=>{const state=getState();subscribers.forEach(fn=>fn(state));};
 // A historical order with rows is NOT necessarily an editable, reserved cart.
 // Pending payments, ended orders, missing/elapsed expiry and unverified reads
 // must never expose the floating checkout button.
 const getState=()=>({busy:!!pending,uncertain:!!pending?.uncertain,order,notice,kind,noticeScope,active:verified&&order?.status==='basket'&&order.orderlines.some(r=>r.quantity>0)&&Number.isFinite(Date.parse(order.expiration_time))&&Date.parse(order.expiration_time)>Date.now()});
 const summarize=o=>o&&typeof o.uuid==='string'&&Array.isArray(o.orderlines)?{uuid:o.uuid,status:o.status||'basket',expiration_time:o.expiration_time||null,orderlines:o.orderlines.filter(r=>Number.isInteger(Number(r.product))&&Number.isInteger(Number(r.quantity))).map(r=>({product:Number(r.product),quantity:Number(r.quantity)}))}:null;
 function remember(o){order=o;uuid=o?.uuid||null;verified=!!o;try{if(uuid)sessionStorage.setItem(KEY,uuid);else sessionStorage.removeItem(KEY);}catch{} }
 function expectedResult(message,request){return message.command==='cart/add'&&Array.isArray(message.products)&&message.products.length===1&&Number(message.products[0].product)===request.product&&Number(message.products[0].quantity)===request.quantity;}
 // Never cancel/reset Liveto's own order here. This only drops our read-only
 // reference after Liveto confirms that the tracked basket has ended.
 function forgetTrackedOrder(){
  remember(null);
  if(pending?.uncertain){const request=pending;clearTimeout(request.timer);pending=null;kind='error';noticeScope='product';notice='Aiempi kori on päättynyt. Voit tehdä uuden lisäyksen.';request.resolve({kind,notice});}
  else if(!pending){kind='idle';notice='';noticeScope='cart';}
 }
 function classify(message,request){
  const current=summarize(message.order),quantity=current?.orderlines.filter(r=>r.product===request.product).reduce((n,r)=>n+r.quantity,0);
  // Liveto may start a NEW basket after cancellation/payment. Its quantities
  // must not be compared with the same product in the PREVIOUS order.
  const changedOrder=current&&request.beforeOrderUuid&&current.uuid!==request.beforeOrderUuid;
  const before=changedOrder?0:request.before??0;
  const present=quantity>=before+request.quantity;
  if(message.ok===true&&current&&present)return {kind:'success',order:current};
  // Validation can fail after stock has already been reserved; never blindly repeat it.
  const rejection=['no_products','invalid_product','invalid_quantity','invalid_navigate','add_failed'].includes(message.error?.type)||(message.ok===false&&!!message.error?.type&&!current);
  if(!rejection&&current&&present&&(request.before!==null||message.error?.type==='rule_error'||message.error?.type?.startsWith('rule_')))return {kind:'warning',order:current};
  const unchanged=current&&request.before!==null&&quantity===request.before;
  return {kind:rejection||(message.ok===false&&message.error?.type&&unchanged)?'error':'uncertain',order:current};
 }
 // Liveto's raw error.message may be English (or contain product names).
 // Use it only to classify a known case. Never print it in the host UI.
 // Unknown/future API errors keep a Finnish fallback; raw details stay in console.
 function errorNotice(error,fallback){
  const type=String(error?.type||''),message=typeof error?.message==='string'?error.message.trim():'';
  const detail=type+' '+message;
  if(/max.*(quant|amount|count)|(quant|amount|count).*max/i.test(type)){
   const limit=message.match(/enintään\s+(\d+)|(?:maximum|max(?:imum)?\s+(?:of|quantity)?)\D{0,12}(\d+)/i);
   return limit?`Tätä tuotetta voi olla korissa enintään ${Number(limit[1]||limit[2])} kpl.`:'Tuotteen enimmäismäärä ylittyy. Valitse pienempi määrä.';
  }
  if(/min.*(quant|amount|count)|(quant|amount|count).*min/i.test(type))return 'Tuotteen vähimmäismäärä ei täyty. Valitse suurempi määrä.';
  if(/sold[ _-]?out|has\s+0\s+(?:tickets|products|items)\s+in\s+stock/i.test(detail))return 'Tuote on loppunut tai varattu muiden ostoskoreihin. Tarkista saatavuus myöhemmin.';
  if(/stock|not[ _-]?enough|insufficient/i.test(detail))return 'Tuotetta ei ole saatavilla valitsemaasi määrää. Valitse pienempi määrä.';
  if(/not[ _-]?available|unavailable|ei ole saatavilla/i.test(detail))return 'Tuote ei ole tällä hetkellä myynnissä tai saatavilla.';
  if(/postitusmaksu|postage|shipping|delivery[ _-]?fee/i.test(detail))return 'Tilauksesta puuttuu vaadittu postitusmaksu.';
  if(/rule|required[ _-]?products|mandatory[ _-]?products/i.test(type))return 'Tilauksesta puuttuu pakollinen tuote tai valinta. Tarkista tilaus Liveton kaupassa.';
  if(/invalid_product|no_products/i.test(type))return 'Tuotetta ei voi lisätä koriin. Tarkista päivitetty tuotevalikoima.';
  if(/invalid_quantity/i.test(type))return 'Kappalemäärä ei kelpaa. Valitse määrä uudelleen.';
  if(/(?:order|basket|cart).*(?:expired|ended|closed|cancelled|paid|invalid)/i.test(type))return 'Aiempi kori ei ole enää käytettävissä. Tarkista tilaus Liveton kaupassa.';
  return fallback;
 }
 function receive(event){
  const frame=document.querySelector('#liveto-embed-container iframe');
  if(event.origin!==ORIGIN||!frame||event.source!==frame.contentWindow)return;
  let data=event.data;if(typeof data==='string'){try{data=JSON.parse(data);}catch{return;}}
  const message=data?.message;if(!message||!pending||!pending.sent||!expectedResult(message,pending))return;
  const request=pending,result=classify(message,request);clearTimeout(request.timer);noticeScope='product';
  if(message.error)console.warn('Liveto cart/add',JSON.stringify({type:message.error.type,message:message.error.message}));
  if(result.order)remember(result.order);
  if(result.kind==='uncertain'){
   request.uncertain=true;kind='uncertain';notice=errorNotice(message.error,'Lisäyksen tulosta ei voitu varmistaa. Tarkista Liveton kori ennen uutta lisäystä.');emit();request.resolve({kind,notice});return;
  }
  pending=null;kind=result.kind;
  notice=kind==='warning'?'Tuote lisättiin koriin. '+errorNotice(message.error,'Tarkista puuttuvat valinnat Liveton kaupassa.'):kind==='error'?errorNotice(message.error,'Tuotetta ei saatu lisättyä koriin. Tarkista määrä ja saatavuus.'):'';
  emit();request.resolve({kind,notice});
 }
 async function read(){
  if(!uuid||reading)return reading;
  const readingUuid=uuid;
  verified=false;emit();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  reading=(async()=>{try{
   const response=await fetch(API+'/orders/'+encodeURIComponent(readingUuid)+'/',{credentials:'omit',cache:'no-store',signal:controller.signal});
   if(uuid!==readingUuid)return; // A late read must never overwrite a new cart/add result.
   if(response.status===404){forgetTrackedOrder();emit();return;}
   if(!response.ok)throw Error('Order read failed');
   const current=summarize(await response.json());if(!current)throw Error('Invalid order');
   if(uuid!==readingUuid)return;
   if(['cancelled','canceled','expired','failed','paid','billing'].includes(current.status)||(current.status==='basket'&&!current.orderlines.some(r=>r.quantity>0))){forgetTrackedOrder();emit();return;}
   remember(current);
   if(pending?.uncertain){
    const quantity=current.orderlines.filter(r=>r.product===pending.product).reduce((n,r)=>n+r.quantity,0);
    if(pending.before!==null&&quantity>=pending.before+pending.quantity){clearTimeout(pending.timer);const resolve=pending.resolve;pending=null;kind='warning';notice='Lisäys löytyi Liveton korista. Tarkista korin sisältö Livetossa.';resolve({kind,notice});}
   }
   emit();
  }catch{if(uuid===readingUuid){kind='read-error';noticeScope='cart';notice='Korin ajantasaista tilaa ei saatu tarkistettua. Tarkista kori Livetossa.';emit();}}finally{clearTimeout(timer);reading=null;}})();return reading;
 }
 async function add({product,quantity}){
  if(pending)return {kind:'busy'};
  product=Number(product);quantity=Number(quantity);
  if(!Number.isInteger(product)||product<=0||!Number.isInteger(quantity)||quantity<=0)return {kind:'error',notice:'Tarkista tuote ja kappalemäärä.'};
  const request={product,quantity,before:order?order.orderlines.filter(r=>r.product===product).reduce((n,r)=>n+r.quantity,0):null,sent:false};
  pending=request;kind='adding';noticeScope='product';notice='Yhdistetään Liveton ostoskoriin…';emit();
  try{await ensureReady();if(uuid)await read();
   // The host's remembered order may be pending while the native shop has
   // already cancelled it and cleared its session. Let the official SDK and
   // backend decide whether this USER-REQUESTED addition is allowed. Never
   // reset a payment or repeat an uncertain addition automatically.
   request.beforeOrderUuid=order?.uuid||null;
   request.before=order?order.orderlines.filter(r=>r.product===product).reduce((n,r)=>n+r.quantity,0):null;
   return await new Promise(resolve=>{
    request.resolve=resolve;request.sent=true;
    request.timer=setTimeout(()=>{if(pending!==request)return;request.uncertain=true;kind='uncertain';notice='Liveton vastaus viipyy. Lisäys saattoi onnistua. Älä lisää samaa valintaa uudelleen ennen korin tarkistamista.';emit();resolve({kind,notice});},20000);
    notice='Lisätään valinta Liveton ostoskoriin…';emit();
    try{window.LIVETO_JS_API('cart/add',{product,quantity});}catch{clearTimeout(request.timer);request.uncertain=true;kind='uncertain';notice='Lisäyksen tulos jäi epäselväksi. Tarkista kori Livetossa.';emit();resolve({kind,notice});}
   });
  }catch{if(!request.sent){pending=null;kind='error';notice='Liveto-kauppaa ei saatu ladattua. Tuotetta ei lähetetty lisättäväksi. Yritä uudelleen.';emit();}return {kind,notice};}
 }
 function init(options){ensureReady=options.ensureReady;openShop=options.openShop;try{uuid=sessionStorage.getItem(KEY);}catch{}
  window.addEventListener('message',receive);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)read();});window.addEventListener('pageshow',()=>read());
  document.addEventListener('click',e=>{if(e.target.closest('[data-cart-open]'))openShop();});
  const observer=new MutationObserver(()=>{const dialog=document.querySelector('#liveto-embed-container');if(dialog&&!dialog.dataset.nrCartObserver){dialog.dataset.nrCartObserver='true';dialog.addEventListener('close',async()=>{const focused=document.activeElement;await read();options.onClose?.(focused);});}});observer.observe(document.body,{childList:true});
  read();
 }
 return {init,add,read,getState,subscribe(fn){subscribers.add(fn);fn(getState());},classify};
})();
