const functions = require("firebase-functions");
const admin = require("firebase-admin");
const { MercadoPagoConfig, Preference, Payment } = require("mercadopago");

admin.initializeApp();

// Helper to get Access Token from Firestore
async function getAccessToken() {
    const settingsDoc = await admin.firestore().collection('settings').doc('payment').get();
    if (settingsDoc.exists && settingsDoc.data().accessToken) {
        return settingsDoc.data().accessToken;
    }
    throw new Error("Mercado Pago Access Token not configured in Admin Settings.");
}

/**
 * Process Payment from Payment Brick
 */
exports.processPayment = functions.https.onCall(async (data, context) => {
    // Security check
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
    }

    try {
        const { formData, orderId } = data;

        console.log('=== processPayment START ===');
        console.log('OrderId:', orderId);
        console.log('Payment Method:', formData.payment_method_id);

        // Get Token with detailed error handling
        let accessToken;
        try {
            console.log('[STEP 1] Fetching Access Token from Firestore...');
            accessToken = await getAccessToken();
            console.log('[STEP 1] ✓ Access Token retrieved successfully');
        } catch (tokenError) {
            console.error('[STEP 1] ✗ Failed to get Access Token:', tokenError);
            throw new functions.https.HttpsError('internal', 'Failed to retrieve payment credentials: ' + tokenError.message);
        }

        // Initialize Client (v2)
        console.log('[STEP 2] Initializing Mercado Pago client...');
        const client = new MercadoPagoConfig({ accessToken: accessToken });
        const payment = new Payment(client);
        console.log('[STEP 2] ✓ Client initialized');

        // Prepare Payment Body (v2 structure)
        // Build base payment data
        const paymentData = {
            body: {
                transaction_amount: formData.transaction_amount || formData.amount,
                description: formData.description || 'Pedido Cordel Açaí',
                payment_method_id: formData.payment_method_id,
                payer: {
                    email: formData.payer?.email || formData.email || 'cliente@cordel.com'
                },
                external_reference: orderId
            }
        };

        // Add card-specific fields only for card payments (not for PIX)
        if (formData.payment_method_id !== 'pix') {
            // Token is required for card payments
            if (formData.token) {
                paymentData.body.token = formData.token;
            }
            // Issuer ID for card payments
            if (formData.issuer_id) {
                paymentData.body.issuer_id = formData.issuer_id;
            }
            // Identification for card payments
            if (formData.payer?.identification) {
                paymentData.body.payer.identification = {
                    type: formData.payer.identification.type,
                    number: formData.payer.identification.number
                };
            }
        }

        // If Pix
        if (formData.payment_method_id === 'pix') {
            paymentData.body.notification_url = "https://us-central1-cordel-luzia-acai.cloudfunctions.net/mercadoPagoWebhook";
        } else {
            paymentData.body.notification_url = "https://us-central1-cordel-luzia-acai.cloudfunctions.net/mercadoPagoWebhook";

            // Installments (Card)
            if (formData.installments) {
                paymentData.body.installments = Number(formData.installments);
            }
        }

        console.log('[STEP 3] Sending payment request to Mercado Pago...');
        console.log('[STEP 3] Payment data:', JSON.stringify(paymentData, null, 2));
        let result;
        try {
            result = await payment.create(paymentData);
            console.log('[STEP 3] ✓ Payment created successfully. ID:', result.id, 'Status:', result.status);
        } catch (mpError) {
            console.error('[STEP 3] ✗ Mercado Pago API error:', mpError);
            console.error('MP Error message:', mpError.message);
            console.error('MP Error cause:', mpError.cause);
            console.error('MP Error details:', JSON.stringify(mpError, null, 2));

            // Extract more specific error message if available
            const errorMsg = mpError.cause?.message || mpError.message || 'Unknown error';
            throw new functions.https.HttpsError('internal', 'Mercado Pago error: ' + errorMsg);
        }

        return {
            status: result.status,
            status_detail: result.status_detail,
            id: result.id,
            point_of_interaction: result.point_of_interaction // Contains QR code for Pix
        };

    } catch (error) {
        console.error('[FINAL ERROR] processPayment failed:', error);
        console.error('Error stack:', error.stack);
        throw new functions.https.HttpsError('internal', 'Payment processing failed: ' + error.message);
    }
});

/**
 * Create a Preference for Checkout Pro
 * Call this from the Frontend when the user clicks 'Pay Online'
 */
