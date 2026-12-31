package io.github.gabrieletartaglia1.iacommander;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;

import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;

/** Le funzioni del telefono che la pagina può usare (window.IacAndroid, vedi apps/web/src/android.ts). */
final class WebBridge {
    private final MainActivity app;
    private Writer cards;
    private boolean cardsFailed;

    WebBridge(MainActivity app) {
        this.app = app;
    }

    @JavascriptInterface
    public String version() {
        return BuildConfig.VERSION_NAME;
    }

    // ————— carte: il database arriva a pezzi e prende il posto del vecchio solo se è intero —————

    private File cardsTmp() {
        return new File(app.getNoBackupFilesDir(), "cards.json.tmp");
    }

    @JavascriptInterface
    public synchronized void cardsBegin() {
        cardsFailed = false;
        try {
            if (cards != null) cards.close();
            cards = new OutputStreamWriter(new FileOutputStream(cardsTmp()), StandardCharsets.UTF_8);
        } catch (IOException e) {
            cardsFailed = true;
        }
    }

    @JavascriptInterface
    public synchronized void cardsChunk(String part) {
        if (cardsFailed) return;
        try {
            cards.write(part);
        } catch (IOException e) {
            cardsFailed = true;
        }
    }

    @JavascriptInterface
    public synchronized boolean cardsCommit() {
        try {
            if (cards != null) cards.close();
        } catch (IOException e) {
            cardsFailed = true;
        }
        cards = null;
        boolean ok = !cardsFailed && cardsTmp().renameTo(LocalServer.cards(app));
        if (!ok) cardsTmp().delete();
        return ok;
    }

    // ————— segnalazioni —————

    private File reports() {
        return new File(app.getFilesDir(), "segnalazioni");
    }

    @JavascriptInterface
    public String addReport(String entry, String gameName, String gameJson) throws IOException {
        File dir = reports();
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cartella non disponibile");
        append(new File(dir, "segnalazioni.txt"), entry, true);
        if (gameName.matches("[\\w.-]+\\.json")) append(new File(dir, gameName), gameJson, false);
        return "segnalazioni: per mandarle premi Segnala e poi Condividi le segnalazioni";
    }

    private static void append(File f, String text, boolean add) throws IOException {
        try (Writer w = new OutputStreamWriter(new FileOutputStream(f, add), StandardCharsets.UTF_8)) {
            w.write(text);
        }
    }

    @JavascriptInterface
    public void shareReports() {
        File[] files = reports().listFiles();
        if (files == null || files.length == 0) return;
        ArrayList<Uri> uris = new ArrayList<>();
        for (File f : files) uris.add(FileProvider.getUriForFile(app, app.getPackageName() + ".files", f));
        Intent send = new Intent(Intent.ACTION_SEND_MULTIPLE)
                .setType("*/*")
                .putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        app.runOnUiThread(() -> app.startActivity(Intent.createChooser(send, app.getString(R.string.share_title))));
    }

    // ————— schermo, appunti —————

    @JavascriptInterface
    public void copy(String text) {
        app.runOnUiThread(() -> {
            ClipboardManager c = (ClipboardManager) app.getSystemService(Context.CLIPBOARD_SERVICE);
            c.setPrimaryClip(ClipData.newPlainText("IA Commander", text));
        });
    }

    @JavascriptInterface
    public void setTable(boolean on) {
        app.runOnUiThread(() -> app.setTable(on));
    }

    @JavascriptInterface
    public void keepAwake(boolean on) {
        app.runOnUiThread(() -> app.setAwake(on));
    }

    // ————— aggiornamento dell'app —————

    @JavascriptInterface
    public void downloadUpdate(String url, String version, String sha256, double size) {
        app.updater.download(url, version, sha256, (long) size);
    }

    @JavascriptInterface
    public void installUpdate() {
        app.runOnUiThread(() -> app.updater.install());
    }
}
