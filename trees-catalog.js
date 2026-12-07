'use strict';
// Pure selection rules are also used by the automated catalogue checks.
function normalizeTreeSearch(text){return String(text).toLowerCase().replace(/ё/g,'е').replace(/[\s–—-]+/g,'');}
function eligibleTreeVariants(variants, height, budget) {
  return variants
    .map((variant, index) => ({...variant, index}))
    .filter(variant => !variant.soldOut && (!height || variant.height === Number(height)) &&
      (!budget || (variant.price > 0 && variant.price <= Number(budget))));
}
if(typeof module!=='undefined'&&module.exports)module.exports={normalizeTreeSearch,eligibleTreeVariants};
if(typeof document!=='undefined'){
const cards=[...document.querySelectorAll('.tree-product')];
const grid=document.querySelector('.tree-grid');
const height=document.getElementById('tree-height'),budget=document.getElementById('tree-budget'),search=document.getElementById('tree-search'),sort=document.getElementById('tree-sort');
const type=document.getElementById('tree-type');
const filterSummary = document.getElementById('shop-filter-selection');
const queryOptions=new URLSearchParams(window.location.search);
let catalogCity = queryOptions.get('delivery_city');
try {
  if (catalogCity === null) catalogCity = sessionStorage.getItem('sezonchik.deliveryCity');
} catch (_) {}
catalogCity = catalogCity?.trim().slice(0, 100);
const catalogDestination = document.getElementById('catalog-destination');
if (catalogCity && catalogDestination) {
  const cityKey = catalogCity.toLocaleLowerCase('ru-RU').replace(/[^а-яё]/g, '');
  if (['комсомольск', 'комсомольскнаамуре'].includes(cityKey)) {
    catalogDestination.textContent = 'Комсомольск-на-Амуре · доставка 0 ₽ до пункта выдачи ТК · срок уточним';
  } else if (cityKey === 'биробиджан') {
    catalogDestination.textContent = 'Биробиджан · доставка из Хабаровска 0 ₽ · срок уточним';
  } else {
    catalogDestination.textContent = 'Город доставки: ' + catalogCity;
  }
  catalogDestination.hidden = false;
}
const requestedModel=queryOptions.get('model_search'); if(requestedModel && search) search.value=requestedModel.slice(0,120);
const urlType=queryOptions.get('type');if(type&&['lit','snow','mixed'].includes(urlType))type.value=urlType;
const urlHeight=queryOptions.get('height');if(urlHeight&&[...height.options].some(o=>o.value===urlHeight))height.value=urlHeight;
const urlBudget=queryOptions.get('budget');if (/^[1-9]\d{0,6}$/.test(urlBudget ?? '')) budget.value = urlBudget;
const urlSort = queryOptions.get('sort');
let sortOverride = [...sort.options].some(option => option.value === urlSort) ? urlSort : null;
const models = cards.map((card, index) => {
  const select = card.querySelector('select');
  const link = card.querySelector('.tree-order');
  return {
    card, index, select, link,
    soon: card.classList.contains('tree-coming-soon'),
    details: [...card.querySelectorAll('.shop-model-link, .v102-details-link')],
    heightLabel: card.querySelector('.shop-card-height'),
    price: card.querySelector('.tree-price'),
    spec: card.querySelector('.shop-variant-spec'),
    name: card.querySelector('h2').textContent,
    code: link.dataset.code,
    variants: [...select.options].map(option => ({ height: parseInt(option.textContent, 10), price: Number(option.value), soldOut: option.dataset.stock === "sold-out" }))
  };
});
const favoritesKey = 'sezonchik.catalog.favorites.v1';
let favorites = new Set();
try {const saved = JSON.parse(localStorage.getItem(favoritesKey) || '[]'); if (Array.isArray(saved)) favorites = new Set(saved.filter(id => models.some(m => m.card.id === id)));} catch (_) {}
let favoritesOnly = false;
const favoritesFilter = document.getElementById('sc-favorites-filter');
function syncFavorites() {
  if (favoritesFilter) {favoritesFilter.textContent = (favoritesOnly ? '✓ ' : '♡ ') + 'Избранное (' + favorites.size + ')'; favoritesFilter.setAttribute('aria-pressed', String(favoritesOnly));}
  for (const model of models) {const b = model.card.querySelector('.sc-card-favorite'); if (!b) continue; const on = favorites.has(model.card.id); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '♥ В избранном' : '♡ В избранное';}
}
function syncSizeButtons(model) {
  if (!model.sizeButtons) return;
  model.sizeButtons.forEach((b, i) => {const option = model.select.options[i]; const sold = model.variants[i].soldOut; b.hidden = option.hidden && !sold; b.disabled = option.disabled || sold || !(model.variants[i].price > 0); b.setAttribute('aria-pressed', String(i === model.select.selectedIndex));});
}
// Count only explicit size choices, not catalog filters or booking deep links.
function trackSizeChoice(model, index) {
  if (queryOptions.get('orders_test') === '1') return;
  const variant = model.variants[index];
  if (!variant || variant.soldOut || !(variant.price > 0) || model.soon) return;
  try { if (typeof window.ym === 'function') window.ym(110645856, 'reachGoal', 'sc_funnel_size_choice', { model: model.code, height: variant.height }); } catch (_) {}
}
models.forEach(model => {
  const label = model.select.closest('.sc-card-size-select');
  if (label) {
    const group = document.createElement('div'); group.className = 'sc-card-size-picker';
    const heading = document.createElement('span'); heading.className = 'sc-card-size-title'; heading.textContent = 'Высота, см'; group.append(heading);
    const sizes = document.createElement('div'); sizes.className = 'sc-card-size-buttons'; sizes.setAttribute('role','group'); sizes.setAttribute('aria-label','Высота ёлки ' + model.name);
    model.sizeButtons = model.variants.map((v, i) => {const b = document.createElement('button'); b.type = 'button'; b.textContent = String(v.height); b.setAttribute('aria-label', v.height + ' см' + (v.soldOut ? ', распродана' : ', ' + v.price.toLocaleString('ru-RU') + ' ₽')); if(v.soldOut) b.classList.add('sc-size-sold'); b.addEventListener('click', (event) => {if (b.disabled || model.select.options[i].disabled) return; if (event.isTrusted && model.select.selectedIndex !== i) trackSizeChoice(model, i); model.select.selectedIndex = i; model.select.dispatchEvent(new Event('change', {bubbles:true})); b.focus({preventScroll:true});}); sizes.append(b); return b;});
    group.append(sizes); label.after(group); label.hidden = true; syncSizeButtons(model);
  }
  model.card.querySelector('.sc-card-favorite')?.addEventListener('click', () => {const id = model.card.id; if (favorites.has(id)) favorites.delete(id); else favorites.add(id); try {localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));} catch (_) {} syncFavorites(); if(favoritesOnly) applyFilters();});
});
if (favoritesFilter) {favoritesFilter.hidden = false; favoritesFilter.addEventListener('click', () => {favoritesOnly = !favoritesOnly; syncFavorites(); applyFilters();});}
syncFavorites();
function updatePrice(model){syncSizeButtons(model);if(model.soon){const variant=model.variants[model.select.selectedIndex];model.price.textContent='Цена после поступления';model.link.href='https://wa.me/79990821045?text='+encodeURIComponent('Здравствуйте! Подскажите, когда появится ёлка «'+model.name+'», '+model.code+', '+variant.height+' см?');return;}const variant=model.variants[model.select.selectedIndex];const option=model.select.options[model.select.selectedIndex];
if (model.heightLabel) model.heightLabel.textContent = variant.height + ' см';
if (model.spec) {
  model.spec.textContent = option.dataset.diameter
    ? 'Диаметр ' + option.dataset.diameter + ' см'
    : 'Диаметр уточним';
  if (option.dataset.stock === 'in-stock') model.spec.textContent += ' · в наличии';
  else model.spec.textContent += ' · наличие уточним';
}
for (const link of model.details) {
  const address = new URL(link.href);
  address.searchParams.set('size', variant.height);
  if (catalogCity) address.searchParams.set('delivery_city', catalogCity);
  link.href = address.href;
}
if (!(variant.price > 0)) {
  model.price.textContent = 'Цена по запросу';
  model.link.href = 'https://wa.me/79990821045?text=' + encodeURIComponent(
    'Здравствуйте! Подскажите цену и наличие ёлки «' + model.name + '», артикул ' + model.code + ', ' + variant.height + ' см.'
  );
  return;
}
const current = variant.price.toLocaleString('ru-RU') + ' ₽';
model.price.replaceChildren();
const amount = document.createElement('span');
amount.className = 'tree-price-current sc-price-now';
amount.textContent = current;
model.price.append(amount);
model.link.href='https://t.me/sezonchik_dv?text='+encodeURIComponent(model.card.classList.contains('tree-product-vk')?'Здравствуйте! Интересует ёлка «'+model.name+'», '+model.code+', '+variant.height+' см. В ВК указана цена '+variant.price.toLocaleString('ru-RU')+' ₽. Подтвердите, пожалуйста, актуальную цену и наличие.':'Здравствуйте! Интересует ёлка «'+model.name+'», '+model.code+', '+variant.height+' см, цена '+variant.price.toLocaleString('ru-RU')+' ₽. Подскажите наличие.');}
function arrange() {
  if (filterSummary) {
    const labels = [height.selectedOptions[0].textContent.trim(), sort.selectedOptions[0].textContent.trim()];
    if (type?.value) labels.push(type.selectedOptions[0].textContent.trim());
    if (budget.value) labels.push('До ' + Number(budget.value).toLocaleString('ru-RU') + ' ₽');
    if (search.value.trim()) labels.push('Поиск по названию');
    filterSummary.textContent = labels.join(' · ');
  }
  const direction = sort.value === 'asc' ? 1 : sort.value === 'desc' ? -1 : 0;
  [...models].sort((a, b) => {
    if (a.soon !== b.soon) return Number(a.soon) - Number(b.soon);
    if (sort.value === 'hits') {
      const hits = new Set(['Селена','Стелла','Адель','Гармония','Императрица','Жемчужина','Грация','Метелица']);
      return Number(hits.has(b.name.trim())) - Number(hits.has(a.name.trim())) || a.index - b.index;
    }
    if (!direction) return a.index - b.index;
    const priceA = a.variants[a.select.selectedIndex].price;
    const priceB = b.variants[b.select.selectedIndex].price;
    return Number(!(priceA > 0)) - Number(!(priceB > 0)) ||
      (priceA - priceB) * direction || a.index - b.index;
  }).forEach(model => grid.appendChild(model.card));
}
const quickHeights = [...document.querySelectorAll('[data-quick-height]')];
function syncQuickHeights() {
  quickHeights.forEach(link => {
    if (link.dataset.quickHeight === height.value) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
}

function saveCatalogHeight(jumpToCatalog = false) {
  const url = new URL(location.href);
  if (height.value) url.searchParams.set('height', height.value);
  else url.searchParams.delete('height');
  if (jumpToCatalog) url.hash = 'tree-catalog';
  try { history.replaceState(history.state, '', url); } catch (_) {}
}

quickHeights.forEach(link => {
  link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
    event.preventDefault();
    height.value = link.dataset.quickHeight;
    saveCatalogHeight(true);
    applyFilters();
    document.getElementById('tree-catalog').scrollIntoView();
  });
});
function applyFilters() {
  syncQuickHeights();
  grid.classList.toggle('shop-height-selected', Boolean(height.value));
  sort.value = sortOverride ?? (height.value ? 'asc' : 'default');
  const query = normalizeTreeSearch(search.value);
  let count = 0;
  let previews = 0;
  models.forEach(model => {
    const eligible = eligibleTreeVariants(model.variants, height.value, budget.value);
    const terms = [model.name, model.code, model.card.dataset.originalName || ''].join(' ');
    const match = normalizeTreeSearch(terms).includes(query);
    const kind = model.card.querySelector('.tree-info p')?.textContent.toLowerCase() || '';
    const matchesType = !type?.value ||
      (type.value === 'lit' && /литая|литые|литой/.test(kind)) ||
      (type.value === 'snow' && /заснежен|снежн/.test(kind)) ||
      (type.value === 'mixed' && /комбинирован/.test(kind));
    model.card.hidden = !eligible.length || !match || !matchesType || (favoritesOnly && !favorites.has(model.card.id));
    if (eligible.length) {
      const allowed = new Set(eligible.map(variant => variant.index));
      [...model.select.options].forEach((option, index) => {
        option.disabled = option.hidden = !allowed.has(index);
      });
      if (!allowed.has(model.select.selectedIndex)) model.select.selectedIndex = eligible[0].index;
      updatePrice(model);
    }
    if (!model.card.hidden) {
      if (model.soon) previews++;
      else count++;
    }
  });
  document.getElementById('tree-count').textContent =
    (favoritesOnly ? 'В избранном по фильтрам: ' : 'Найдено моделей: ') + count + (previews ? ' · Анонсы: ' + previews : '');
  document.getElementById('tree-empty').hidden = count + previews > 0;
  arrange();
}
// Changing a size is local to the card. Only catalog controls may rearrange the grid.
models.forEach(model=>{model.select.addEventListener('change',event=>{if(event.isTrusted)trackSizeChoice(model,model.select.selectedIndex);updatePrice(model);});model.link.addEventListener('click',()=>{try{window.ym&&window.ym(110645856,'reachGoal','tree_order_click',{model:model.code,height:model.variants[model.select.selectedIndex].height});}catch(e){}});});
if(type)type.addEventListener('change',()=>{const url=new URL(location.href);if(type.value)url.searchParams.set('type',type.value);else url.searchParams.delete('type');try{history.replaceState(null,'',url.pathname+url.search+url.hash);}catch(e){}applyFilters();});
height.addEventListener('change', () => {
  saveCatalogHeight();
  applyFilters();
});
function applyBudget() {
  if (!budget.validity.valid) return;
  const url = new URL(location.href);
  if (budget.value) url.searchParams.set('budget', budget.value);
  else url.searchParams.delete('budget');
  try { history.replaceState(history.state, '', url); } catch (_) {}
  applyFilters();
}
let budgetTimer;
budget.addEventListener('input', () => {clearTimeout(budgetTimer); budgetTimer=setTimeout(applyBudget, 250);});
budget.addEventListener('change', () => {clearTimeout(budgetTimer); if(!budget.validity.valid){budget.reportValidity();return;} applyBudget();});
sort.addEventListener('change', () => {
  sortOverride = sort.value;
  const url = new URL(location.href);
  url.searchParams.set('sort', sortOverride);
  try { history.replaceState(history.state, '', url); } catch (_) {}
  arrange();
});
let timer;search.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(applyFilters,120);});document.getElementById('tree-reset').addEventListener('click',()=>{clearTimeout(timer);favoritesOnly=false;syncFavorites();height.value='';budget.value='';search.value='';sortOverride=null;if(type)type.value='';const url=new URL(location.href);['height','budget','type','sort'].forEach(key=>url.searchParams.delete(key));try{history.replaceState(history.state,'',url);}catch(e){}models.forEach(m=>m.select.selectedIndex=0);applyFilters();});applyFilters();
const viewer=document.getElementById('tree-viewer');let photos=[],photoIndex=0,photoName='',oldOverflow='';
function showPhoto(){viewer.querySelector('img').src=photos[photoIndex];viewer.querySelector('img').alt=photoName+', фото '+(photoIndex+1);viewer.querySelector('.viewer-caption').textContent=photoName+' · '+(photoIndex+1)+' / '+photos.length;viewer.querySelector('.viewer-prev').disabled=photoIndex===0;viewer.querySelector('.viewer-next').disabled=photoIndex===photos.length-1;}
if(viewer&&typeof viewer.showModal==='function'){
models.forEach(model=>{const links=[...model.card.querySelectorAll('a[href]')].filter(a=>/\.webp(?:\?|$)/.test(a.getAttribute('href')));links.forEach((link,index)=>link.addEventListener('click',event=>{event.preventDefault();photos=links.map(a=>a.href);photoIndex=index;photoName=model.name;showPhoto();oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';viewer.showModal();}));});
viewer.querySelector('.viewer-close').addEventListener('click',()=>viewer.close());viewer.addEventListener('close',()=>{document.body.style.overflow=oldOverflow;});viewer.addEventListener('click',event=>{if(event.target===viewer)viewer.close();});function previous(){if(photoIndex>0){photoIndex--;showPhoto();}}function next(){if(photoIndex<photos.length-1){photoIndex++;showPhoto();}}viewer.querySelector('.viewer-prev').addEventListener('click',previous);viewer.querySelector('.viewer-next').addEventListener('click',next);viewer.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();previous();}if(event.key==='ArrowRight'){event.preventDefault();next();}});
}
}
