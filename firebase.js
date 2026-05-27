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