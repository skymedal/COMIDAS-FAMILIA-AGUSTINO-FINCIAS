/* Comidas Familia v6 · almacén de datos
   - Los datos viven en memoria; localStorage es la copia del dispositivo y Firestore la de la familia.
   - Mismas claves y mismo documento (families/{id}/data/state) que la beta 5.x: las dos versiones conviven.
   - Novedades frente a la beta:
     · Se lee y parsea cada dato una sola vez (la beta hacía JSON.parse en cada consulta, cientos por clic).
     · Solo se suben a la nube los campos que han cambiado (update), no el documento entero:
       si dos personas tocan cosas distintas a la vez, ya no se pisan.
     · Se ignoran los ecos de nuestros propios guardados y no se redibuja si no ha cambiado nada.
     · Borrar marcas de la compra, el menú del cole o hacer reset ahora también se sincroniza. */

const K = {};
const KEY_NAMES = ["current","weeks","school","checks","favorites","rules","restrictions","ratings","catalog"];
const SYNCED = ["weeks","school","checks","favorites","rules","restrictions","ratings","catalog"];
const CACHE = new Map();
const DIRTY = new Set();
let FAMILY = null, USER = null, db = null, cloudReady = false, cloudSaveTimer = null, unsubState = null;
let currentWeekStart = monday(new Date());

function useFamilyKeys(fid){ KEY_NAMES.forEach(n => K[n] = `cf_${fid}_${n}`); CACHE.clear(); DIRTY.clear(); }

function readKey(n){
  if(!CACHE.has(n)){
    let v = null;
    try { v = JSON.parse(localStorage.getItem(K[n]) || "null"); } catch(e) { v = null; }
    CACHE.set(n, v);
  }
  return CACHE.get(n);
}
function writeLocal(n, v){
  CACHE.set(n, v);
  try { localStorage.setItem(K[n], JSON.stringify(v)); } catch(e) { console.warn("localStorage", e); }
}
function writeKey(n, v){ writeLocal(n, v); if(SYNCED.includes(n)){ DIRTY.add(n); scheduleCloudSave(); } }

function getWeeks(){ return readKey("weeks") || {}; }
function setWeeks(w){ writeKey("weeks", w); }
function getSchool(){ return readKey("school") || null; }
function setSchool(s){ writeKey("school", s || null); }
function getChecks(){ return readKey("checks") || {}; }
function setChecks(c){ writeKey("checks", c); }
function getFavs(){ return readKey("favorites") || {}; }
function setFavs(f){ writeKey("favorites", f); }
function getRules(){ let r = readKey("rules"); if(!Array.isArray(r)){ r = [...BASE_RULES]; writeLocal("rules", r); } return r; }
function setRules(r){ writeKey("rules", r); }
function getRestrictions(){ let r = readKey("restrictions"); if(!Array.isArray(r)){ r = [...BASE_RESTRICTIONS]; writeLocal("restrictions", r); } return r; }
function setRestrictions(r){ writeKey("restrictions", r); }
function getRatings(){ const r = readKey("ratings"); return r && typeof r === "object" ? r : {}; }
function setRatings(r){ writeKey("ratings", r); }
function getCatalog(){ let c = readKey("catalog"); if(!Array.isArray(c) || !c.length){ c = baseCatalog(); writeLocal("catalog", c); } else { const dd = dedupeCatalog(c); if(dd){ c = dd; setCatalog(c); } } return c; }
function setCatalog(c){ writeKey("catalog", c); }

function ratingOf(d){ return (getRatings()[dishId(d)] || {}).v || 0; }
function setRating(dish, v){
  const r = getRatings(), id = dishId(dish);
  if(!id) return 0;
  if(r[id] && r[id].v === v) delete r[id];
  else r[id] = { name: dish.name, group: dish.group || "", items: dish.items || [], v, at: new Date().toISOString() };
  setRatings(r);
  return r[id] ? v : 0;
}
function isFav(dish){ return !!getFavs()[dishId(dish)]; }

