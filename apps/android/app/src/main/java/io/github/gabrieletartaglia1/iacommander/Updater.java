package io.github.gabrieletartaglia1.iacommander;

import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;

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
    /** L'app aperta in questo momento: InstallReceiver le riferisce com'è andata. */
    static Updater current;

    private final MainActivity app;
    private final ExecutorService work = Executors.newSingleThreadExecutor();
    private String version = "";
    private boolean waitingPermission;
    private volatile boolean installing;

    Updater(MainActivity app) {
        this.app = app;
        current = this;
    }

    void close() {
        if (current == this) current = null;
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
            waitingPermission = true;
            Toast.makeText(app, R.string.allow_installs, Toast.LENGTH_LONG).show();
            app.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + app.getPackageName())));
            return;
        }
        if (installing) return;
        installing = true;
        Toast.makeText(app, R.string.updating, Toast.LENGTH_LONG).show();
        work.execute(() -> {
            try {
                // La WebView scrive i mazzi sul disco qualche secondo dopo ogni modifica, e l'installazione la chiude di colpo.
                Thread.sleep(FLUSH_MS);
                commit();
            } catch (Exception e) {
                failed(e.getMessage());
            }
        });
    }

    void onResume() {
        if (!waitingPermission) return;
        waitingPermission = false;
        if (app.getPackageManager().canRequestPackageInstalls()) install();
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
        app.startActivity(dialog);
    }

    void failed(String why) {
        installing = false;
        tell("error", 0, "Aggiornamento non installato (" + why + ")");
    }

    /** L'utente ha detto di no: il tasto "Aggiorna" resta lì. */
    void cancelled() {
        installing = false;
        tell("ready", 100, null);
    }
}
