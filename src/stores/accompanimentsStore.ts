import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { collection, query, onSnapshot, addDoc, updateDoc, deleteDoc, doc, Unsubscribe } from 'firebase/firestore';
import { Notify } from 'quasar';

export interface Accompaniment {
    id: string;
    name: string;
}

interface AccompanimentsState {
    accompaniments: Accompaniment[];
    isLoading: boolean;
    unsubscribe: Unsubscribe | null;
}

export const useAccompanimentsStore = defineStore('accompaniments', {
    state: (): AccompanimentsState => ({
        accompaniments: [],
        isLoading: false,
        unsubscribe: null
    }),

    actions: {
        startAccompanimentsListener() {
            if (this.unsubscribe) return;

            this.isLoading = true;
            try {
                const q = query(collection(db, 'accompaniments'));

                this.unsubscribe = onSnapshot(q, (snapshot) => {
                    this.accompaniments = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    })) as Accompaniment[];
                    this.isLoading = false;
                }, (error) => {
                    console.error('Erro no listener de acompanhamentos:', error);
                    Notify.create({
                        message: 'Erro ao sincronizar acompanhamentos',
                        color: 'negative'
                    });
                    this.isLoading = false;
                });
            } catch (error) {
                console.error('Erro ao iniciar listener de acompanhamentos:', error);
                this.isLoading = false;
            }
        },

        stopAccompanimentsListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
        },

        async addAccompaniment(accompaniment: Omit<Accompaniment, 'id'>) {
            try {
                const docRef = await addDoc(collection(db, 'accompaniments'), accompaniment);
                return { success: true, id: docRef.id };
            } catch (error) {
                console.error('Erro ao adicionar acompanhamento:', error);
                return { success: false, error };
            }
        },

        async updateAccompaniment(id: string, updates: Partial<Accompaniment>) {
            try {
                const ref = doc(db, 'accompaniments', id);
                await updateDoc(ref, updates);
                return { success: true };
            } catch (error) {
                console.error('Erro ao atualizar acompanhamento:', error);
                return { success: false, error };
            }
        },

        async deleteAccompaniment(id: string) {
            try {
                await deleteDoc(doc(db, 'accompaniments', id));
                return { success: true };
            } catch (error) {
                console.error('Erro ao excluir acompanhamento:', error);
                return { success: false, error };
            }
        }
    }
});