function persistCurrentWeek(){ if(K.current) writeLocal("current", key(currentWeekStart)); }
function loadCurrentWeek(){ currentWeekStart = parseDate(readKey("current")) || monday(new Date()); }

/* Copia profunda de unos campos, para poder deshacer */
function snapshotKeys(names){ const o = {}; names.forEach(n => o[n] = JSON.parse(JSON.stringify(readKey(n) ?? null))); return o; }
function restoreKeys(snap){ Object.entries(snap).forEach(([n, v]) => writeKey(n, v)); }

/* ===== Nube ===== */
function stateRef(){ return db.collection("families").doc(FAMILY.id).collection("data").doc("state"); }
function setSyncStatus(text, kind){ const el = document.getElementById("syncStatus"); if(el){ el.textContent = plain(text); el.dataset.kind = kind || ""; } }
function fullState(){ return { weeks:getWeeks(), school:getSchool(), checks:getChecks(), favorites:getFavs(), rules:getRules(), restrictions:getRestrictions(), ratings:getRatings(), catalog:getCatalog(), updatedAt:new Date().toISOString() }; }
const GETTERS = { weeks:getWeeks, school:getSchool, checks:getChecks, favorites:getFavs, rules:getRules, restrictions:getRestrictions, ratings:getRatings, catalog:getCatalog };

function scheduleCloudSave(){
  if(!cloudReady || !FAMILY || !db) return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(flushCloudSave, 600);
}
async function flushCloudSave(){
  if(!DIRTY.size || !FAMILY || !db) return;
  const fields = [...DIRTY]; DIRTY.clear();
  const patch = { updatedAt: new Date().toISOString() };
  fields.forEach(n => patch[n] = GETTERS[n]());
  setSyncStatus(navigator.onLine === false ? "📴 Sin conexión · se guardará al volver" : "☁️ Guardando…", "busy");
  try {
    await stateRef().update(patch);
    setSyncStatus("✅ Sincronizado", "ok");
  } catch(e) {
    if(e && e.code === "not-found"){
      try { await stateRef().set(fullState()); setSyncStatus("✅ Sincronizado", "ok"); return; } catch(e2) { e = e2; }
    }
    console.error(e);
    fields.forEach(n => DIRTY.add(n));
    setSyncStatus("⚠️ No se pudo guardar en la nube · reintentando", "err");
    clearTimeout(cloudSaveTimer); cloudSaveTimer = setTimeout(flushCloudSave, 5000);
  }
}
window.addEventListener("online", () => { if(DIRTY.size) scheduleCloudSave(); });
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "hidden" && DIRTY.size){ clearTimeout(cloudSaveTimer); flushCloudSave(); } });

function startCloudSync(onChange){
  if(unsubState) unsubState();
  unsubState = stateRef().onSnapshot({ includeMetadataChanges: false }, snap => {
    if(!snap.exists){ setSyncStatus("☁️ Subiendo datos iniciales…", "busy"); SYNCED.forEach(n => DIRTY.add(n)); scheduleCloudSave(); return; }
    if(snap.metadata.hasPendingWrites) return; // eco de un guardado nuestro
    const data = snap.data(); let changed = false;
    SYNCED.forEach(n => {
      if(DIRTY.has(n)) return;                  // hay cambios locales sin subir: mandan los nuestros
      if(!(n in data)) return;
      if(n === "catalog" && !(Array.isArray(data.catalog) && data.catalog.length)) return;
      const incoming = data[n] === undefined ? null : data[n];
      if(JSON.stringify(incoming) === JSON.stringify(readKey(n))) return;
      writeLocal(n, incoming); changed = true;
    });
    setSyncStatus(snap.metadata.fromCache ? "📴 Sin conexión · usando datos guardados" : "✅ Sincronizado", snap.metadata.fromCache ? "busy" : "ok");
    if(changed) onChange();
  }, err => { console.error(err); setSyncStatus("⚠️ Sin conexión a la nube", "err"); });
}
function stopCloudSync(){ if(unsubState){ unsubState(); unsubState = null; } }
