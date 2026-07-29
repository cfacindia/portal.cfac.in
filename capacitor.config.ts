import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.cfac.portal',
  appName: 'My CFAC',
  webDir: 'public',
  server: {
    // 👉 CHANGED: Pointing exactly to your local Portal dev server
    url: 'https://portal.cfac.in/portal/login',
    cleartext: true,
    errorPath: 'error.html',
    
    allowNavigation: [
      "portal.cfac.in",
      "cfac.in",
      "*.cfac.in"
    ]
  },
  plugins: {
    StatusBar: {
      style: "DARK",
      overlaysWebView: true
    },
    SplashScreen: {
      launchShowDuration: 3000, 
      launchAutoHide: false,    
      backgroundColor: "#FFF9E6",
      showSpinner: false,
      androidSpinnerStyle: "large",
      spinnerColor: "#000000",
      splashFullScreen: true,
      splashImmersive: true,    
      fadeOutDuration: 800
    },
    PrivacyScreen: {
      enable: true,
      imageName: "Splashscreen"
    }
  }
};

export default config;