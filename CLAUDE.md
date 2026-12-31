# Comidas Familia: cómo trabajar en este repo

Reglas de trabajo adaptadas de [andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills), inspiradas en las observaciones de Andrej Karpathy. En cambios triviales, usa el sentido común.

## 1. Piensa antes de programar

- Di en voz alta lo que das por supuesto. Si dudas, pregunta.
- Si una petición se puede entender de dos formas, enséñalas; no elijas en silencio.
- Si hay una solución más sencilla, propónla aunque no sea la pedida.
- Kike no es programador: explica en español, sin jerga, y di qué va a notar en la app.

## 2. Lo más simple que funcione

- Nada que no se haya pedido: ni opciones extra, ni «por si acaso».
- Sin frameworks, sin paso de compilación y sin librerías nuevas. La web es HTML, CSS y JavaScript a pelo.
- Si salen 200 líneas y bastaban 50, reescríbelo.

## 3. Cambios quirúrgicos

- Toca solo lo necesario. Cada línea cambiada debe venir de la petición.
- Respeta el estilo que ya hay, aunque tú lo harías de otra forma.
- Si ves código muerto o un fallo ajeno al encargo, avísalo; no lo arregles por tu cuenta.
- Limpia solo lo que tu propio cambio haya dejado sin uso.

## 4. Trabaja con un objetivo comprobable

- Antes de empezar, di cómo se sabrá que está bien.
- Si es un fallo, reprodúcelo primero y luego arréglalo.
- No digas «listo» sin haberlo abierto. Di también lo que no has podido probar.

## Mapa del repo

| Carpeta | Qué es |
|---|---|
| `/` | Versión 4, sin login. Retirada: ya no sincroniza |
| `/beta/` | Versión 5, con login |
| `/v6/` | Versión en uso. La app de iOS (`/ios-app/`) se construye copiando esta carpeta |
| `/v6-1/` | Diseño nuevo, en pruebas. Los cambios de diseño van aquí |

En `v6/js/` y `v6-1/js/`: `data` (platos base), `util` (fechas y texto), `store` (datos y nube), `engine` (elige comidas y cenas), `school` (lee el PDF del cole), `pdf` (exporta) y `app` (interfaz).

## Lo que no se rompe

- **Datos compartidos.** Beta, v6 y v6-1 usan el mismo documento de Firestore, `families/{id}/data/state`. No cambies nombres ni formato de los campos sin acordarlo: afectaría a familias reales en todas las versiones.
- **El motor.** `engine.js` decide los menús. Un cambio de diseño no lo toca.
- **Reglas de cena** (van en `engine.js`):
  - Si en el cole hubo pescado, de cena carne; si hubo carne, pescado o huevo. Si hubo dos (carne y pescado), la que falta: huevo.
  - Algún día de la semana se cena pescado.
  - La cena de un día y la comida del siguiente no repiten lo mismo.
  - No se comen y cenan hidratos el mismo día.
  - Si un día es fiesta o no sale en el menú del cole, el cole va vacío y sin avisos; comida y cena solo tienen que encajar en la semana.
- **Nombres de platos.** « + » separa primero y segundo; la guarnición va con «con» y es el mismo plato. En pantalla se usan `courses()` y `dishHtml()` (v6-1).
- **Deshacer.** Lo que borra o cambia el menú pasa por `undoable()`.
- **Seguridad.** Los permisos están en `firestore.rules` y se publican a mano en Firebase. El repo es público: nada de contraseñas ni datos de familias.

## Antes de dar algo por terminado

1. Ábrelo en modo prueba (`?demo=1`) a 390 px y a 1280 px de ancho, en claro y en oscuro.
2. Genera una semana, cambia un plato, deshaz, bloquea y marca algo en la compra. Sin errores en la consola.
3. Nada se sale por los lados.
4. Si toca login, sincronización o el PDF del cole, pide a Kike que lo pruebe con su cuenta.
5. Al publicar, sube `APP_VERSION` en `js/app.js` y `CACHE_VERSION` en `sw.js`, para que los móviles cojan la versión nueva.

GitHub Pages publica lo que se sube a `main`. Consulta antes de subir cambios a `/v6/`.
