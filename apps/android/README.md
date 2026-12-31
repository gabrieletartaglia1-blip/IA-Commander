# App Android

Una finestra (WebView) con dentro la stessa app web del PC, `apps/web`. La parte in Java fa solo quello che una pagina non può fare:

- `LocalServer`: serve i file dell'app e le carte salvate, e fa le richieste ai siti che bloccano le pagine (CORS), da un elenco chiuso;
- `WebBridge`: le funzioni del telefono per la pagina (`apps/web/src/android.ts` le presenta come fa Electron);
- `Updater`: l'aggiornamento da dentro l'app. La pagina legge `android.json` dell'ultima Release, l'app scarica l'APK, ne controlla l'impronta e lo passa ad Android.

Con le dita si usa `apps/web/src/touch.ts`: un tocco agisce, tenere premuto apre l'anteprima.

## Costruire

Servono Java 17+ e l'SDK di Android (`ANDROID_HOME`).

```bash
npm run build                 # l'app web
cd apps/android
./gradlew assembleDebug       # app/build/outputs/apk/debug/app-debug.apk
```

`e2e.mjs` prova l'app su un emulatore; gira da solo su ogni pull request (workflow **App Android**).

## Firma e pubblicazione

La versione è quella di `apps/desktop/package.json`. Quando il workflow **App desktop** pubblica una versione, dopo l'installer per Windows aggiunge alla Release `IA-Commander-<versione>.apk` e `android.json`.

Android accetta un aggiornamento solo se è firmato con la stessa chiave dell'app installata. **Se la chiave si perde, chi ha l'app deve disinstallarla e perde i dati.** La chiave non sta nel repository. Su GitHub serve in due secret (Settings → Secrets and variables → Actions):

- `ANDROID_KEYSTORE`: il file `.jks` in base64;
- `ANDROID_KEYSTORE_PASSWORD`: la sua password.

Senza questi secret la versione per Windows esce lo stesso e quella per Android viene saltata, con un avviso.
