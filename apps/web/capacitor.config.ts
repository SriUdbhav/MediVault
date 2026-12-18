
import type { CapacitorConfig } from "@capacitor/cli";

const allowDevelopmentHttp =
  process.env.CAPACITOR_DEV_HTTP === "true";

const config: CapacitorConfig = {
  appId: "com.medivault.app",
  appName: "MediVault",
  webDir: "dist",
  android: allowDevelopmentHttp
    ? { allowMixedContent: true }
    : {},
  server: {
    ...(allowDevelopmentHttp ? { cleartext: true } : {}),
    androidScheme: "https",
  },
};

export default config;
