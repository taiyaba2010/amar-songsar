# আমার সংসার · Amar Songsar

> পরিবারের হিসাব, সহজে — *Family accounts, made easy*

Bilingual (বাংলা + English) family expense tracker. One codebase runs as a **web app** and as an **Android APK** (Capacitor 6). All data stays on the device (Dexie / IndexedDB) — there is no server.

---

## 1. Web development

Requirements: Node 20+ (tested on Node 22).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build to dist/
npm run preview    # serve dist/ locally
```

The app uses `HashRouter`, so `dist/` can be hosted on any static host (Netlify, GitHub Pages, S3) with no rewrite rules.

---

## 2. Android APK build

Requirements: Android Studio (Koala or newer), JDK 17, Android SDK 34.

The `android/` project is already generated and patched. If you ever delete it:

```bash
npx cap add android
./android-resources/apply-android.sh   # copies SafBackupPlugin + MainActivity + Bangla launcher label + documentfile dep
```

Build:

```bash
npm run apk:debug      # → android/app/build/outputs/apk/debug/app-debug.apk
# or open in Android Studio
npm run cap:sync && npm run cap:open
```

Release APK:

1. Create a keystore once: `keytool -genkey -v -keystore amar-songsar.keystore -alias amarsongsar -keyalg RSA -keysize 2048 -validity 10000`
2. Add to `android/app/build.gradle`:
   ```gradle
   signingConfigs { release { storeFile file('../../amar-songsar.keystore'); storePassword System.getenv('KS_PASS'); keyAlias 'amarsongsar'; keyPassword System.getenv('KS_PASS') } }
   buildTypes { release { signingConfig signingConfigs.release; minifyEnabled false } }
   ```
3. `KS_PASS=... npm run apk:release`

Launcher label is **আমার সংসার** (`android/app/src/main/res/values/strings.xml`). App ID: `com.yourname.amarsongsar` — change it in `capacitor.config.ts`, the Java `package` lines and the folder path under `android/app/src/main/java/` together.

Icons: drop a 1024×1024 PNG at `resources/icon.png` and run `npx @capacitor/assets generate --android`.

---

## 3. Backup folder setup

**Android**

1. Open **সেটিংস → ব্যাকআপ ও রিস্টোর**.
2. Tap **ফোল্ডার বাছুন** and pick (or create) a folder — e.g. `Documents/AmarSongsar` or a Google Drive / USB folder exposed through the Files app.
3. The folder's SAF tree URI is saved in `@capacitor/preferences` (`amar-songsar.backup.folderUri`) with a persisted read/write permission, so auto-backups keep working after reboot.
4. If no folder is chosen (or access is revoked), backups go to `Documents/AmarSongsar/` in app storage.

**Web**: "Back up now" downloads a `.json` file; auto-backups are kept as rolling snapshots in IndexedDB and can be downloaded or restored from the history list.

**Format** — `amar-songsar-backup-YYYYMMDD-HHMMSS.json`:

```json
{ "app": "com.yourname.amarsongsar", "formatVersion": 1, "createdAt": "...", "appVersion": "1.0.0",
  "counts": { "transactions": 120, "categories": 14 },
  "checksum": "<sha256 of canonical JSON of payload>", "payload": { "transactions": [], "categories": [], "settings": {} } }
```

- Restore validates structure **and** the SHA-256 checksum before showing a preview, then replaces data in one atomic Dexie transaction.
- Auto-backup: daily, or after every N changes (Settings). Only the newest **10** files are kept.
- To change the format, bump `BACKUP_FORMAT_VERSION` and add a migration in `MIGRATIONS` (`src/backup/format.ts`).

---

## 4. Adding WhatsApp Business Cloud API later

Today, sharing uses the system share sheet (`@capacitor/share`) on Android and Web Share / `wa.me` on web — no account needed. To send reports automatically via the Cloud API:

1. Create a Meta app → add **WhatsApp** → note the *Phone number ID* and a *permanent System User token*.
2. **Do not put the token in the app.** Stand up a tiny proxy (Cloudflare Worker / Firebase Function):
   ```ts
   // POST /send-report  { to, mediaBase64, fileName, caption }
   // 1) POST https://graph.facebook.com/v20.0/{PHONE_ID}/media  (multipart, type=application/pdf) → media id
   // 2) POST https://graph.facebook.com/v20.0/{PHONE_ID}/messages
   //    { messaging_product:'whatsapp', to, type:'document', document:{ id, filename, caption } }
   ```
3. Add `src/export/whatsappCloud.ts` that POSTs the PDF blob (base64) to your proxy, and call it from `runExport('share')` in `src/pages/Reports.tsx` behind a Settings toggle.
4. Remember the 24-hour customer-service window: outside it you must use an approved **template** message.

---

## 5. Plugging in a different brand colour

All colour comes from CSS variables in `src/styles/globals.css` (`:root` = light, `.dark` = dark). Tailwind reads them via `tailwind.config.ts`, and charts/PDF use `var(--…)`.

1. Change `--brand-primary` / `--brand-accent` in **both** blocks.
2. Update the PDF header band colour `BRAND` in `src/export/pdf.ts` (RGB) and `theme-color` in `index.html`.
3. Optionally update `backgroundColor` in `capacitor.config.ts`.

Keep text contrast ≥ 4.5:1 against `--surface`.

---

## Motion system

- Tokens: `src/lib/motion.ts` (durations 100/180/280/360ms, cap 400ms; eases out/in/spring) mirrored in `tailwind.config.ts`.
- `useReducedMotion()` gates every animation; with *reduce* on, everything renders instantly.
- Reusable components in `src/components/motion/`: `StaggerList`, `CountUp`, `MorphButton`, `PageTransition`, `NavIndicator`, `RollingDigits`.
- Spec-sanctioned exceptions to the 400ms cap: dashboard count-up (700ms tween), backup success glow (600ms, one-off), restore overlay (800ms), undo countdown ring (5s progress indicator).

## Notes

- Bangla in PDFs: jsPDF can't shape Bengali conjuncts, so Bangla text is rendered by the browser's text engine to a canvas and embedded as crisp images (`src/export/textImage.ts`). English uses native PDF text.
- Excel: sheet `report` is localized (Bangla numerals in bn); `data` and `by-category` keep raw numbers for formulas.
- `csstype` is pinned to 3.1.3 via `overrides` (3.2 breaks Framer Motion's `pathLength` typing).

## Building the APK on Linux ARM64 (how the delivered debug APK was built)
JDK 17 (Temurin), Android SDK platform 34 + build-tools 34.0.0 with aarch64 aapt2 from lzhiyong/android-sdk-tools, `android.aapt2FromMavenOverride` in `~/.gradle/gradle.properties`, Gradle wrapper 8.7. On a normal x86 PC/Mac just use Android Studio.
