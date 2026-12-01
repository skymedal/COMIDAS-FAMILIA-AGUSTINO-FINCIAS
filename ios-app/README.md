# Comidas Familia · app de iOS

Es la web v6 metida en una app nativa con [Capacitor](https://capacitorjs.com). Usa la misma familia y los mismos datos que la web.
Firebase y el lector de PDF van dentro de la app, así que abre aunque no haya conexión.
El login de Google es el nativo de iOS: Google no deja iniciar sesión en ventanas web dentro de apps.

## Lo que necesitas
- Un **Mac** con **Xcode 16.3 o posterior** (gratis en la App Store) y **Node.js 20 o posterior** (nodejs.org).
- Tu **Apple ID**.
  - Gratis: instalas la app en tu iPhone, pero caduca a los 7 días y hay que volver a darle ▶ desde Xcode.
  - Apple Developer Program (99 €/año): sin caducidad y con TestFlight para instalarla en los iPhone de la familia.

## Paso 1 · Registrar la app de iOS en Firebase (una sola vez, unos 5 minutos)
1. Entra en [console.firebase.google.com](https://console.firebase.google.com) y abre el proyecto **comidas-familia**.
2. Ve a ⚙️ **Configuración del proyecto** → **Tus apps** → **Añadir app** → **iOS**.
3. En «ID del paquete de Apple» pon exactamente: `com.agustinofincias.comidas`. Ponle de apodo «Comidas iOS».
4. Descarga **GoogleService-Info.plist**. Los demás pasos del asistente de Firebase sáltatelos.
5. Comprueba que en **Authentication → Método de acceso**, **Google** sigue activado. Ya lo está para la web.

## Paso 2 · Preparar el proyecto en el Mac
```bash
cd ios-app
npm install
cp ~/Downloads/GoogleService-Info.plist ios/App/App/
npm run configurar-google   # pone el identificador de Google en Info.plist
npm run sync                # copia la web v6 dentro de la app
npm run open                # abre Xcode
```

## Paso 3 · Instalar en tu iPhone desde Xcode
1. Conecta el iPhone por cable. En el iPhone: **Ajustes → Privacidad y seguridad → Modo desarrollador** → activar (pide reiniciar).
2. En Xcode, a la izquierda, pulsa **App** (el icono azul). Después ve a **Signing & Capabilities** → **Team** → elige tu Apple ID (o «Add an Account…»).
   - Si dice que el identificador ya está cogido, cambia el *Bundle Identifier* (por ejemplo `com.tunombre.comidas`) y repite el paso 1 con ese mismo ID.
3. Arriba, elige tu iPhone como destino y pulsa ▶.
   La primera vez Xcode descarga Firebase y Google Sign-In, y tarda unos minutos.
4. Con Apple ID gratis, en el iPhone: **Ajustes → General → VPN y gestión de dispositivos** → confía en tu cuenta.

## Actualizar la app cuando cambie la web
```bash
npm run sync
```
Luego, ▶ en Xcode. Para TestFlight: **Product → Archive → Distribute App**. Antes, sube *Version/Build* en Xcode.

## Si algo falla
| Síntoma | Solución |
|---|---|
| `GoogleService-Info.plist not found` al compilar | Falta el paso 2 (`cp …` y `npm run configurar-google`). |
| Al pulsar «Entrar con Google» se cierra o no pasa nada | El ID del paquete de Firebase y el de Xcode no coinciden, o no se ejecutó `npm run configurar-google`. |
| `No such module` o errores de paquetes en Xcode | **File → Packages → Reset Package Caches**. Si sigue, ejecuta `npm install && npm run sync`. |
| La app sale en blanco | Ejecuta `npm run sync` antes de darle a ▶. |

## Sin Mac: como app web en el iPhone
En el iPhone, abre la web v6 en **Safari** → botón Compartir → **Añadir a pantalla de inicio**.
Queda con icono y a pantalla completa, y abre sin conexión. No necesitas Xcode ni la App Store.
