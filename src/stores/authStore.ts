import { defineStore } from 'pinia';
import { auth, db } from 'src/boot/firebase';
import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    signInAnonymously,
    User,
    setPersistence,
    browserLocalPersistence
} from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

interface AuthState {
    user: User | null;
    loading: boolean;
    isAdmin: boolean;
    isDriver: boolean;
    driverData: any | null;
    initialized: boolean;
    driverListenerUnsubscribe: (() => void) | null;
}

export const useAuthStore = defineStore('auth', {
    state: (): AuthState => ({
        user: null,
        loading: false,
        isAdmin: false,
        isDriver: false,
        driverData: null,
        initialized: false,
        driverListenerUnsubscribe: null
    }),

    getters: {
        isAuthenticated: (state) => !!state.user,
        isAnonymous: (state) => state.user?.isAnonymous ?? false,
        userId: (state) => state.user?.uid ?? null
    },

    actions: {
        // Login do admin com email e senha
        async loginAdmin(email: string, password: string) {
            this.loading = true;
            try {
                // Force persistence just in case
                await setPersistence(auth, browserLocalPersistence);
                const userCredential = await signInWithEmailAndPassword(auth, email, password);

                // Verificar se o usuário é um motoqueiro
                const driverDoc = await getDoc(doc(db, 'drivers', userCredential.user.uid));

                if (driverDoc.exists()) {
                    // É um motoqueiro tentando entrar no admin
                    await signOut(auth);
                    return { success: false, error: 'Acesso negado: Este login é restrito para administradores' };
                }

                // Verificar custom claims para admin
                const tokenResult = await userCredential.user.getIdTokenResult();
                const isAdminClaim = tokenResult.claims.admin === true;

                if (!isAdminClaim) {
                    await signOut(auth);
                    return { success: false, error: 'Acesso negado: Você não tem permissão de administrador' };
                }

                this.user = userCredential.user;
                this.isAdmin = true;
                this.isDriver = false;
                return { success: true };
            } catch (error: any) {
                console.error('Erro no login do admin:', error);
                return {
                    success: false,
                    error: this.getErrorMessage(error.code)
                };
            } finally {
                this.loading = false;
            }
        },

        // Login anônimo para clientes
        async loginAnonymous() {
            this.loading = true;
            try {
                const userCredential = await signInAnonymously(auth);
                this.user = userCredential.user;
                this.isAdmin = false;
                return { success: true };
            } catch (error: any) {
                console.error('Erro no login anônimo:', error);
                return { success: false, error: error.message };
            } finally {
                this.loading = false;
            }
        },

        // Logout
        async logout() {
            try {
                this.stopDriverRealtimeListener();
                await signOut(auth);
                this.user = null;
                this.isAdmin = false;
                this.isDriver = false;
                this.driverData = null;
                return { success: true };
            } catch (error: any) {
                console.error('Erro no logout:', error);
                return { success: false, error: error.message };
            }
        },

        // Processar usuário autenticado (método auxiliar reutilizável)
        async processAuthUser(user: User) {
            try {
                // Obter custom claims do token
                const tokenResult = await user.getIdTokenResult();
                const isAdminClaim = tokenResult.claims.admin === true;

                // SEGURANÇA: Usuários anônimos não podem ler drivers (regras do Firestore)
                // Apenas verificar driver se não for usuário anônimo
                if (!user.isAnonymous) {
                    try {
                        const driverDoc = await getDoc(doc(db, 'drivers', user.uid));

                        if (driverDoc.exists() && driverDoc.data()?.active) {
                            this.isDriver = true;
                            this.isAdmin = false;
                            this.driverData = { id: driverDoc.id, ...driverDoc.data() };
                            this.startDriverRealtimeListener(user.uid);
                            this.initialized = true;
                            return; // Sair cedo se for driver
                        } else if (driverDoc.exists() && !driverDoc.data()?.active) {
                            this.logout();
                            this.initialized = true;
                            return;
                        }
                    } catch (driverError: any) {
                        // Se for erro de permissão, apenas continuar (não é driver)
                        if (driverError.code !== 'permission-denied') {
                            console.warn('Erro ao verificar driver:', driverError);
                        }
                    }
                }

                // Verificar se é admin usando custom claims
                if (!user.isAnonymous && isAdminClaim) {
                    this.isAdmin = true;
                    this.isDriver = false;
                    this.driverData = null;
                    this.stopDriverRealtimeListener();
                } else if (!user.isAnonymous && !isAdminClaim) {
                    // Usuário autenticado mas sem permissão de admin
                    this.isAdmin = false;
                    this.isDriver = false;
                    this.driverData = null;
                } else {
                    // Cliente Anônimo
                    this.isAdmin = false;
                    this.isDriver = false;
                    this.driverData = null;
                }
            } catch (e) {
                console.error('Erro ao verificar usuário:', e);
                // Fallback seguro
                this.isAdmin = false;
                this.isDriver = false;
            }
            this.initialized = true;
        },

        // Inicializar listener de autenticação
        initAuthListener() {
            // Verificar estado atual imediatamente (pode ter usuário em cache)
            const currentUser = auth.currentUser;
            if (currentUser) {
                // Processar usuário atual imediatamente para acelerar inicialização
                this.processAuthUser(currentUser).catch(() => {
                    // Se der erro, marca como inicializado mesmo assim
                    this.initialized = true;
                });
            }

            // Timeout de segurança: se o Firebase não responder em 2 segundos, marca como inicializado
            const timeoutId = setTimeout(() => {
                if (!this.initialized) {
                    this.initialized = true;
                }
            }, 2000);

            onAuthStateChanged(auth, async (user) => {
                clearTimeout(timeoutId);
                this.user = user;

                if (user) {
                    await this.processAuthUser(user);
                } else {
                    this.isAdmin = false;
                    this.isDriver = false;
                    this.driverData = null;
                    this.stopDriverRealtimeListener();
                    this.initialized = true;
                }

                // Fluxo anônimo apenas se não for rota de login/admin/driver
                const hash = window.location.hash;
                if (!user && !hash.startsWith('#/admin') && !hash.startsWith('#/driver')) {
                    this.loginAnonymous();
                }
            }, (error) => {
                // Em caso de erro no listener, marca como inicializado para não travar a aplicação
                console.error('Erro no auth listener:', error);
                clearTimeout(timeoutId);
                this.initialized = true;
            });
        },

        // Listener em tempo real para o status do motoqueiro
        async startDriverRealtimeListener(uid: string) {
            if (this.driverListenerUnsubscribe) return;

            const { doc, onSnapshot } = await import('firebase/firestore');
            const { db } = await import('src/boot/firebase');

            this.driverListenerUnsubscribe = onSnapshot(doc(db, 'drivers', uid), (docSnap) => {
                const data = docSnap.data();

                // Se o documento sumiu ou ficou inativo
                if (!docSnap.exists() || !data?.active) {
                    // SÓ desloga e redireciona se o usuário ainda for motoqueiro E NÃO FOR ADMIN
                    if (this.isDriver && !this.isAdmin) {
                        this.stopDriverRealtimeListener();
                        this.isDriver = false;
                        this.driverData = null;

                        signOut(auth);

                        const currentHash = window.location.hash;
                        if (currentHash.startsWith('#/driver')) {
                            window.location.href = '/#/driver/login';
                            window.location.reload();
                        }
                    }
                } else {
                    this.driverData = { id: docSnap.id, ...data };
                }
            });
        },

        stopDriverRealtimeListener() {
            if (this.driverListenerUnsubscribe) {
                this.driverListenerUnsubscribe();
                this.driverListenerUnsubscribe = null;
            }
        },

        // Login do motoqueiro
        async loginDriver(email: string, password: string) {
            this.loading = true;
            try {
                const userCredential = await signInWithEmailAndPassword(auth, email, password);

                // Verificar se é um motoqueiro no Firestore
                const { doc, getDoc } = await import('firebase/firestore');
                const { db } = await import('src/boot/firebase');
                const driverDoc = await getDoc(doc(db, 'drivers', userCredential.user.uid));

                if (driverDoc.exists() && driverDoc.data().active) {
                    this.user = userCredential.user;
                    this.isDriver = true;
                    this.isAdmin = false;
                    this.driverData = { id: driverDoc.id, ...driverDoc.data() };
                    return { success: true };
                } else {
                    await signOut(auth);
                    return { success: false, error: 'Usuário não autorizado ou inativo' };
                }
            } catch (error: any) {
                console.error('Erro no login do motoqueiro:', error);
                return { success: false, error: this.getErrorMessage(error.code) };
            } finally {
                this.loading = false;
            }
        },

        // Mensagens de erro em português
        getErrorMessage(errorCode: string): string {
            const errorMessages: Record<string, string> = {
                'auth/invalid-email': 'Email inválido',
                'auth/user-disabled': 'Usuário desabilitado',
                'auth/user-not-found': 'Usuário não encontrado',
                'auth/wrong-password': 'Senha incorreta',
                'auth/invalid-credential': 'Email ou senha incorretos',
                'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde',
                'auth/network-request-failed': 'Erro de conexão. Verifique sua internet'
            };
            return errorMessages[errorCode] || 'Erro ao fazer login. Tente novamente';
        }
    }
});
