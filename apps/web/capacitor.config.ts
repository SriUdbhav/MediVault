
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.medivault.app",
  appName: "MediVault",
  webDir: "dist",
  android: {
    allowMixedContent: true,
  },
  server: {
    cleartext: true,
    androidScheme: "https",
  },
};

export default config;
