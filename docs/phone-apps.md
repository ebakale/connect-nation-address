# The two phone apps

ConEG is published as two apps, built from this one project:

| App | For | Store ID | Opens on |
| --- | --- | --- | --- |
| **ConEG** | the public | `gq.coneg.app` | the website's home page; signed in, the citizen app (`/citizen`) |
| **ConEG Staff** | staff | `gq.coneg.staff` | the website's home page; signed in, the person's work |

The website (`npm run build`) stays as it is, with the public pages, the citizen app and staff work in one place.

## What differs between the apps

- **Both apps** have the website's public pages: home, about, help, address search, delivery tracking and emergency reporting. Anyone can search an address or track a package without signing in.

- **ConEG** has no staff pages. A staff link opened there says that staff work is in ConEG Staff. Staff who sign in to ConEG land on the citizen app.
- **ConEG Staff** only signs in: there is no sign-up, because an administrator gives staff their roles. Someone without a staff role is told to use ConEG. Staff can still open the citizen pages, for their own addresses.

All of this is in `src/lib/appTarget.ts`, chosen at build time by `VITE_APP_TARGET`.

## Building one

```bash
npm run app:citizen     # ConEG
npm run app:staff       # ConEG Staff
```

Each command builds the web app for that app and copies it into the Android and iOS projects (`npx cap sync`). Add `-- android` or `-- ios` to update only one platform. Then open the native project and pick the app:

- **Android Studio** (`npx cap open android`): the `citizen` or `staff` build variant, such as `citizenRelease`.
- **Xcode** (`npx cap open ios`): the `App` scheme for ConEG or the `App Staff` scheme for ConEG Staff.

Both apps share one Android and one iOS project, which hold the web app of whichever was built last. A native build stops with "The web app in this project is …" if it holds the other app's, so build and package one app at a time.

## Working without a connection

- **Captures** wait on the phone and are sent when the connection returns (`src/lib/captureQueue.ts`).
- **The saved map** («Guardar el mapa de esta zona» on the field map) is kept on the phone and shown by the maps themselves (`src/components/map/OfflineTileLayer.tsx`), not by the service worker. iOS runs no service worker inside the app, so this is what makes the saved map work there. Tiles go into the Cache API, or into IndexedDB where the Cache API is missing (`src/lib/offlineMap.ts`).
- To test on a phone: save an area with a connection, turn on airplane mode, open the field map and move around the saved area.

## Where each setting lives

The IDs and names must agree in four places:

- `capacitor.config.ts`
- `android/app/build.gradle` (`productFlavors`)
- the iOS build configurations: Debug and Release for ConEG, Debug-Staff and Release-Staff for ConEG Staff. The home-screen name comes from `CONEG_DISPLAY_NAME`.
- the table above

## Icons and splash screens

Both icons are one address pin in the brand navy (`--primary`): ConEG has a navy pin on white, and ConEG Staff a white pin on navy. `scripts/build-icons.mjs` draws them and writes every size:

- Android: `android/app/src/main/res` for ConEG, `android/app/src/staff/res` for ConEG Staff, with Android 13 themed icons.
- iOS: the `AppIcon` and `AppIconStaff` icon sets. The Staff configurations pick theirs with `ASSETCATALOG_COMPILER_APPICON_NAME`.

The splash screens are the app's colour with its pin in the middle, made from the same files:

- Android: the launch theme in `res/values/styles.xml`, with `res/drawable/splash.xml` for Android 11 and older.
- iOS: `LaunchScreen.storyboard` for ConEG and `LaunchScreenStaff.storyboard` for ConEG Staff, picked with `CONEG_LAUNCH_SCREEN`.

To change them, edit the mark or colours at the top of the script and run `npm run icons`.

## Still to do before publishing

- **Store listings:**
  - create a listing for each ID in Google Play Console and App Store Connect;
  - set up Android signing for both flavors;
  - on iOS, automatic signing creates both IDs under the team in the project.
