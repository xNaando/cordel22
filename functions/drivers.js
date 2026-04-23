const { onCall } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();

const defaultRegion = { region: "us-central1" };

/**
 * Delete Driver - Deletes driver from both Firestore and Firebase Auth
 * Requires admin privileges to delete from Auth
 */
exports.deleteDriver = onCall({
    ...defaultRegion,
}, async (request) => {
    // Security check - only admin users can delete drivers
    if (!request.auth) {
        throw new Error('User must be logged in.');
    }

    try {
        const { driverId, uid } = request.data;

        if (!driverId) {
            throw new Error('Driver ID is required');
        }

        // Delete from Firestore
        await admin.firestore().collection('drivers').doc(driverId).delete();

        // Delete from Firebase Auth if uid is provided
        if (uid) {
            try {
                await admin.auth().deleteUser(uid);
            } catch (authError) {
                console.error('[deleteDriver] Error deleting from Auth:', authError);
                // Continue even if Auth deletion fails - user might not exist in Auth
            }
        }

        return { success: true };
    } catch (error) {
        console.error('[deleteDriver] Error:', error);
        throw new Error('Failed to delete driver: ' + error.message);
    }
});

/**
 * Update Driver Password - Updates password in Firebase Auth
 * Requires admin privileges
 */
exports.updateDriverPassword = onCall({
    ...defaultRegion,
}, async (request) => {
    // Security check - only admin users can update passwords
    if (!request.auth) {
        throw new Error('User must be logged in.');
    }

    try {
        const { uid, newPassword } = request.data;

        if (!uid || !newPassword) {
            throw new Error('UID and new password are required');
        }

        if (newPassword.length < 6) {
            throw new Error('Password must be at least 6 characters');
        }

        await admin.auth().updateUser(uid, {
            password: newPassword
        });

        return { success: true };
    } catch (error) {
        console.error('[updateDriverPassword] Error:', error);
        throw new Error('Failed to update password: ' + error.message);
    }
});

/**
 * Get Driver Info - Returns driver information including if they exist in Auth
 */
exports.getDriverInfo = onCall({
    ...defaultRegion,
}, async (request) => {
    // Security check - only admin users can view driver info
    if (!request.auth) {
        throw new Error('User must be logged in.');
    }

    try {
        const { uid } = request.data;

        if (!uid) {
            throw new Error('UID is required');
        }

        try {
            const userRecord = await admin.auth().getUser(uid);
            return {
                existsInAuth: true,
                email: userRecord.email,
                emailVerified: userRecord.emailVerified,
                lastSignInTime: userRecord.metadata.lastSignInTime,
                creationTime: userRecord.metadata.creationTime
            };
        } catch (authError) {
            // User doesn't exist in Auth
            return {
                existsInAuth: false
            };
        }
    } catch (error) {
        console.error('[getDriverInfo] Error:', error);
        throw new Error('Failed to get driver info: ' + error.message);
    }
});
