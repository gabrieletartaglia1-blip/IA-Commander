package io.github.gabrieletartaglia1.iacommander;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Aggiornamento da dentro l'app: scarica l'APK della nuova versione in sottofondo e lo passa ad Android.
 * Quale versione scaricare lo decide la pagina (apps/web/src/android.ts), leggendo android.json dell'ultima Release.
 * Android installa solo se l'APK è firmato con la stessa chiave dell'app che c'è già.
 */
final class Updater {
    private static final String RELEASES = "https://github.com/gabrieletartaglia1-blip/IA-Commander/releases/download/";
    private static final long FLUSH_MS = 7_000;
    private static final long SILENCE_MS = 30_000;
    /** Quando l'utente è andato a dare il permesso di installare. */
    private static final String WAITING = "attesaPermesso";
    private static final long WAITING_MS = 10 * 60_000;
    /** L'app aperta in questo momento: InstallReceiver le riferisce com'è andata. */
    static Updater current;

    private final MainActivity app;
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private String version = "";
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable silence = this::unanswered;
    /** Android sta mostrando la sua conferma. */
    private boolean confirming;
    /** La conferma di Android è comparsa in questo tentativo. */
    private boolean asked;
    private boolean visible;
    /** Android non ha risposto mentre l'app era coperta (per esempio da Play Protect). */
    private boolean late;
    /** Dopo un tentativo non riuscito si passa sempre dalla schermata di Android. */
    private volatile boolean direct = true;
    private volatile boolean installing;

    Updater(MainActivity app) {
        this.app = app;
        current = this;
    }

    void close() {
        if (current == this) current = null;
        main.removeCallbacksAndMessages(null);
        work.shutdownNow();
    }

    private File apk() {
        return new File(app.getCacheDir(), "aggiornamento.apk");
    }

    private void tell(String state, double percent, String message) {
        try {
            JSONObject s = new JSONObject().put("state", state).put("version", version).put("percent", percent);
            if (message != null) s.put("message", message);
            app.js("window.iacUpdate && window.iacUpdate(" + s + ")");
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    void download(String url, String newVersion, String sha256, long size) {
        work.execute(() -> {
            version = newVersion;
            try {
                if (!url.startsWith(RELEASES)) throw new IOException("Indirizzo dell'aggiornamento non valido");
                // Già scaricato la volta scorsa e non ancora installato.
                if (!(apk().exists() && sha256.equalsIgnoreCase(hash(apk())))) {
                    fetch(url, size);
                    if (!sha256.equalsIgnoreCase(hash(apk()))) {
                        apk().delete();
                        throw new IOException("Il file scaricato è rovinato: riprova");
                    }
                }
                tell("ready", 100, null);
            } catch (Exception e) {
                tell("error", 0, "Aggiornamento non scaricato (" + e.getMessage() + ")");
            }
        });
    }

    private void fetch(String url, long size) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(20_000);
        c.setReadTimeout(60_000);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(apk())) {
            byte[] buf = new byte[64 * 1024];
            long done = 0;
            long told = 0;
            for (int n; (n = in.read(buf)) > 0; ) {
                out.write(buf, 0, n);
                done += n;
                if (size > 0 && done - told > size / 20) {
                    told = done;
                    tell("downloading", 100.0 * done / size, null);
                }
            }
        }
    }

