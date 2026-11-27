package com.yourname.amarsongsar;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * In-app updater for sideloaded releases.
 * Reads the update manifest natively (no WebView CORS), downloads the APK into the app cache,
 * verifies its SHA-256 and hands it to the system package installer through the FileProvider.
 * Android always shows its own "Install" confirmation for sideloaded apps.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    private static final int TIMEOUT_MS = 20000;

    @PluginMethod
    public void getInfo(PluginCall call) {
        try {
            PackageManager pm = getContext().getPackageManager();
            PackageInfo info = pm.getPackageInfo(getContext().getPackageName(), 0);
            long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            JSObject ret = new JSObject();
            ret.put("versionCode", code);
            ret.put("versionName", info.versionName);
            ret.put("packageName", getContext().getPackageName());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject("info_failed", e);
        }
    }

    /** GET a small text resource (the manifest JSON). */
    @PluginMethod
    public void fetchText(PluginCall call) {
        final String url = call.getString("url");
        if (url == null) { call.reject("url_missing"); return; }
        new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = open(url);
                int status = c.getResponseCode();
                if (status != 200) { call.reject("http_" + status); return; }
                InputStream in = c.getInputStream();
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) != -1) {
                    out.write(buf, 0, n);
                    if (out.size() > 256 * 1024) { call.reject("too_large"); return; }
                }
                in.close();
                JSObject ret = new JSObject();
                ret.put("text", new String(out.toByteArray(), StandardCharsets.UTF_8));
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("network", e);
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    /** Download the APK to cache/updates/<fileName>, emitting "progress" events, then verify SHA-256. */
    @PluginMethod
    public void download(PluginCall call) {
        final String url = call.getString("url");
        final String sha = call.getString("sha256", "");
        String name = call.getString("fileName", "update.apk");
        if (url == null) { call.reject("url_missing"); return; }
        final String fileName = name.replaceAll("[^A-Za-z0-9._-]", "_");
        new Thread(() -> {
            HttpURLConnection c = null;
            File dir = new File(getContext().getCacheDir(), "updates");
            File tmp = new File(dir, fileName + ".part");
            File dst = new File(dir, fileName);
            try {
                if (!dir.exists() && !dir.mkdirs()) { call.reject("no_dir"); return; }
                // Only one APK is ever kept.
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) if (!f.getName().equals(fileName)) f.delete();
                if (dst.exists() && sha.length() > 0 && sha.equalsIgnoreCase(sha256(dst))) {
                    resolvePath(call, dst);
                    return;
                }
                c = open(url);
                int status = c.getResponseCode();
                if (status != 200) { call.reject("http_" + status); return; }
                long total = c.getContentLengthLong();
                MessageDigest md = MessageDigest.getInstance("SHA-256");
                InputStream in = c.getInputStream();
                FileOutputStream out = new FileOutputStream(tmp);
                byte[] buf = new byte[65536];
                long done = 0;
                long lastEmit = 0;
                int n;
                while ((n = in.read(buf)) != -1) {
                    out.write(buf, 0, n);
                    md.update(buf, 0, n);
                    done += n;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit > 150) {
                        lastEmit = now;
                        JSObject p = new JSObject();
                        p.put("done", done);
                        p.put("total", total);
                        notifyListeners("progress", p);
                    }
                }
                out.close();
                in.close();
                String got = hex(md.digest());
                if (sha.length() > 0 && !sha.equalsIgnoreCase(got)) {
                    tmp.delete();
                    call.reject("sha_mismatch");
                    return;
                }
                if (dst.exists()) dst.delete();
                if (!tmp.renameTo(dst)) { call.reject("rename_failed"); return; }
                JSObject p = new JSObject();
                p.put("done", done);
                p.put("total", done);
                notifyListeners("progress", p);
                resolvePath(call, dst);
            } catch (Exception e) {
                tmp.delete();
                call.reject("download_failed", e);
            } finally {
                if (c != null) c.disconnect();
            }
        }).start();
    }

    /** Android 8+: has the user allowed this app to install other apps? */
    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("allowed", allowed());
        call.resolve(ret);
    }

    /** Opens the system "Install unknown apps" switch for this app; resolves with the new state on return. */
    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT < 26) {
            JSObject ret = new JSObject();
            ret.put("allowed", true);
            call.resolve(ret);
            return;
        }
        Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
        startActivityForResult(call, intent, "onInstallSettingsResult");
    }

    @ActivityCallback
    private void onInstallSettingsResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        JSObject ret = new JSObject();
        ret.put("allowed", allowed());
        call.resolve(ret);
    }

    /** Launches the system installer for a file previously returned by download(). */
    @PluginMethod
    public void install(PluginCall call) {
        String path = call.getString("path");
        if (path == null) { call.reject("path_missing"); return; }
        File apk = new File(path);
        File updates = new File(getContext().getCacheDir(), "updates");
        try {
            if (!apk.getCanonicalPath().startsWith(updates.getCanonicalPath()) || !apk.exists()) { call.reject("bad_path"); return; }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("install_failed", e);
        }
    }

    private boolean allowed() {
        if (Build.VERSION.SDK_INT < 26) return true;
        return getContext().getPackageManager().canRequestPackageInstalls();
    }

    private void resolvePath(PluginCall call, File f) {
        JSObject ret = new JSObject();
        ret.put("path", f.getAbsolutePath());
        ret.put("size", f.length());
        call.resolve(ret);
    }

    private static HttpURLConnection open(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(TIMEOUT_MS);
        c.setReadTimeout(TIMEOUT_MS);
        c.setUseCaches(false);
        c.setRequestProperty("Cache-Control", "no-cache");
        c.setInstanceFollowRedirects(true);
        return c;
    }

    private static String sha256(File f) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        InputStream in = new java.io.FileInputStream(f);
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) != -1) md.update(buf, 0, n);
        in.close();
        return hex(md.digest());
    }

    private static String hex(byte[] b) {
        StringBuilder sb = new StringBuilder();
        for (byte x : b) sb.append(String.format("%02x", x));
        return sb.toString();
    }
}
