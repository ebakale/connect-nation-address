import { CapacitorConfig } from '@capacitor/cli';

// ConEG ships as two phone apps from this one project (src/lib/appTarget.ts):
// ConEG for the public and ConEG Staff. CONEG_APP picks which one the native
// projects are synced for; scripts/build-app.mjs sets it, with the web build
// to match. The IDs must stay as they are in android/app/build.gradle
// (product flavors) and in the iOS build configurations (Debug/Release for
// ConEG, Debug-Staff/Release-Staff for ConEG Staff).
const APPS = {
  citizen: { appId: 'gq.coneg.app', appName: 'ConEG' },
  staff: { appId: 'gq.coneg.staff', appName: 'ConEG Staff' },
} as const;

const app = process.env.CONEG_APP === 'staff' ? APPS.staff : APPS.citizen;

const config: CapacitorConfig = {
  ...app,
  webDir: 'dist',
  // No splash screen plugin: each app's native launch screen shows until the
  // web app draws (scripts/build-icons.mjs, docs/phone-apps.md).
  plugins: {
    StatusBar: {
      style: 'Dark',
      overlaysWebView: true
    }
  }
};

export default config;
