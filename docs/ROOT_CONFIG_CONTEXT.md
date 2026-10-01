=== PORTAL ROOT CONFIGURATIONS ===

This file contains critical setup configurations for the frontend.


--------------------------------------------------
⚙️ FILE: /next.config.js
--------------------------------------------------

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true }, // Skips heavy code checking
  typescript: { ignoreBuildErrors: true },
  swcMinify: false, // Turns off the heavy memory minifier
  experimental: {
    workerThreads: false,
    cpus: 1 // Forces the server to build slowly but safely using only 1 CPU core
  }
};
module.exports = nextConfig;


--------------------------------------------------
⚙️ FILE: /capacitor.config.ts
--------------------------------------------------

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


--------------------------------------------------
⚙️ FILE: /firebase.js
--------------------------------------------------

import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";

// Your exact, untouched Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyDBnWFPY0dm5uu7jjoxDetDJg3ECeQRF5A",
  authDomain: "my-cfac.firebaseapp.com",
  projectId: "my-cfac",
  storageBucket: "my-cfac.firebasestorage.app",
  messagingSenderId: "221304542525",
  appId: "1:221304542525:web:44767b914d4b1a04b02154",
  measurementId: "G-7QDDBTKLX4"
};

const app = initializeApp(firebaseConfig);

// Safe messaging check to prevent mobile/HTTP crashes
const getMessagingSafely = async () => {
    if (typeof window === "undefined") return null;
    try {
        const supported = await isSupported();
        if (supported) {
            return getMessaging(app);
        }
    } catch (err) {
        console.error("Firebase support check failed", err);
    }
    return null;
};

export const requestForToken = async () => {
  try {
    const messaging = await getMessagingSafely();
    
    if (!messaging) {
        console.warn("Push notifications disabled: Browser unsupported or not HTTPS.");
        return null;
    }

    const currentToken = await getToken(messaging, { 
        // 👇 PASTE YOUR VAPID KEY HERE INSIDE THE QUOTES 👇
        vapidKey: "BNw3jnwCWprfZbkJw82182zkhxpysDKg53Tt4YlUhiUFqoTE2B1AgoduXmhXEs4Elqw7mZWkK6DVu4YcyGCRirQ"
    });
    
    if (currentToken) {
      return currentToken;
    } else {
      console.log('No registration token available.');
      return null;
    }
  } catch (err) {
    console.error('Error retrieving token:', err);
    return null;
  }
};

export { onMessage, getMessagingSafely as getMessaging };


--------------------------------------------------
⚙️ FILE: /i18n.js
--------------------------------------------------

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// 1. Import your JSON dictionaries directly
import enTranslation from './locales/en.json';
import hiTranslation from './locales/hi.json';
import bnTranslation from './locales/bn.json';
import mrTranslation from './locales/mr.json';
import guTranslation from './locales/gu.json';
import taTranslation from './locales/ta.json';
import tlTranslation from './locales/tl.json';
import pnTranslation from './locales/pn.json';
import asmTranslation from './locales/asm.json';
import odTranslation from './locales/od.json';
import mlTranslation from './locales/ml.json';
import knTranslation from './locales/kn.json';

// 2. Map them to the engine
const resources = {
  en: { translation: enTranslation },
  hi: { translation: hiTranslation },
  bn: { translation: bnTranslation },
  mr: { translation: mrTranslation },
  gu: { translation: guTranslation },
  ta: { translation: taTranslation },
  tl: { translation: tlTranslation },
  pn: { translation: pnTranslation },
  asm: { translation: asmTranslation },
  od: { translation: odTranslation },
  ml: { translation: mlTranslation },
  kn: { translation: knTranslation }
};

// 3. THE FIX: Safely check if the user previously saved a language
const savedLanguage = typeof window !== 'undefined' ? localStorage.getItem('cfac_language') : 'en';

i18n
  .use(initReactI18next) 
  .init({
    resources,
    lng: savedLanguage || "en", // Starts with saved language, falls back to English
    fallbackLng: "en", 
    interpolation: {
      escapeValue: false 
    }
  });

export default i18n;


--------------------------------------------------
⚙️ FILE: /package.json
--------------------------------------------------

{
  "name": "portal.cfac.in",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next dev -p $PORT",
    "lint": "next lint",
    "extract": "i18next"
  },
  "dependencies": {
    "@capacitor-community/privacy-screen": "^6.0.0",
    "@capacitor/android": "^8.2.0",
    "@capacitor/app": "^8.1.0",
    "@capacitor/browser": "^8.0.4",
    "@capacitor/core": "^8.2.0",
    "@capacitor/filesystem": "^8.1.2",
    "@capacitor/haptics": "^8.0.2",
    "@capacitor/push-notifications": "^8.0.2",
    "@capacitor/share": "^8.0.1",
    "@capacitor/splash-screen": "^8.0.1",
    "@capacitor/status-bar": "^8.0.1",
    "@capgo/capacitor-native-biometric": "^8.4.2",
    "@capgo/capacitor-navigation-bar": "^8.0.25",
    "@react-pdf/renderer": "^4.3.3",
    "capacitor-plugin-safe-area": "^5.0.0",
    "driver.js": "^1.4.0",
    "firebase": "^12.10.0",
    "framer-motion": "^12.38.0",
    "html2pdf.js": "^0.14.0",
    "i18next": "^26.0.1",
    "jspdf": "^4.2.0",
    "jspdf-autotable": "^5.0.7",
    "lucide-react": "^1.37.0",
    "multer": "^2.1.0",
    "next": "16.1.6",
    "pdfkit": "^0.18.0",
    "razorpay": "^2.9.6",
    "react": "19.2.3",
    "react-dom": "19.2.3",
    "react-i18next": "^17.0.1",
    "react-icons": "^5.6.0",
    "react-joyride": "^3.0.2",
    "react-quill-new": "^3.8.3",
    "react-rnd": "^10.5.3",
    "recharts": "^3.10.1"
  },
  "devDependencies": {
    "@capacitor/assets": "^3.0.5",
    "@capacitor/cli": "^8.2.0",
    "@tailwindcss/postcss": "^4",
    "eslint": "^9",
    "eslint-config-next": "16.1.6",
    "i18next-parser": "^9.0.2",
    "tailwindcss": "^4"
  }
}



--------------------------------------------------
⚙️ FILE: /i18next-parser.config.js
--------------------------------------------------

module.exports = {
  // We only want it to build the English master file. AI will do the rest.
  locales: ['en'], 
  
  // Where should it save the file? (The folder you just created!)
  output: 'locales/$LOCALE.json', 
  
  // Where are your Next.js pages and components located?
  input: [
    'app/**/*.{js,jsx}'
  ],
  
  // Keep the JSON file neat and alphabetical
  sort: true,
  
  // If a key already exists, don't delete it, just update it
  keepRemoved: false 
};

