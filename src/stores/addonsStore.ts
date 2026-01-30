import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { collection, query, onSnapshot, addDoc, updateDoc, deleteDoc, doc, Unsubscribe } from 'firebase/firestore';
import { Notify } from 'quasar';

export interface Addon {
    id: string;
    name: string;
    price: number;
    available: boolean;
}

interface AddonsState {
    addons: Addon[];
    isLoading: boolean;
    unsubscribe: Unsubscribe | null;
}

export const useAddonsStore = defineStore('addons', {
    state: (): AddonsState => ({
        addons: [],
        isLoading: false,
        unsubscribe: null
    }),

    actions: {
        startAddonsListener() {
            if (this.unsubscribe) return;

            this.isLoading = true;
            try {
                const q = query(collection(db, 'addons'));

                this.unsubscribe = onSnapshot(q, (snapshot) => {
                    this.addons = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    })) as Addon[];
                    this.isLoading = false;
                }, (error) => {
                    console.error('Erro no listener de adicionais:', error);
                    Notify.create({
                        message: 'Erro ao sincronizar adicionais',
                        color: 'negative'
                    });
                    this.isLoading = false;
                });
            } catch (error) {
                console.error('Erro ao iniciar listener:', error);
                this.isLoading = false;
            }
        },

        stopAddonsListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
        },

        async addAddon(addon: Omit<Addon, 'id'>) {
            try {
                const docRef = await addDoc(collection(db, 'addons'), addon);
                return { success: true, id: docRef.id };
            } catch (error) {
                console.error('Erro ao adicionar adicional:', error);
                return { success: false, error };
            }
        },

        async updateAddon(id: string, updates: Partial<Addon>) {
            try {
                const addonRef = doc(db, 'addons', id);
                await updateDoc(addonRef, updates);
                return { success: true };
            } catch (error) {
                console.error('Erro ao atualizar adicional:', error);
                return { success: false, error };
            }
        },

        async deleteAddon(id: string) {
            try {
                await deleteDoc(doc(db, 'addons', id));
                return { success: true };
            } catch (error) {
                console.error('Erro ao excluir adicional:', error);
                return { success: false, error };
            }
        }
    }
});
