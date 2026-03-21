const { onCall } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

// Configuração padrão para funções v2
const defaultRegion = { region: "us-central1" };

/**
 * Cloud Function para definir um usuário como admin
 * IMPORTANTE: Esta função deve ser protegida adicionalmente em produção
 * Recomenda-se adicionar validação de IP ou usar apenas via Firebase Console/CLI
 */
exports.setAdminClaim = onCall(defaultRegion, async (request) => {
    // Verificar se quem está chamando é admin usando custom claims
    if (!request.auth) {
        throw new Error('User must be authenticated');
    }

    // SEGURANÇA CRÍTICA: Verificar custom claims do caller
    const callerUid = request.auth.uid;
    const callerToken = await admin.auth().getUser(callerUid);
    
    // Verificar se o caller tem custom claim de admin
    if (!callerToken.customClaims || callerToken.customClaims.admin !== true) {
        throw new Error('Only admins can set admin claims');
    }

    const uid = request.data.uid;
    if (!uid) {
        throw new Error('UID is required');
    }

    // Verificar se não é um motoqueiro
    const targetDriverDoc = await admin.firestore().collection('drivers').doc(uid).get();
    if (targetDriverDoc.exists) {
        throw new Error('Cannot set admin claim for a driver');
    }

    try {
        await admin.auth().setCustomUserClaims(uid, { admin: true });
        
        // Registrar na coleção de admins para backup/auditoria
        await admin.firestore().collection('admins').doc(uid).set({
            uid: uid,
            setBy: callerUid,
            setAt: admin.firestore.FieldValue.serverTimestamp(),
            active: true
        });

        return { success: true, message: `User ${uid} is now an admin` };
    } catch (error) {
        console.error('Error setting admin claim:', error);
        throw new Error(error.message);
    }
});

/**
 * Cloud Function para remover claims de admin
 */
exports.removeAdminClaim = onCall(defaultRegion, async (request) => {
    if (!request.auth) {
        throw new Error('User must be authenticated');
    }

    // SEGURANÇA CRÍTICA: Verificar custom claims do caller
    const callerUid = request.auth.uid;
    const callerToken = await admin.auth().getUser(callerUid);
    
    // Verificar se o caller tem custom claim de admin
    if (!callerToken.customClaims || callerToken.customClaims.admin !== true) {
        throw new Error('Only admins can remove admin claims');
    }

    const uid = request.data.uid;
    if (!uid) {
        throw new Error('UID is required');
    }

    // Não permitir remover seu próprio admin claim
    if (uid === callerUid) {
        throw new Error('Cannot remove your own admin privileges');
    }

    try {
        await admin.auth().setCustomUserClaims(uid, { admin: false });
        
        // Marcar como inativo na coleção de admins
        await admin.firestore().collection('admins').doc(uid).update({
            active: false,
            removedBy: callerUid,
            removedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        return { success: true, message: `Admin privileges removed from ${uid}` };
    } catch (error) {
        console.error('Error removing admin claim:', error);
        throw new Error(error.message);
    }
});

/**
 * Cloud Function para listar todos os admins (apenas para outros admins)
 */
exports.listAdmins = onCall(defaultRegion, async (request) => {
    if (!request.auth) {
        throw new Error('User must be authenticated');
    }

    // SEGURANÇA CRÍTICA: Verificar custom claims do caller
    const callerUid = request.auth.uid;
    const callerToken = await admin.auth().getUser(callerUid);
    
    // Verificar se o caller tem custom claim de admin
    if (!callerToken.customClaims || callerToken.customClaims.admin !== true) {
        throw new Error('Only admins can list admins');
    }

    try {
        const adminsSnapshot = await admin.firestore().collection('admins')
            .where('active', '==', true)
            .get();
        
        const admins = [];
        adminsSnapshot.forEach(doc => {
            admins.push({
                uid: doc.id,
                ...doc.data()
            });
        });

        return { success: true, admins };
    } catch (error) {
        console.error('Error listing admins:', error);
        throw new Error(error.message);
    }
});
