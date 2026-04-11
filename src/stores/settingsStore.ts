import { defineStore } from 'pinia';
import { db, auth } from 'src/boot/firebase';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';

interface SettingsState {
    storeOpen: boolean;
    // Delivery Settings
    deliveryMinFee: number;
    deliveryPricePerKm: number;
    deliveryMaxDistanceKm: number;
    storeAddress: string;
    // Structured Address
    addressCep: string;
    addressStreet: string;
    addressNumber: string;
    addressNeighborhood: string;
    addressCity: string;
    addressState: string;
    addressComplement: string;

    storeLat: number | null;
    storeLng: number | null;

    loading: boolean;
    unsubscribe: (() => void) | null;
    unsubscribeDelivery: (() => void) | null;
}

export const useSettingsStore = defineStore('settings', {
    state: (): SettingsState => ({
        storeOpen: true,

        deliveryMinFee: 0,
        deliveryPricePerKm: 0,
        deliveryMaxDistanceKm: 0,
        storeAddress: '',

        addressCep: '',
        addressStreet: '',
        addressNumber: '',
        addressNeighborhood: '',
        addressCity: '',
        addressState: '',
        addressComplement: '',

        storeLat: null,
        storeLng: null,

        loading: false,
        unsubscribe: null,
        unsubscribeDelivery: null
    }),

    actions: {
        async startSettingsListener() {
            if (this.unsubscribe) return;

            this.loading = true;

            // Verificar se o usuário é admin
            let isAdmin = false;
            try {
                if (auth.currentUser) {
                    const tokenResult = await auth.currentUser.getIdTokenResult();
                    isAdmin = tokenResult.claims.admin === true;
                }
            } catch (error) {
                console.warn('Error checking admin status:', error);
            }

            // Global settings (Store status) - todos os usuários autenticados podem ler
            this.unsubscribe = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    this.storeOpen = data.storeOpen !== undefined ? data.storeOpen : true;
                }
                this.loading = false;
            }, (error) => {
                // Silenciar erro se não for admin (esperado)
                if (error.code !== 'permission-denied') {
                    console.error('Error fetching global settings:', error);
                }
                this.loading = false;
            });

            // Delivery settings - todos os usuários autenticados podem ler
            this.unsubscribeDelivery = onSnapshot(doc(db, 'settings', 'delivery'), (docSnap) => {
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    this.deliveryMinFee = data.minFee || 0;
                    this.deliveryPricePerKm = data.pricePerKm || 0;
                    this.deliveryMaxDistanceKm = data.maxDistanceKm || 0;
                    this.storeAddress = data.storeAddress || '';

                    this.addressCep = data.addressCep || '';
                    this.addressStreet = data.addressStreet || '';
                    this.addressNumber = data.addressNumber || '';
                    this.addressNeighborhood = data.addressNeighborhood || '';
                    this.addressCity = data.addressCity || '';
                    this.addressState = data.addressState || '';
                    this.addressComplement = data.addressComplement || '';

                    this.storeLat = data.storeLat || null;
                    this.storeLng = data.storeLng || null;
                }
            }, (error) => {
                // Logar erro mas não bloquear - pode ser problema temporário de autenticação
                if (error.code === 'permission-denied') {
                    // Tentar novamente após um delay se ainda não estiver autenticado
                    if (!auth.currentUser) {
                        setTimeout(() => {
                            if (auth.currentUser && !this.unsubscribeDelivery) {
                                this.startSettingsListener();
                            }
                        }, 1000);
                    }
                } else {
                    console.error('Error fetching delivery settings:', error);
                }
            });
        },

        stopSettingsListener() {
            if (this.unsubscribe) {
                this.unsubscribe();
                this.unsubscribe = null;
            }
            if (this.unsubscribeDelivery) {
                this.unsubscribeDelivery();
                this.unsubscribeDelivery = null;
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

        async updateDeliverySettings(
            minFee: number,
            pricePerKm: number,
            maxDistanceKm: number,
            address: string,
            lat: number | null,
            lng: number | null,
            addressComponents: {
                cep: string,
                street: string,
                number: string,
                neighborhood: string,
                city: string,
                state: string,
                complement: string
            }
        ) {
            try {
                // Forçar atualização do token para garantir que os custom claims estejam atualizados
                if (auth.currentUser) {
                    await auth.currentUser.getIdToken(true);
                }

                const data = {
                    minFee,
                    pricePerKm,
                    maxDistanceKm,
                    storeAddress: address,
                    storeLat: lat,
                    storeLng: lng,
                    addressCep: addressComponents.cep,
                    addressStreet: addressComponents.street,
                    addressNumber: addressComponents.number,
                    addressNeighborhood: addressComponents.neighborhood,
                    addressCity: addressComponents.city,
                    addressState: addressComponents.state,
                    addressComplement: addressComponents.complement
                };
                await setDoc(doc(db, 'settings', 'delivery'), data, { merge: true });
                return { success: true };
            } catch (error: any) {
                console.error('Error updating delivery settings:', error);
                console.error('Error code:', error.code);
                console.error('Error message:', error.message);

                // Mensagem de erro mais específica
                let errorMessage = 'Erro desconhecido ao salvar configurações de entrega';
                if (error.code === 'permission-denied') {
                    errorMessage = 'Permissão negada. Verifique se você está logado como administrador.';
                } else if (error.message) {
                    errorMessage = error.message;
                }

                return { success: false, error: errorMessage };
            }
        }
    }
});
