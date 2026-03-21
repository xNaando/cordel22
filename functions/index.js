const functions = require("firebase-functions");
const mercadoPagoFunctions = require("./mercadoPago");
const adminClaims = require("./adminClaims");

// Export functions from mercadoPago.js
exports.createOrder = mercadoPagoFunctions.createOrder;
exports.createPreference = mercadoPagoFunctions.createPreference;
exports.processPayment = mercadoPagoFunctions.processPayment;
exports.getMercadoPagoPublicKey = mercadoPagoFunctions.getMercadoPagoPublicKey;
exports.mercadoPagoWebhook = mercadoPagoFunctions.mercadoPagoWebhook;

// Export admin claims functions
exports.setAdminClaim = adminClaims.setAdminClaim;
exports.removeAdminClaim = adminClaims.removeAdminClaim;
exports.listAdmins = adminClaims.listAdmins;
