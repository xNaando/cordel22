import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';

interface SettingsState {
    storeOpen: boolean;
    imgbbApiKey: string;
    loading: boolean;
    unsubscribe: (() => void) | null;
}

export const useSettingsStore = defineStore('settings', {
    state: (): SettingsState => ({
        storeOpen: true, // Default open
        imgbbApiKey: '',
        loading: false,
        unsubscribe: null
    }),

    actions: {
        startSettingsListener() {
            if (this.unsubscribe) return;

            this.loading = true;
            this.unsubscribe = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    // If storeOpen is undefined, default to true
                    this.storeOpen = data.storeOpen !== undefined ? data.storeOpen : true;
                    this.imgbbApiKey = data.imgbbApiKey || '';
                }
                this.loading = false;
            }, (error) => {
                console.error('Error fetching settings:', error);
                this.loading = false;
            });
        },

        stopSettingsListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
        },

        async toggleStoreStatus(isOpen: boolean) {
            try {
                await setDoc(doc(db, 'settings', 'global'), { storeOpen: isOpen }, { merge: true });
                return { success: true };
            } catch (error: any) {
                console.error('Error toggling store status:', error);
                return { success: false, error: error.message };
            }
        }
    }
});
