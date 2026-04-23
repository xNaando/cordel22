import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import {
    collection,
    setDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    orderBy
} from 'firebase/firestore';

export interface Driver {
    id: string;
    uid: string; // Firebase Auth UID
    name: string;
    email: string;
    phone: string;
    active: boolean;
    createdAt: any;
}

interface DriversState {
    drivers: Driver[];
    loading: boolean;
    unsubscribe: (() => void) | null;
}

export const useDriversStore = defineStore('drivers', {
    state: (): DriversState => ({
        drivers: [],
        loading: false,
        unsubscribe: null
    }),

    actions: {
        async addDriver(id: string, driver: Omit<Driver, 'id' | 'createdAt'>) {
            this.loading = true;
            try {
                const driverRef = doc(db, 'drivers', id);
                await setDoc(driverRef, {
                    ...driver,
                    createdAt: new Date()
                });
                return { success: true };
            } catch (error: any) {
                console.error('Erro ao adicionar motoqueiro:', error);
                return { success: false, error: error.message };
            } finally {
                this.loading = false;
            }
        },

        async deleteDriverWithAuth(id: string, uid: string) {
            try {
                const { httpsCallable } = await import('firebase/functions');
                const { functions } = await import('src/boot/firebase');

                const deleteDriverFn = httpsCallable(functions, 'deleteDriver');
                await deleteDriverFn({ driverId: id, uid });

                return { success: true };
            } catch (error: any) {
                console.error('Erro ao excluir motoqueiro:', error);
                return { success: false, error: error.message };
            }
        },

        async updateDriverPassword(uid: string, newPassword: string) {
            try {
                const { httpsCallable } = await import('firebase/functions');
                const { functions } = await import('src/boot/firebase');

                const updatePasswordFn = httpsCallable(functions, 'updateDriverPassword');
                await updatePasswordFn({ uid, newPassword });

                return { success: true };
            } catch (error: any) {
                console.error('Erro ao atualizar senha:', error);
                return { success: false, error: error.message };
            }
        },

        async updateDriver(id: string, data: Partial<Driver>) {
            try {
                const driverRef = doc(db, 'drivers', id);
                await updateDoc(driverRef, data);
                return { success: true };
            } catch (error: any) {
                console.error('Erro ao atualizar motoqueiro:', error);
                return { success: false, error: error.message };
            }
        },

        async deleteDriver(id: string) {
            try {
                const driverRef = doc(db, 'drivers', id);
                await deleteDoc(driverRef);
                return { success: true };
            } catch (error: any) {
                console.error('Erro ao excluir motoqueiro:', error);
                return { success: false, error: error.message };
            }
        },

        startDriversListener() {
            if (this.unsubscribe) return;

            const q = query(collection(db, 'drivers'), orderBy('name'));
            this.unsubscribe = onSnapshot(q, (snapshot) => {
                this.drivers = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                } as Driver));
            });
        },

        stopDriversListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
        }
    }
});
