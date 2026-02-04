import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';

interface SettingsState {
    storeOpen: boolean;
    mercadoPagoAccessToken: string;
    mercadoPagoPublicKey: string;
    loading: boolean;
    unsubscribe: (() => void) | null;
    unsubscribePayment: (() => void) | null;
}

export const useSettingsStore = defineStore('settings', {
    state: (): SettingsState => ({
        storeOpen: true,
        mercadoPagoAccessToken: '',
        mercadoPagoPublicKey: '',
        loading: false,
        unsubscribe: null,
        unsubscribePayment: null
    }),

    actions: {
        startSettingsListener() {
            if (this.unsubscribe) return;

            this.loading = true;
            // Global settings (Store status)
            this.unsubscribe = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    this.storeOpen = data.storeOpen !== undefined ? data.storeOpen : true;
                }
                this.loading = false;
            }, (error) => {
                console.error('Error fetching settings:', error);
                this.loading = false;
            });

            // Payment settings (Mercado Pago Token & Key)
            this.unsubscribePayment = onSnapshot(doc(db, 'settings', 'payment'), (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    this.mercadoPagoAccessToken = data.accessToken || '';
                    this.mercadoPagoPublicKey = data.publicKey || '';
                }
            }, (error) => {
                console.error('Error fetching payment settings:', error);
            });
        },

        stopSettingsListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
            if (this.unsubscribePayment) {
                this.unsubscribePayment();
                this.unsubscribePayment = null;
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
        },

        async updatePaymentSettings(token: string, key: string) {
            try {
                await setDoc(doc(db, 'settings', 'payment'), { accessToken: token, publicKey: key }, { merge: true });
                return { success: true };
            } catch (error: any) {
                console.error('Error updating payment settings:', error);
                return { success: false, error: error.message };
            }
        }
    }
});
