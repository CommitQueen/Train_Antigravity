// firebase-config.js
// Template file for connecting the Train with Logic app to your real Firebase project.
// You can enter your config details here or fill them in via the Settings panel directly in the app.

export const defaultFirebaseConfig = {
    apiKey: "YOUR_API_KEY_HERE",
    authDomain: "YOUR_AUTH_DOMAIN_HERE",
    projectId: "YOUR_PROJECT_ID_HERE",
    storageBucket: "YOUR_STORAGE_BUCKET_HERE",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID_HERE",
    appId: "YOUR_APP_ID_HERE"
};

export function isFirebaseConfigured(config) {
    return config && 
           config.apiKey && 
           config.apiKey !== "YOUR_API_KEY_HERE" &&
           config.projectId &&
           config.projectId !== "YOUR_PROJECT_ID_HERE";
}

/*
To fully connect the app to Firebase, you would import the Firebase SDKs in your HTML:
<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
  import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
  import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
  
  // Initialize Firebase
  // const app = initializeApp(firebaseConfig);
  // const auth = getAuth(app);
  // const db = getFirestore(app);
</script>
*/
