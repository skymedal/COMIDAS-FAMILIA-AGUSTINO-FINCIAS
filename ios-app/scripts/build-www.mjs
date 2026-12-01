// Copia la web v6 a www/ para empaquetarla dentro de la app de iOS.
// Firebase, pdf.js y Capacitor van dentro de la app: abre aunque no haya conexión.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const repo = join(root, ".."), out = join(root, "www"), nm = join(root, "node_modules");
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "vendor"), { recursive: true });
cpSync(join(repo, "v6"), out, { recursive: true });
rmSync(join(out, "sw.js"), { force: true }); // dentro de la app no hace falta service worker
cpSync(join(repo, "icon.svg"), join(out, "icon.svg"));
cpSync(join(repo, "apple-touch-icon.png"), join(out, "apple-touch-icon.png"));
const vendor = {
  "firebase-app-compat.js": "firebase/firebase-app-compat.js",
  "firebase-auth-compat.js": "firebase/firebase-auth-compat.js",
  "firebase-firestore-compat.js": "firebase/firebase-firestore-compat.js",
  "pdf.min.js": "pdfjs-dist/build/pdf.min.js",
  "pdf.worker.min.js": "pdfjs-dist/build/pdf.worker.min.js",
  "capacitor.js": "@capacitor/core/dist/capacitor.js",
};
for (const [name, from] of Object.entries(vendor)) cpSync(join(nm, from), join(out, "vendor", name));
let html = readFileSync(join(out, "index.html"), "utf8")
  .replaceAll('"../icon.svg"', '"icon.svg"')
  .replaceAll('"../apple-touch-icon.png"', '"apple-touch-icon.png"')
  .replace(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/[\d.]+\/pdf\.min\.js/, "vendor/pdf.min.js")
  .replace(/https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z]+-compat\.js)/g, "vendor/$1")
  .replace('<script src="js/data.js" defer></script>', '<script src="vendor/capacitor.js" defer></script>\n<script>window.PDF_WORKER_SRC="vendor/pdf.worker.min.js";</script>\n<script src="js/data.js" defer></script>')
  .replace(/<link rel="manifest"[^>]*>\n?/, "");
if (/https:\/\/(www\.gstatic|cdnjs)/.test(html)) throw new Error("Queda algún script externo en index.html");
writeFileSync(join(out, "index.html"), html);
console.log("www/ listo a partir de v6/ (con Firebase, pdf.js y Capacitor dentro)");
