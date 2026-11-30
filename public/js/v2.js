/* v2: currency, shared shopping list, and finance charts. */
const FX_CODES = ['CHF','EUR','USD','GBP','AUD','CAD','JPY','CNY','SEK','NOK','DKK','PLN','CZK','HUF','TRY','BRL','INR','MXN','NZD','ZAR'];
function validCurrency(c) { const code = String(c || '').trim().toUpperCase(); return /^[A-Z]{3}$/.test(code) ? code : ''; }
function fxReady(r) { return !!validCurrency(r.original_currency) && Number.isFinite(Number(r.fx_rate)) && Number(r.fx_rate) >= 0.00000001 && Number(r.fx_rate) < 1000000000 && (r.original_currency !== 'CHF' || Number(r.fx_rate) === 1); }
function convertedReceipt(r) {
  const rate = fxReady(r) ? Number(Number(r.fx_rate).toFixed(8)) : 0;
  const total=r2(num(r.total)*rate), lines=r.lines.map(x=>({...x,original_amount:num(x.amount),amount:r2(num(x.amount)*rate)}));
  // Reconcile cent rounding only if the original receipt already balances.
  if(lines.length&&Math.abs(num(r.total)-r.lines.reduce((a,x)=>a+num(x.amount),0))<0.00001){
    const diff=r2(total-lines.reduce((a,x)=>a+x.amount,0));
    const largest=lines.reduce((a,x,i)=>Math.abs(x.amount)>Math.abs(lines[a].amount)?i:a,0);
    lines[largest].amount=r2(lines[largest].amount+diff);
  }
  return {...r,total,lines};
}
function currencyFields(r) {
  const c = r.original_currency || '', ready = fxReady(r);
  return `<div class="fxbox"><h3>Valuta dello scontrino</h3><div class="fields"><label class="f">Codice valuta (ISO)<input class="t" id="edCurrency" list="fxCodes" maxlength="3" value="${esc(c)}" placeholder="CHF, EUR…" autocomplete="off"><datalist id="fxCodes">${FX_CODES.map(x=>`<option value="${x}"></option>`).join('')}</datalist></label><label class="f">CHF per 1 ${esc(c||'unità')}<input class="t num" id="edRate" type="number" min="0.00000001" step="any" ${c==='CHF'?'disabled':''} value="${ready?Number(r.fx_rate):''}" placeholder="Cambio manuale"></label></div><button class="btn" type="button" id="edFxFetch" ${!c||c==='CHF'?'disabled':''}>Recupera cambio attuale</button><div class="small muted" id="fxStatus">${esc(ready ? (r.fx_source==='frankfurter'?'Cambio di riferimento · '+r.fx_date:r.fx_source==='manual'?'Cambio manuale':'Importi in CHF') : 'Verifica la valuta e recupera o inserisci un cambio prima di salvare.')}</div><div class="small" id="fxPreview"></div></div>`;
}
async function fetchFx() {
  if(!E) return; const editor=E, r=E.r, c=validCurrency(r.original_currency), requestId=(E.fxRequest=(E.fxRequest||0)+1);
  if(!c||c==='CHF')return;
  const button=$('edFxFetch'); if(button)button.disabled=true;
  const status=$('fxStatus'); if(status)status.textContent='Recupero cambio…';
  try {
    const res=await fetch(`https://api.frankfurter.dev/v2/rate/${encodeURIComponent(c)}/CHF`,{signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error('HTTP '+res.status);
    const data=await res.json(); const rate=Number(data.rate);
    if(data.base!==c||data.quote!=='CHF'||!Number.isFinite(rate)||rate<=0||!/^\d{4}-\d{2}-\d{2}$/.test(data.date))throw Error('Cambio non valido');
    if(E!==editor||r.original_currency!==c||editor.fxRequest!==requestId)return;
    r.fx_rate=rate;r.fx_date=data.date;r.fx_source='frankfurter';renderKeep();
  } catch(e) { if(E===editor&&r.original_currency===c&&editor.fxRequest===requestId){if($('fxStatus'))$('fxStatus').textContent='Cambio non disponibile. Inseriscilo manualmente o riprova.';} }
  finally {if(E===editor&&$('edFxFetch'))$('edFxFetch').disabled=!r.original_currency||r.original_currency==='CHF';}
}
function handleFxInput(el,ev) {
  const r=E.r;
  if(el.id==='edCurrency'){
    if(ev.type!=='change')return true;
    const c=validCurrency(el.value);if(c===r.original_currency)return true;
    E.fxRequest=(E.fxRequest||0)+1;r.original_currency=c;r.fx_rate=c==='CHF'?1:null;r.fx_date=null;r.fx_source=null;
    renderKeep();if(c&&c!=='CHF')fetchFx();return true;
  }
  if(el.id==='edRate'){
    E.fxRequest=(E.fxRequest||0)+1;const n=Number(el.value);r.fx_rate=Number.isFinite(n)&&n>0?n:null;r.fx_source='manual';r.fx_date=today();
    if($('fxStatus'))$('fxStatus').textContent=fxReady(r)?'Cambio manuale':'Inserisci un cambio positivo.';updateSum();return true;
  }return false;
}
function shopKey(name,unit){return normKey(String(name||'').normalize('NFKC'))+'|'+unit;}
function latestStorePrices(p){
  const map=new Map(); for(const b of p?.buys||[]){const key=normKey(b.store);if(key)map.set(key,b);}
  return [...map.values()].sort((a,b)=>a.price-b.price||a.store.localeCompare(b.store));
}
function shoppingChoice(item,products){
  const p=products.get(item.product_key), options=latestStorePrices(p), preferred=item.preferred_store.trim();
  const best=options[0]; const pick=preferred?options.find(b=>normKey(b.store)===normKey(preferred)):best;
  return {store:preferred||pick?.store||'Da decidere',price:pick?.price??null,date:pick?.date||'',best,options};
}
async function loadShopping(){ S.shopping=await fetchAll('shopping_items','*','created_at'); }
function shoppingView(){
  const list=S.shopping||[], catalog=priceHistory(), products=new Map(catalog.map(p=>[p.key,p]));
  const query=normKey(S.shopQuery||''), shown=catalog.filter(p=>!query||normKey(p.name).includes(query));
  const rows=list.map(item=>({item,...shoppingChoice(item,products)}));
  const remaining=rows.filter(x=>!x.item.done), priced=remaining.filter(x=>x.price!==null), total=priced.reduce((a,x)=>a+Number(x.item.qty)*x.price,0);
  const groups=new Map();for(const x of rows){if(!groups.has(x.store))groups.set(x.store,[]);groups.get(x.store).push(x);}
  const card=x=>`<div class="shopping-row ${x.item.done?'checked':''}"><div class="shopline"><button class="shopcheck" role="checkbox" aria-checked="${x.item.done}" aria-label="${esc(x.item.name)}" data-act="shopcheck" data-id="${esc(x.item.id)}">${x.item.done?'✓':''}</button><div class="shopname"><b>${esc(x.item.name)}</b><div class="small muted">${esc(x.item.qty)} ${esc(x.item.unit)} · ${x.price===null?'Prezzo non noto':esc(money(x.price*Number(x.item.qty)))}${x.date?' · '+esc(fmtDate(x.date)):''}</div></div><button class="btn compact" data-act="shopedit" data-id="${esc(x.item.id)}">Modifica</button></div>${x.item.preferred_store?'<div class="small muted">Negozio scelto manualmente</div>':''}${x.item.preferred_store&&x.best&&x.price!==null&&x.price>x.best.price+.004?`<div class="small muted">Alternativa: ${esc(x.best.store)} · ${esc(money(x.best.price*Number(x.item.qty)))}</div>`:''}</div>`;
  return `<div class="stack"><div class="card bankhero"><div class="eyebrow">Lista della spesa</div><div class="big">${esc(money(total))}</div><div class="small">Stima articoli da acquistare · ${remaining.length} da spuntare${remaining.length-priced.length?' · '+(remaining.length-priced.length)+' senza prezzo':''}</div></div><div class="card"><div class="sectionheading"><h3>Checklist per negozio</h3><button class="btn primary compact" data-act="shopadd">+ Articolo</button></div><p class="small muted">Consiglio basato sull'ultimo prezzo registrato per negozio, non su offerte in tempo reale. Spostamenti esclusi.</p>${[...groups].sort((a,b)=>a[0].localeCompare(b[0])).map(([store,xs])=>`<div class="shopgroup"><h4>${esc(store)}</h4>${xs.map(card).join('')}</div>`).join('')||'<p class="muted">La lista è vuota. Aggiungi un articolo dal catalogo o manualmente.</p>'}${list.some(x=>x.done)?'<button class="btn" data-act="shopclear">Rimuovi acquistati</button>':''}</div><div class="card"><h3>Catalogo e confronto prezzi</h3><p class="small muted">Articoli degli scontrini salvati, raggruppati per nome e unità. Verifica marca e formato; sconti separati esclusi. Prezzi in CHF.</p><input class="t" id="shopSearch" type="search" value="${esc(S.shopQuery||'')}" placeholder="Cerca articolo"><div id="shopCatalog">${shopCatalogRows(shown)}</div></div></div>`;
}
function shopCatalogRows(list){return list.map(p=>{const opts=latestStorePrices(p),best=opts[0];return `<div class="catalog-row"><div><b>${esc(p.name)}</b><div class="small muted">${p.buys.length} acquisti · ${best?esc(best.store+' · '+money(best.price)+unitSuffix(p.unit)+' · '+fmtDate(best.date)):'Negozio non noto'}${p.buys.length>1?' · '+(p.change>0?'+':'')+Math.round(p.change*100)+'%':''}</div></div><div class="catalog-actions"><button class="btn compact" data-act="price" data-k="${esc(p.key)}">Storico</button><button class="btn primary compact" data-act="shopadd" data-k="${esc(p.key)}" aria-label="Aggiungi ${esc(p.name)}">+</button></div></div>`}).join('')||'<p class="small muted">Nessun articolo trovato.</p>';}
function openShop(item,p){
  const edit=!!item; const row=item||{name:p?.name||'',product_key:p?.key||'',qty:1,unit:p?.unit||'pz',preferred_store:'',done:false};
  const stores=[...new Set(S.receipts.map(r=>r.store).filter(Boolean))].sort();
  const l=layer(`<div class="backdrop" data-close="1"><div class="dialog" role="dialog" aria-modal="true"><h2>${edit?'Modifica articolo':'Aggiungi alla lista'}</h2><label class="f">Articolo<input class="t" id="shopName" maxlength="120" value="${esc(row.name)}"></label><div class="fields"><label class="f">Quantità<input class="t" id="shopQty" type="number" min="0.001" step="0.001" value="${esc(row.qty)}"></label><label class="f">Unità<select class="t" id="shopUnit">${['pz','kg','l'].map(u=>`<option ${u===row.unit?'selected':''}>${u}</option>`).join('')}</select></label></div><label class="f">Negozio preferito (vuoto = automatico)<input class="t" id="shopStore" maxlength="120" list="shopStores" value="${esc(row.preferred_store)}"><datalist id="shopStores">${stores.map(s=>`<option value="${esc(s)}"></option>`).join('')}</datalist></label><div class="small muted">Puoi scegliere un negozio anche se costa di più.</div><button class="btn primary" id="shopSave">Salva articolo</button>${edit?'<button class="btn danger" id="shopDelete">Elimina articolo</button>':''}<button class="btn" data-close="1">Annulla</button></div></div>`);
  backdropClose(l); $('shopSave').onclick=async()=>{const name=$('shopName').value.trim(), qty=Number($('shopQty').value),unit=$('shopUnit').value, store=$('shopStore').value.trim();if(!name||!Number.isFinite(qty)||qty<=0||qty>999999){toast('Inserisci un nome e una quantità valida.');return;}const b=$('shopSave');b.disabled=true;const data={household_id:S.house.id,name,product_key:shopKey(name,unit),qty,unit,preferred_store:store};await shopMutation(edit?sb.from('shopping_items').update(data).eq('id',item.id):sb.from('shopping_items').insert(data),true);if(b.isConnected)b.disabled=false;};
  if(edit)$('shopDelete').onclick=()=>shopMutation(sb.from('shopping_items').delete().eq('id',item.id),true);
}
async function shopMutation(request,close=false){try{const {error}=await request;if(error)throw error;await loadShopping();if(close)closeLayer();render();}catch(e){toast('Lista: '+errMsg(e));}}
function shoppingAction(el,a){
  const item=(S.shopping||[]).find(x=>x.id===el.dataset.id);
  if(a==='shopadd')openShop(null,priceHistory().find(p=>p.key===el.dataset.k));
  else if(a==='shopedit'&&item)openShop(item);
  else if(a==='shopcheck'&&item){el.disabled=true;shopMutation(sb.from('shopping_items').update({done:!item.done}).eq('id',item.id)).finally(()=>{el.disabled=false;});}
  else if(a==='shopclear')confirmDialog('Rimuovere gli acquistati?','Gli articoli restano nello storico degli scontrini.','Rimuovi',()=>shopMutation(sb.from('shopping_items').delete().eq('household_id',S.house.id).eq('done',true),true));
}
function financeCharts(){
  const rs=inMonth(S.month), paid=[0,0],owed=[0,0],cats=new Map();
  for(const r of rs){const s=sums(r);paid[r.paid_by===1?1:0]+=s.tot;for(let i=0;i<2;i++)owed[i]+=s.p[i]+s.shared*shareOf(r,i);for(const l of r.lines||[]){const k=validCat(l.cat);cats.set(k,(cats.get(k)||0)+num(l.amount));}}
  const total=paid[0]+paid[1], max=Math.max(1,...paid,...owed);const N=names(),entries=[...cats].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),catTotal=entries.reduce((a,x)=>a+x[1],0);
  let pos=0;const stops=entries.map(([k,v])=>{const start=pos;pos+=v/catTotal*100;return `${catColor(k)} ${start}% ${pos}%`}).join(',');
  return `<div class="card"><h3>Spese del mese · tutte le categorie</h3><div class="big">${esc(money(total))}</div><div class="small muted">Pagamenti anticipati e quota effettiva (personali + comuni)</div><div class="financebars">${N.map((n,i)=>`<div><b>${esc(n)}</b><div class="small muted">Pagato ${esc(money(paid[i]))}</div><div class="fintrack"><div style="width:${Math.max(0,paid[i])/max*100}%;background:var(--p${i})"></div></div><div class="small muted">Quota ${esc(money(owed[i]))}</div><div class="fintrack"><div style="width:${Math.max(0,owed[i])/max*100}%;background:var(--p${i});opacity:.45"></div></div></div>`).join('')}</div></div><div class="card"><h3>Dove spendiamo di più</h3>${entries.length?`<div class="donut" role="img" aria-label="Distribuzione categorie positive" style="background:conic-gradient(${stops})"><div><strong>${Math.round(entries[0][1]/catTotal*100)}%</strong><small>${esc(catName(entries[0][0]))}</small></div></div>${entries.map(([k,v])=>`<div class="kv"><span><i class="dot" style="background:${catColor(k)}"></i> ${esc(catName(k))}</span><b>${esc(money(v))}</b></div>`).join('')}<div class="small muted">Distribuzione delle categorie con saldo positivo, al netto degli sconti attribuiti.</div>`:'<div class="muted">Nessuna spesa positiva nel mese.</div>'}</div>`;
}
