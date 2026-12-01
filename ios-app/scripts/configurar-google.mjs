// Lee ios/App/App/GoogleService-Info.plist (descargado de Firebase) y pone su REVERSED_CLIENT_ID
// en Info.plist, que es lo que necesita el login de Google en iOS.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const gs = join(root, "ios/App/App/GoogleService-Info.plist"), info = join(root, "ios/App/App/Info.plist");
const appId = JSON.parse(readFileSync(join(root, "capacitor.config.json"), "utf8")).appId;
if (!existsSync(gs)) { console.error(`✗ Falta ${gs}\n  Descárgalo de Firebase (Configuración del proyecto → Tus apps → app de iOS) y ponlo ahí.`); process.exit(1); }
const plist = readFileSync(gs, "utf8");
const val = k => (plist.match(new RegExp(`<key>${k}</key>\\s*<string>([^<]+)</string>`)) || [])[1];
const reversed = val("REVERSED_CLIENT_ID"), bundle = val("BUNDLE_ID");
if (!reversed) { console.error("✗ GoogleService-Info.plist no tiene REVERSED_CLIENT_ID. Activa Google en Firebase → Authentication → Método de acceso y vuelve a descargarlo."); process.exit(1); }
if (bundle && bundle !== appId) console.warn(`⚠ El plist es para «${bundle}» pero la app es «${appId}». En Firebase registra la app de iOS con «${appId}».`);
let s = readFileSync(info, "utf8");
s = s.replace(/<string>(REEMPLAZAR_REVERSED_CLIENT_ID|com\.googleusercontent\.apps\.[^<]+)<\/string>/, `<string>${reversed}</string>`);
writeFileSync(info, s);
console.log(`✓ Login de Google configurado (${reversed})`);
