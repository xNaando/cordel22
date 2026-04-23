const mercadoPagoFunctions = require("./mercadoPago");
const driverFunctions = require("./drivers");

exports.createOrder = mercadoPagoFunctions.createOrder;
exports.createPreference = mercadoPagoFunctions.createPreference;
exports.processPayment = mercadoPagoFunctions.processPayment;
exports.getMercadoPagoPublicKey = mercadoPagoFunctions.getMercadoPagoPublicKey;
exports.mercadoPagoWebhook = mercadoPagoFunctions.mercadoPagoWebhook;

exports.deleteDriver = driverFunctions.deleteDriver;
exports.updateDriverPassword = driverFunctions.updateDriverPassword;
exports.getDriverInfo = driverFunctions.getDriverInfo;
