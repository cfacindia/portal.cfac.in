importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-app.js');
importScripts('https://www.gstatic.com/firebasejs/8.10.1/firebase-messaging.js');

// Your exact, untouched Firebase config
firebase.initializeApp({
  apiKey: "AIzaSyDBnWFPY0dm5uu7jjoxDetDJg3ECeQRF5A",
  authDomain: "my-cfac.firebaseapp.com",
  projectId: "my-cfac",
  storageBucket: "my-cfac.firebasestorage.app",
  messagingSenderId: "221304542525",
  appId: "1:221304542525:web:44767b914d4b1a04b02154",
  measurementId: "G-7QDDBTKLX4"
});

const messaging = firebase.messaging();

// Handle background messages cleanly (Prevents duplicates!)
messaging.onBackgroundMessage(function(payload) {
  console.log('Background message received: ', payload);
  
  // We leave this empty because your Node.js backend sends the "notification" payload.
  // Firebase will automatically draw the native popup for us!
});

// Handle click routing
self.addEventListener('notificationclick', function(event) {
    event.notification.close();
    if(event.notification.data && event.notification.data.url) {
        clients.openWindow(event.notification.data.url);
    }
});