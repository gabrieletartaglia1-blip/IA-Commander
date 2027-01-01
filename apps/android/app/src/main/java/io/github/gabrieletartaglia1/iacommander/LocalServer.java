package io.github.gabrieletartaglia1.iacommander;

import android.content.Context;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

/** Risponde alla pagina al posto di un sito: i file dell'app, le carte salvate e le richieste verso i siti ammessi. */
final class LocalServer {
    /** Un dominio che Google riserva a questo uso: non esiste in rete. */
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;

    /** I soli siti a cui l'app fa richieste da /__net. */
    private static final Set<String> SITES = Set.of(
            "api.scryfall.com", "data.scryfall.io", "archidekt.com", "backend.commanderspellbook.com", "github.com");
    private static final String USER_AGENT = "IACommander/" + BuildConfig.VERSION_NAME + " (Android; github.com/gabrieletartaglia1-blip/IA-Commander)";

    private final Context context;

    LocalServer(Context context) {
        this.context = context;
    }

    static File cards(Context c) {
        return new File(c.getNoBackupFilesDir(), "cards.json");
    }

    /** null = ci pensa la WebView (le immagini delle carte). */
    WebResourceResponse answer(WebResourceRequest request) {
        Uri url = request.getUrl();
        if (!HOST.equals(url.getHost())) return null;
        String path = url.getPath() == null ? "/" : url.getPath();
        try {
            if (path.equals("/__net")) return net(url);
            if (path.equals("/__data/cards.json")) {
                File f = cards(context);
                return f.exists() ? reply(200, "application/json", new FileInputStream(f)) : error(404, "assente");
            }
            return reply(200, mime(path), context.getAssets().open("web" + path));
        } catch (IOException e) {
            return error(path.equals("/__net") ? 502 : 404, String.valueOf(e.getMessage()));
        }
    }

    private WebResourceResponse net(Uri page) throws IOException {
        URL url = new URL(page.getQueryParameter("u"));
        if (!"https".equals(url.getProtocol()) || !SITES.contains(url.getHost())) return error(403, "Sito non ammesso");
        HttpURLConnection c = (HttpURLConnection) url.openConnection();
        c.setConnectTimeout(20_000);
        c.setReadTimeout(60_000);
        c.setRequestProperty("User-Agent", USER_AGENT);
        String accept = page.getQueryParameter("a");
        if (accept != null) c.setRequestProperty("Accept", accept);
        String type = page.getQueryParameter("c");
        if (type != null) c.setRequestProperty("Content-Type", type);
        String body = page.getQueryParameter("b");
        if (body != null) {
            c.setRequestMethod("POST");
            c.setDoOutput(true);
            try (OutputStream out = c.getOutputStream()) {
                out.write(body.getBytes(StandardCharsets.UTF_8));
            }
        }
        int status = c.getResponseCode();
        InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
        // La WebView non accetta i codici 3xx in una risposta fatta a mano (i rinvii normali sono già stati seguiti).
        if (status >= 300 && status < 400) status = 502;
        String mime = c.getContentType() == null ? "application/octet-stream" : c.getContentType().split(";")[0].trim();
        return reply(status, mime, in == null ? new ByteArrayInputStream(new byte[0]) : in);
    }

    private static WebResourceResponse error(int status, String text) {
        return reply(status, "text/plain", new ByteArrayInputStream(text.getBytes(StandardCharsets.UTF_8)));
    }

    private static WebResourceResponse reply(int status, String mime, InputStream body) {
        Map<String, String> headers = new HashMap<>(Collections.singletonMap("Cache-Control", "no-store"));
        return new WebResourceResponse(mime, "UTF-8", status, status < 400 ? "OK" : "Error", headers, body);
    }

    private static String mime(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "svg": return "image/svg+xml";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "png": return "image/png";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }
}
