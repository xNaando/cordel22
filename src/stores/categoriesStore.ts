import { defineStore } from 'pinia';
import { db } from 'src/boot/firebase';
import { collection, query, onSnapshot, addDoc, updateDoc, deleteDoc, doc, Unsubscribe } from 'firebase/firestore';
import { Notify } from 'quasar';

export interface Category {
    id: string;
    name: string;
    image: string;
    available?: boolean;
    displayOrder?: number;
}

interface CategoriesState {
    categories: Category[];
    isLoading: boolean;
    unsubscribe: Unsubscribe | null;
}

export const useCategoriesStore = defineStore('categories', {
    state: (): CategoriesState => ({
        categories: [],
        isLoading: false,
        unsubscribe: null
    }),

    actions: {
        startCategoriesListener() {
            if (this.unsubscribe) return;

            this.isLoading = true;
            try {
                const q = query(collection(db, 'categories'));

                this.unsubscribe = onSnapshot(q, (snapshot) => {
                    this.categories = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data()
                    })) as Category[];
                    this.isLoading = false;
                }, (error) => {
                    console.error('Erro no listener de categorias:', error);
                    Notify.create({
                        message: 'Erro ao sincronizar categorias',
                        color: 'negative'
                    });
                    this.isLoading = false;
                });
            } catch (error) {
                console.error('Erro ao iniciar listener:', error);
                this.isLoading = false;
            }
        },

        stopCategoriesListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
        },

        async addCategory(category: Omit<Category, 'id'>) {
            try {
                const docRef = await addDoc(collection(db, 'categories'), category);
                return { success: true, id: docRef.id };
            } catch (error) {
                console.error('Erro ao adicionar categoria:', error);
                return { success: false, error };
            }
        },

        async updateCategory(id: string, updates: Partial<Category>) {
            try {
                const categoryRef = doc(db, 'categories', id);
                await updateDoc(categoryRef, updates);
                return { success: true };
            } catch (error) {
                console.error('Erro ao atualizar categoria:', error);
                return { success: false, error };
            }
        },

        async updateCategoriesOrder(categoryOrders: { id: string; displayOrder: number }[]) {
            try {
                const updatePromises = categoryOrders.map(({ id, displayOrder }) => {
                    const categoryRef = doc(db, 'categories', id);
                    return updateDoc(categoryRef, { displayOrder });
                });

                await Promise.all(updatePromises);
                return { success: true };
            } catch (error) {
                console.error('Erro ao atualizar ordem das categorias:', error);
                return { success: false, error };
            }
        },

        async deleteCategory(id: string) {
            try {
                await deleteDoc(doc(db, 'categories', id));
                return { success: true };
            } catch (error) {
                console.error('Erro ao excluir categoria:', error);
                return { success: false, error };
            }
        }
    }
});