exports.createPreference = functions.https.onCall(async (data, context) => {
    // Basic security check
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be logged in.');
    }

    try {
        const { items, pendingOrderId, payer } = data;

        console.log('=== createPreference START ===');
        console.log('PendingOrderId:', pendingOrderId);
        console.log('Items:', items);

        // Get Token
        const accessToken = await getAccessToken();

        // Initialize Client (v2)
        const client = new MercadoPagoConfig({ accessToken: accessToken });
        const preference = new Preference(client);

        // Build preference body
        const body = {
            items: items.map(item => ({
                title: item.title,
                unit_price: Number(item.unit_price),
                quantity: Number(item.quantity),
                currency_id: 'BRL'
            })),
            payer: {
                name: payer.name,
                email: payer.email,
                phone: payer.phone ? {
                    area_code: payer.phone.substring(0, 2),
                    number: payer.phone.substring(2)
                } : undefined
            },
            // Metadata for redundancy
            metadata: {
                pending_order_id: pendingOrderId
            },
            external_reference: pendingOrderId, // Link MP payment to pending_orders doc ID
            back_urls: {
                success: "https://cordel-luzia-acai.web.app/#/pedidos?status=success",
                failure: "https://cordel-luzia-acai.web.app/#/carrinho?status=failure",
                pending: "https://cordel-luzia-acai.web.app/#/pedidos?status=pending"
            },
            auto_return: "approved",
            notification_url: "https://us-central1-cordel-luzia-acai.cloudfunctions.net/mercadoPagoWebhook",
            payment_methods: {
                excluded_payment_types: [
                    { id: "ticket" } // Exclude boleto
                ],
                installments: 12 // Allow up to 12 installments for credit cards
            }
        };

        console.log('Creating preference with body:', JSON.stringify(body, null, 2));
        const result = await preference.create({ body });
        console.log('Preference created successfully. ID:', result.id);

        return {
            id: result.id,
            init_point: result.init_point,
            sandbox_init_point: result.sandbox_init_point
        };

    } catch (error) {
        console.error("Error creating preference:", error);
        console.error('Error stack:', error.stack);
        // Provide more detailed error if possible, but keep it safe
        throw new functions.https.HttpsError('internal', 'Unable to create payment preference: ' + error.message);
    }
});

/**
 * Webhook to receive payment notifications
 * Mercado Pago sends a POST here when payment status changes
 */
exports.mercadoPagoWebhook = functions.https.onRequest(async (req, res) => {
    const topic = req.query.topic || req.query.type;
    const id = req.query.id || req.query['data.id'];

    console.log('=== Webhook received ===');
    console.log('Topic:', topic);
    console.log('ID:', id);

    if (topic === 'payment') {
        try {
            // Get Token
            const accessToken = await getAccessToken();
            const client = new MercadoPagoConfig({ accessToken: accessToken });
            const paymentClient = new Payment(client);

            const payment = await paymentClient.get({ id: id });

            const status = payment.status;
            const pendingOrderId = payment.external_reference;
            const preferenceId = payment.preference_id || null;

            console.log(`Payment ${id} status: ${status}, external_reference: ${pendingOrderId}, preference_id: ${preferenceId}`);

            if (status === 'approved' && pendingOrderId) {
                console.log(`Processing Order with Pending ID: ${pendingOrderId}`);
                    // Fetch the pending order from Firestore
                    const pendingOrderRef = admin.firestore().collection('pending_orders').doc(pendingOrderId);
                    const pendingOrderDoc = await pendingOrderRef.get();

                    if (pendingOrderDoc.exists) {
                        const orderData = pendingOrderDoc.data();
                        console.log('Found pending order data for ID:', pendingOrderId);

                        // Idempotency: avoid duplicate orders (MP may send multiple webhooks for same payment)
                        const existingByPaymentId = await admin.firestore().collection('orders')
                            .where('mercadopagoReference', '==', String(id))
                            .limit(1)
                            .get();
                        const existingByPendingId = await admin.firestore().collection('orders')
                            .where('originalPendingOrderId', '==', pendingOrderId)
                            .limit(1)
                            .get();

                        if (!existingByPaymentId.empty) {
                            console.log('Order already created for this payment id. Skipping.');
                        } else if (!existingByPendingId.empty) {
                            console.log('Order already created for this pending order id. Skipping.');
                        } else {
                            // Create the REAL order in Firestore
                            const orderDoc = {
                                userId: orderData.userId,
                                customerName: orderData.customerName,
                                customerPhone: orderData.customerPhone,
                                customerAddress: orderData.customerAddress,
                                items: orderData.items,
                                total: orderData.total,
                                status: 'pendente',
                                paymentMethod: 'online_payment',
                                paymentStatus: 'approved',
                                paid: true,
                                mercadopagoReference: String(id),
                                originalPendingOrderId: pendingOrderId,
                                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                                updatedAt: admin.firestore.FieldValue.serverTimestamp()
                            };

                            const newOrderRef = await admin.firestore().collection('orders').add(orderDoc);
                            console.log('REAL Order created successfully with ID:', newOrderRef.id);
                        }
                    } else {
                        console.warn(`Pending order document ${pendingOrderId} not found!`);
                    }
            } else if (status === 'approved' && !pendingOrderId) {
                console.warn('Payment approved but no external_reference, cannot link to pending order.');
            }

            res.status(200).send("OK");
        } catch (error) {
            console.error("Error handling webhook:", error);
            console.error('Error stack:', error.stack);
            res.status(500).send("Internal Server Error");
        }
    } else {
        res.status(200).send("OK");
    }
});
