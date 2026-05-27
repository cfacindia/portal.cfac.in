import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.cfac.portal',
  appName: 'My CFAC',
  webDir: 'public',
  server: {
    url: 'https://portal.cfac.in/portal/login',
    cleartext: true,
    errorPath: 'error.html' // <--- THIS TELLS THE APP TO SHOW YOUR CUSTOM SCREEN
  },
  plugins: {
    StatusBar: {
      style: "DARK",
      overlaysWebView: true
    },
    SplashScreen: {
      launchShowDuration: 3000, // Give it a safety buffer
      launchAutoHide: false,    // <--- THIS IS THE MAGIC FIX. Don't auto-hide!
      backgroundColor: "#FFF9E6",
      showSpinner: false,
      androidSpinnerStyle: "large",
      spinnerColor: "#000000",
      splashFullScreen: true,
      splashImmersive: true
	  fadeOutDuration: 800
    },
    // --- NEW: BLOCKS SCREENSHOTS & SCREEN RECORDING ---
    PrivacyScreen: {
      enable: true,
      imageName: "Splashscreen"
    }
  }
};

export default config;