import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.bottomsgallery.mechanicexittracker",
  appName: "Mechanic Exit Tracker",
  webDir: "dist-mobile",
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    CapacitorSQLite: {
      iosDatabaseLocation: "Library/CapacitorDatabase",
      iosIsEncryption: false,
      androidIsEncryption: false,
      androidBiometric: {
        biometricAuth: false,
        biometricTitle: "Biometric login for Mechanic Exit Tracker",
      },
    },
    Camera: {
      permissions: ["camera", "photos"],
    },
  },
};

export default config;