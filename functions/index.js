const mercadoPagoFunctions = require("./mercadoPago");

exports.createOrder = mercadoPagoFunctions.createOrder;
exports.createPreference = mercadoPagoFunctions.createPreference;
exports.processPayment = mercadoPagoFunctions.processPayment;
exports.getMercadoPagoPublicKey = mercadoPagoFunctions.getMercadoPagoPublicKey;
exports.mercadoPagoWebhook = mercadoPagoFunctions.mercadoPagoWebhook;
