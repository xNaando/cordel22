const functions = require("firebase-functions");
const mercadoPagoFunctions = require("./mercadoPago");

// Export functions from mercadoPago.js
exports.createPreference = mercadoPagoFunctions.createPreference;
exports.processPayment = mercadoPagoFunctions.processPayment;
exports.mercadoPagoWebhook = mercadoPagoFunctions.mercadoPagoWebhook;
