package tech.krasivo.tvdesk;

import android.content.ContentResolver;
import android.net.Uri;
import android.provider.DocumentsContract;
import org.json.JSONArray;
import org.json.JSONObject;
import android.content.pm.ApplicationInfo;
import android.database.Cursor;
import java.io.FileInputStream;
import java.io.IOException;
import java.security.MessageDigest;
import java.util.HashMap;
import java.util.Map;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.UUID;

final class UsbBackup {
    static boolean onVolume(Uri tree, String uuid) {
        if (tree == null || !"com.android.externalstorage.documents".equals(tree.getAuthority())
                || !DocumentsContract.isTreeUri(tree)) return false;
        String id = DocumentsContract.getTreeDocumentId(tree);
        return id.regionMatches(true, 0, uuid + ":", 0, uuid.length() + 1);
    }

    private static Map<String,Uri> existingFiles(ContentResolver resolver, Uri tree) throws IOException {
        String id = DocumentsContract.getTreeDocumentId(tree);
        Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, id);
        Map<String,Uri> result = new HashMap<>();
        String[] columns = {DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_DOCUMENT_ID};
        try (Cursor rows = resolver.query(children, columns, null, null, null)) {
            if (rows == null) throw new IOException("Не удалось прочитать папку");
            while (rows.moveToNext()) result.put(rows.getString(0),
                    DocumentsContract.buildDocumentUriUsingTree(tree, rows.getString(1)));
        }
        return result;
    }

    private static String checksum(InputStream source, OutputStream copy) throws Exception {
        if (source == null) throw new IOException("Не удалось открыть файл");
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[65536];
        int n;
        while ((n = source.read(buffer)) != -1) {
            digest.update(buffer, 0, n);
            if (copy != null) copy.write(buffer, 0, n);
        }
        StringBuilder hex = new StringBuilder(64);
        for (byte b : digest.digest()) hex.append(String.format(Locale.ROOT,"%02x", b & 255));
        return hex.toString();
    }

    private static String copyApk(String path, ContentResolver resolver, Uri parent,
                                  Map<String,Uri> existing) throws Exception {
        String hash;
        try (InputStream in = new FileInputStream(path)) { hash = checksum(in, null); }
        String name = hash + ".apk";
        Uri previous = existing.get(name);
        if (previous != null) {
            try (InputStream in = resolver.openInputStream(previous)) {
                if (hash.equals(checksum(in, null))) return name;
            }
            name = hash + "-" + UUID.randomUUID() + ".apk";
        }
        Uri file = DocumentsContract.createDocument(resolver, parent, "application/vnd.android.package-archive", name);
        if (file == null) throw new IOException("Не удалось создать APK");
        try {
            try (InputStream in = new FileInputStream(path); OutputStream out = resolver.openOutputStream(file)) {
                if (out == null || !hash.equals(checksum(in, out))) throw new IOException("Пакет изменился");
            }
            try (InputStream in = resolver.openInputStream(file)) {
                if (!hash.equals(checksum(in, null))) throw new IOException("Ошибка проверки APK");
            }
            try (Cursor row = resolver.query(file,new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME},null,null,null)) {
                if (row == null || !row.moveToFirst()) throw new IOException("Имя APK недоступно");
                name = row.getString(0);
            }
            existing.put(name,file);
            return name;
        } catch (Exception e) {
            try { DocumentsContract.deleteDocument(resolver, file); } catch (Exception ignored) {}
            throw e;
        }
    }

    static String save(Apps inventory, Uri tree) throws Exception {
        inventory.scan(true);
        JSONObject state = inventory.state();
        JSONArray visible = state.getJSONArray("apps"), apps = new JSONArray();
        JSONArray pins = new JSONArray(), hidden = new JSONArray();
        ContentResolver resolver = inventory.host.getContentResolver();
        Uri parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
        Map<String,Uri> existing = existingFiles(resolver, tree);
        int saved = 0, skipped = 0;
        for (int i = 0; i < visible.length(); i++) {
            JSONObject app = visible.getJSONObject(i);
            String id = app.getString("id");
            if (app.getBoolean("system") && !app.getBoolean("launchable")) continue;
            JSONObject entry = new JSONObject().put("id", id).put("name", app.getString("name"));
            apps.put(entry);
            if (!app.getBoolean("system")) {
                try {
                    ApplicationInfo info = inventory.host.getPackageManager().getApplicationInfo(id,0);
                    JSONArray parts = new JSONArray().put(copyApk(info.sourceDir,resolver,parent,existing));
                    if (info.splitSourceDirs != null) for (String split : info.splitSourceDirs)
                        parts.put(copyApk(split,resolver,parent,existing));
                    entry.put("apkFiles", parts);
                    saved++;
                } catch (Exception e) {
                    entry.put("apkStatus","Копирование не завершено");
                    skipped++;
                }
            } else entry.put("apkStatus","Системное приложение");
            if (app.getBoolean("pin")) pins.put(id);
            if (app.getBoolean("hide")) hidden.put(id);
        }
        JSONObject profile = new JSONObject().put("title", inventory.title).put("city", inventory.city)
                .put("pins", pins).put("hidden", hidden);
        Date now = new Date();
        String stamp = new SimpleDateFormat("yyyy-MM-dd_HH-mm-ss", Locale.US).format(now);
        String name = "TV-Desk-android-" + stamp + "-" + UUID.randomUUID() + ".json";
        JSONObject snapshot = new JSONObject().put("format", "tvdesk-backup-1").put("brand", "android")
                .put("mode", "native").put("created", new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ssXXX", Locale.US).format(now))
                .put("model", state.getString("model")).put("profile", profile).put("apps", apps)
                .put("environment", state.getJSONObject("environment"));
        byte[] bytes = snapshot.toString(2).getBytes(StandardCharsets.UTF_8);
        Uri file = DocumentsContract.createDocument(resolver, parent, "application/json", name);
        if (file == null) throw new IOException("Не удалось создать файл");
        try {
            try (OutputStream out = resolver.openOutputStream(file)) {
                if (out == null) throw new IOException("Нет доступа к записи");
                out.write(bytes);
            }
            try (InputStream in = resolver.openInputStream(file)) {
                if (in == null) throw new IOException("Нет доступа к чтению");
                byte[] buf = new byte[8192];
                int offset = 0, n;
                while ((n = in.read(buf)) != -1) {
                    if (n > bytes.length - offset) throw new IOException("Неверная длина файла");
                    for (int i = 0; i < n; i++) if (buf[i] != bytes[offset++]) throw new IOException("Ошибка сверки");
                }
                if (offset != bytes.length) throw new IOException("Неполный файл");
            }
        } catch (Exception e) {
            try { DocumentsContract.deleteDocument(resolver, file); } catch (Exception ignored) {}
            throw e;
        }
        return name+" · Приложений с APK: "+saved+", ошибок: "+skipped;
    }
}
