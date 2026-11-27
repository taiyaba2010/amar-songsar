package com.yourname.amarsongsar;

import android.app.Activity;
import android.content.Intent;
import android.content.UriPermission;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.documentfile.provider.DocumentFile;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Writes backups into a user-chosen folder via the Storage Access Framework.
 * The tree URI permission is persisted so auto-backups keep working after reboot.
 */
@CapacitorPlugin(name = "SafBackup")
public class SafBackupPlugin extends Plugin {

    @PluginMethod
    public void pickFolder(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION
            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
            | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        startActivityForResult(call, intent, "onFolderPicked");
    }

    @ActivityCallback
    private void onFolderPicked(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            call.reject("cancelled");
            return;
        }
        Uri tree = result.getData().getData();
        getContext().getContentResolver().takePersistableUriPermission(tree,
            Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        DocumentFile dir = DocumentFile.fromTreeUri(getContext(), tree);
        JSObject ret = new JSObject();
        ret.put("uri", tree.toString());
        ret.put("name", dir != null && dir.getName() != null ? dir.getName() : tree.getLastPathSegment());
        call.resolve(ret);
    }

    @PluginMethod
    public void hasAccess(PluginCall call) {
        String treeUri = call.getString("treeUri");
        boolean granted = false;
        if (treeUri != null) {
            for (UriPermission p : getContext().getContentResolver().getPersistedUriPermissions()) {
                if (p.getUri().toString().equals(treeUri) && p.isWritePermission()) { granted = true; break; }
            }
        }
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void writeFile(PluginCall call) {
        String treeUri = call.getString("treeUri");
        String name = call.getString("name");
        String data = call.getString("data", "");
        String mime = call.getString("mimeType", "application/json");
        if (treeUri == null || name == null) { call.reject("treeUri and name are required"); return; }
        try {
            DocumentFile dir = DocumentFile.fromTreeUri(getContext(), Uri.parse(treeUri));
            if (dir == null || !dir.canWrite()) { call.reject("no-access"); return; }
            DocumentFile existing = dir.findFile(name);
            if (existing != null) existing.delete();
            DocumentFile file = dir.createFile(mime, name);
            if (file == null) { call.reject("create-failed"); return; }
            try (OutputStream os = getContext().getContentResolver().openOutputStream(file.getUri(), "wt")) {
                if (os == null) { call.reject("open-failed"); return; }
                os.write(data.getBytes(StandardCharsets.UTF_8));
            }
            JSObject ret = new JSObject();
            ret.put("uri", file.getUri().toString());
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(e.getMessage(), e);
        }
    }

    @PluginMethod
    public void listFiles(PluginCall call) {
        String treeUri = call.getString("treeUri");
        String prefix = call.getString("prefix", "");
        JSArray files = new JSArray();
        DocumentFile dir = treeUri == null ? null : DocumentFile.fromTreeUri(getContext(), Uri.parse(treeUri));
        if (dir != null) {
            for (DocumentFile f : dir.listFiles()) {
                String n = f.getName();
                if (f.isFile() && n != null && n.startsWith(prefix)) {
                    JSObject o = new JSObject();
                    o.put("name", n);
                    o.put("uri", f.getUri().toString());
                    o.put("size", f.length());
                    o.put("lastModified", f.lastModified());
                    files.put(o);
                }
            }
        }
        JSObject ret = new JSObject();
        ret.put("files", files);
        call.resolve(ret);
    }

    @PluginMethod
    public void deleteFile(PluginCall call) {
        String uri = call.getString("uri");
        boolean deleted = false;
        if (uri != null) {
            DocumentFile f = DocumentFile.fromSingleUri(getContext(), Uri.parse(uri));
            deleted = f != null && f.delete();
        }
        JSObject ret = new JSObject();
        ret.put("deleted", deleted);
        call.resolve(ret);
    }
}
