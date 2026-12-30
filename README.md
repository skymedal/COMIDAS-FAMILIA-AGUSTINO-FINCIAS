# Comidas Familia

Planificador del menú semanal de la familia, cuadrado con el comedor del cole.

| Carpeta | Versión | Datos |
|---|---|---|
| `/` (raíz) | 4.x, sin login (retirada, ya no sincroniza) | `familia/estado` |
| `/beta/` | 5.2.4, login con Google y familias | `families/{id}/data/state` |
| `/v6/` | **6.0.0**, versión mejorada de la beta | el mismo que la beta |
| `/v6-1/` | **6.2.0**, la v6 con el diseño nuevo (en pruebas) | el mismo que la beta |
| `/ios-app/` | app de iOS (Capacitor) con la v6 dentro | el mismo que la beta |

## v6: qué cambia frente a la beta 5.2.4

La v6 usa **los mismos datos y el mismo Firebase** que la beta: las dos versiones conviven y se ven iguales.
El motor que decide comidas y cenas (reglas del cole, pescado, hidratos, viernes de pizza…) está copiado sin cambios.

**Más rápida**
- Solo se dibuja la pestaña visible; antes cada clic redibujaba las 7.
- Cada dato se lee una vez y queda en memoria; antes se volvía a leer y parsear cientos de veces por clic.

**Sincronización más fiable**
- Solo se suben los campos que cambian: si dos personas tocan cosas distintas a la vez, ya no se pisan.
- «Desmarcar todo», «Borrar menú escolar» y el borrado total ahora también se guardan en la nube (antes la nube los volvía a traer).
- Funciona sin conexión: la app abre offline y los cambios se suben al volver la cobertura.

**Más cómoda**
- Botón **Deshacer** tras Cambiar, Regenerar, Borrar semana, 👎, quitar favoritos, platos, reglas…
- Lista de la compra: las marcas son de cada semana, junta «huevo» y «huevos», barra de progreso y botón **Enviar lista** (WhatsApp, etc.).
- «Quiero comer…» ya no quita el favorito si el plato ya lo era.
- Avisos discretos en lugar de ventanas emergentes; flechas ← → del teclado para cambiar de semana.
- **Probar sin cuenta**: modo prueba que guarda solo en el dispositivo.

**Código ordenado**: `v6/js/` separa datos, utilidades, almacén y nube, motor, lectura del PDF del cole, exportación a PDF e interfaz.

## Publicar la v6
1. Sube la carpeta `v6/` tal cual.
2. Abre `https://<tu-usuario>.github.io/<repo>/v6/`. Si ya entrabas en la beta, entras con la misma cuenta y ves tu familia.
3. Cuando publiques cambios, sube `CACHE_VERSION` en `v6/sw.js` para que los móviles cojan la versión nueva.

No hace falta tocar las reglas de Firestore.

## App de iOS
Está en `ios-app/`. Las instrucciones paso a paso están en `ios-app/README.md` (hace falta un Mac con Xcode).
Sin Mac, en Safari: Compartir → «Añadir a pantalla de inicio».