    private static String hash(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) {
            byte[] buf = new byte[64 * 1024];
            for (int n; (n = in.read(buf)) > 0; ) d.update(buf, 0, n);
        }
        StringBuilder s = new StringBuilder();
        for (byte b : d.digest()) s.append(String.format("%02x", b));
        return s.toString();
    }

    /** L'utente ha toccato "Aggiorna". La prima volta Android vuole che permetta all'app di installare. */
    void install() {
        if (!app.getPackageManager().canRequestPackageInstalls()) {
            // Sul disco, perché da Android 11 in poi dare il permesso chiude l'app: si riprende alla riapertura.
            prefs().edit().putLong(WAITING, System.currentTimeMillis()).commit();
            Toast.makeText(app, R.string.allow_installs, Toast.LENGTH_LONG).show();
            app.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + app.getPackageName())));
            return;
        }
        if (installing) return;
        installing = true;
        asked = false;
        tell("installing", 100, null);
        Toast.makeText(app, R.string.updating, Toast.LENGTH_LONG).show();
        work.execute(() -> {
            try {
                // La WebView scrive i mazzi sul disco qualche secondo dopo ogni modifica, e l'installazione la chiude di colpo.
                Thread.sleep(FLUSH_MS);
                if (!direct) {
                    main.post(this::openInstaller);
                    return;
                }
                // Se Android non risponde e non chiude l'app, si passa dalla sua schermata.
                main.postDelayed(silence, SILENCE_MS);
                commit();
            } catch (Exception e) {
                main.post(this::openInstaller);
            }
        });
    }

    private SharedPreferences prefs() {
        return app.getSharedPreferences("aggiornamento", Context.MODE_PRIVATE);
    }

    private void unanswered() {
        // Con l'app coperta Android non lascia aprire altre schermate: si aspetta che torni davanti.
        if (visible) openInstaller();
        else late = true;
    }

    void onPause() {
        visible = false;
    }

    void onResume() {
        visible = true;
        if (late) {
            late = false;
            openInstaller();
        }
        if (confirming) {
            // Tornati dalla conferma di Android: non tutti i telefoni dicono com'è andata.
            confirming = false;
            main.removeCallbacks(silence);
            main.postDelayed(silence, SILENCE_MS);
        }
        long since = prefs().getLong(WAITING, 0);
        if (since == 0) return;
        prefs().edit().remove(WAITING).apply();
        boolean recent = System.currentTimeMillis() - since < WAITING_MS;
        if (recent && apk().exists() && app.getPackageManager().canRequestPackageInstalls()) install();
    }

    private void commit() throws IOException {
        PackageInstaller installer = app.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(app.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = installer.createSession(p);
        try (PackageInstaller.Session session = installer.openSession(id)) {
            try (InputStream in = new FileInputStream(apk()); OutputStream out = session.openWrite("app", 0, apk().length())) {
                byte[] buf = new byte[64 * 1024];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                session.fsync(out);
            }
            Intent result = new Intent(app, InstallReceiver.class);
            // Android ci scrive dentro l'esito: deve essere modificabile.
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            session.commit(PendingIntent.getBroadcast(app, id, result, flags).getIntentSender());
        }
    }

    /** Android chiede conferma all'utente. */
    void confirm(Intent dialog) {
        main.removeCallbacks(silence);
        try {
            app.startActivity(dialog);
            confirming = true;
            asked = true;
        } catch (RuntimeException e) {
            openInstaller();
        }
    }

    /** L'installazione diretta non è riuscita: si apre la schermata di Android, che installa o spiega che cosa non va. */
    void openInstaller() {
        main.removeCallbacks(silence);
        if (!installing) return;
        installing = false;
        direct = false;
        try {
            Uri file = FileProvider.getUriForFile(app, app.getPackageName() + ".files", apk());
            app.startActivity(new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(file, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
            tell("ready", 100, null);
        } catch (RuntimeException e) {
            tell("error", 0, "Aggiornamento non installato (" + e.getMessage() + ")");
        }
    }

    /**
     * Annullato. Se Android aveva chiesto conferma di solito ha detto di no l'utente, e il tasto "Aggiorna" resta lì;
     * altrimenti l'ha fermato il telefono, per esempio dopo il controllo di Play Protect.
     */
    void cancelled() {
        main.removeCallbacks(silence);
        if (!installing) return;
        if (!asked) {
            unanswered();
            return;
        }
        installing = false;
        direct = false;
        tell("ready", 100, "L'installazione si è fermata. Premi di nuovo Aggiorna: si apre la schermata di Android.");
    }
}
