import { boot } from 'quasar/wrappers';
import { initializeApp } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getFunctions } from 'firebase/functions';

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyB8z25yWG0M2IWcvNfDPpy5oi_ENWPs9s8",
    authDomain: "cordel-luzia-acai.firebaseapp.com",
    projectId: "cordel-luzia-acai",
    storageBucket: "cordel-luzia-acai.firebasestorage.app",
    messagingSenderId: "570465321750",
    appId: "1:570465321750:web:54c86237a1b872a6e50637"
};

// Initialize Firebase
const firebaseApp = initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = getAuth(firebaseApp);
setPersistence(auth, browserLocalPersistence);
const db = getFirestore(firebaseApp);
const storage = getStorage(firebaseApp);
const functions = getFunctions(firebaseApp);

export default boot(({ app }) => {
    // Make Firebase services available throughout the app
    app.config.globalProperties.$firebase = firebaseApp;
    app.config.globalProperties.$auth = auth;
    app.config.globalProperties.$db = db;
    app.config.globalProperties.$storage = storage;
    app.config.globalProperties.$functions = functions;
});

// Export Firebase services for use in composition API
export { firebaseApp, auth, db, storage, functions };
