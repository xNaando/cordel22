const { onCall, onRequest } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const { MercadoPagoConfig, Preference, Payment } = require("mercadopago");
const crypto = require("crypto");

admin.initializeApp();

// Configuração padrão para funções v2
const defaultRegion = { region: "us-central1" }; // Updated for secret manager permissions

/**
 * Rate Limiting Helper
 * Limita requisições por usuário em uma janela de tempo
 */
async function checkRateLimit(uid, functionName, maxRequests = 10, windowMs = 60000) {
    const now = Date.now();
    const windowStart = now - windowMs;

    const rateLimitRef = admin.firestore()
        .collection('rate_limits')
        .doc(`${functionName}_${uid}`);

    const doc = await rateLimitRef.get();

    if (!doc.exists) {
        await rateLimitRef.set({
            requests: [now],
            windowStart: now,
            count: 1
        });
        return true;
    }

    const data = doc.data();
    const requests = (data.requests || []).filter(timestamp => timestamp > windowStart);

    if (requests.length >= maxRequests) {
        return false;
    }

    requests.push(now);
    await rateLimitRef.set({
        requests,
        windowStart: data.windowStart || now,
        count: requests.length
    }, { merge: true });

    return true;
}


// Helper to get Access Token (somente secrets/env)
async function getAccessToken() {
    const envToken = process.env.MERCADOPAGO_ACCESS_TOKEN || process.env.MP_ACCESS_TOKEN;
    if (envToken) return envToken;
    throw new Error("Mercado Pago Access Token não configurado. Defina MERCADOPAGO_ACCESS_TOKEN nas env/Secrets das Functions.");
}

// Helper to get Public Key (não sensível, mas vem de env/secret)
async function getPublicKey() {
    const envPublicKey = process.env.MERCADOPAGO_PUBLIC_KEY || process.env.MP_PUBLIC_KEY;
    if (envPublicKey) return envPublicKey;
    throw new Error("Mercado Pago Public Key não configurada. Defina MERCADOPAGO_PUBLIC_KEY nas env/Secrets das Functions.");
}

// Helper to generate a unique secret code (UUID-like) for webhook validation
function generateSecretCode() {
    // Gera um código único tipo UUID v4
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

/**
 * Create Order - Cloud Function para criar pedidos com segurança
 * SEMPRE cria pedidos com paid: false
 * Apenas o webhook do Mercado Pago pode marcar como paid: true
 */
exports.createOrder = onCall({
    ...defaultRegion,
    secrets: ['MERCADOPAGO_ACCESS_TOKEN', 'MERCADOPAGO_PUBLIC_KEY']
}, async (request) => {
    // Security check
    if (!request.auth) {
        throw new Error('User must be logged in.');
    }

    // Rate limiting: máximo 10 requisições por minuto por usuário
    const uid = request.auth.uid;
    let rateLimitOk = true;
    try {
        rateLimitOk = await checkRateLimit(uid, 'createOrder', 10, 60000);
    } catch (rateLimitError) {
        // Se houver erro no rate limiting (ex: coleção não existe), logar mas continuar
        console.warn('[createOrder] Rate limiting check failed, continuing anyway:', rateLimitError.message);
        rateLimitOk = true; // Permitir continuar em caso de erro no rate limiting
    }

    if (!rateLimitOk) {
        throw new Error('Too many requests. Please try again later.');
    }

    try {
        const {
            userId,
            customerName,
            customerPhone,
            customerAddress,
            items,
            total,
            deliveryFee = 0,
            distance = 0,
            paymentMethod = 'delivery_money'
        } = request.data;

        // Validação de entrada
        if (!userId || !customerName || !customerPhone || !customerAddress) {
            throw new Error('Missing required fields: userId, customerName, customerPhone, customerAddress');
        }

        // Validar que o userId corresponde ao usuário autenticado
        if (userId !== uid) {
            throw new Error('User ID mismatch. Cannot create order for another user.');
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            throw new Error('Items array is required and must not be empty');
        }

        // Validar valores numéricos
        if (typeof total !== 'number' || total <= 0) {
            throw new Error('Total must be a positive number');
        }

        if (typeof deliveryFee !== 'number' || deliveryFee < 0) {
            throw new Error('Delivery fee must be a non-negative number');
        }

        if (typeof distance !== 'number' || distance < 0) {
            throw new Error('Distance must be a non-negative number');
        }

        // Validar limite máximo de valor
        if (total > 100000) { // Limite máximo de R$ 100.000
            throw new Error('Order total exceeds maximum limit');
        }

        // SEGURANÇA CRÍTICA: Recalcular valores usando dados reais do Firestore
        // Não confiar nos valores enviados pelo frontend (podem ser manipulados)

        let calculatedTotal = 0;
        const validatedItems = [];

        // Buscar produtos e adicionais do Firestore para validar preços
        for (const item of items) {
            if (!item.id || typeof item.quantity !== 'number' || item.quantity <= 0) {
                throw new Error('Invalid item: missing id or invalid quantity');
            }
            if (item.quantity > 100) {
                throw new Error('Item quantity exceeds maximum limit');
            }

            // Buscar produto real no Firestore
            const productDoc = await admin.firestore().collection('products').doc(item.id).get();
            if (!productDoc.exists) {
                throw new Error(`Product not found: ${item.id}`);
            }

            const productData = productDoc.data();
            if (!productData.available) {
                throw new Error(`Product is not available: ${productData.name}`);
            }

            // Usar preço REAL do Firestore, não o enviado pelo frontend
            const realProductPrice = productData.price;
            if (typeof realProductPrice !== 'number' || realProductPrice <= 0) {
                throw new Error(`Invalid product price: ${productData.name}`);
            }

            // Validar que o preço enviado não difere muito do real (tolerância de 5% para detectar manipulação)
            const priceDifference = Math.abs(item.price - realProductPrice);
            const priceTolerance = realProductPrice * 0.05; // 5% de tolerância
            if (priceDifference > priceTolerance) {
                throw new Error(`Price mismatch detected for product ${productData.name}. Possible manipulation.`);
            }

            let itemTotal = realProductPrice * item.quantity;

            // Validar acompanhamentos (são gratuitos, apenas armazenar)
            let validatedAccompaniments = [];
            if (item.selectedAccompaniments && Array.isArray(item.selectedAccompaniments)) {
                for (const acc of item.selectedAccompaniments) {
                    if (!acc.id || typeof acc.quantity !== 'number' || acc.quantity <= 0) {
                        continue; // Ignorar acompanhamentos inválidos
                    }

                    // Buscar acompanhamento no Firestore para validar que existe
                    const accDoc = await admin.firestore().collection('accompaniments').doc(acc.id).get();
                    if (!accDoc.exists) {
                        continue; // Ignorar acompanhamentos que não existem mais
                    }

                    const accData = accDoc.data();
                    validatedAccompaniments.push({
                        id: acc.id,
                        name: accData.name,
                        quantity: acc.quantity
                    });
                }
            }

            // Validar e recalcular adicionais usando preços reais
            if (item.selectedAddons && Array.isArray(item.selectedAddons)) {
                const validatedAddons = [];
                for (const addon of item.selectedAddons) {
                    if (!addon.id || typeof addon.quantity !== 'number' || addon.quantity <= 0) {
                        throw new Error('Invalid addon: missing id or invalid quantity');
                    }

                    // Buscar adicional real no Firestore
                    const addonDoc = await admin.firestore().collection('addons').doc(addon.id).get();
                    if (!addonDoc.exists) {
                        throw new Error(`Addon not found: ${addon.id}`);
                    }

                    const addonData = addonDoc.data();
                    if (!addonData.available) {
                        throw new Error(`Addon is not available: ${addonData.name}`);
                    }

                    // Usar preço REAL do Firestore
                    const realAddonPrice = addonData.price;
                    if (typeof realAddonPrice !== 'number' || realAddonPrice < 0) {
                        throw new Error(`Invalid addon price: ${addonData.name}`);
                    }

                    // Validar que o preço enviado não difere muito do real
                    const addonPriceDifference = Math.abs(addon.price - realAddonPrice);
                    const addonPriceTolerance = realAddonPrice * 0.05; // 5% de tolerância
                    if (addonPriceDifference > addonPriceTolerance) {
                        throw new Error(`Addon price mismatch detected for ${addonData.name}. Possible manipulation.`);
                    }

                    itemTotal += realAddonPrice * addon.quantity;

                    validatedAddons.push({
                        id: addon.id,
                        name: addonData.name,
                        price: realAddonPrice, // Usar preço real
                        quantity: addon.quantity
                    });
                }

                validatedItems.push({
                    id: item.id,
                    productName: productData.name,
                    quantity: item.quantity,
                    price: realProductPrice,
                    observation: item.observation || '',
                    selectedAccompaniments: validatedAccompaniments,
                    selectedAddons: validatedAddons
                });
            } else {
                validatedItems.push({
                    id: item.id,
                    productName: productData.name,
                    quantity: item.quantity,
                    price: realProductPrice,
                    observation: item.observation || '',
                    selectedAccompaniments: validatedAccompaniments,
                    selectedAddons: []
                });
            }

            calculatedTotal += itemTotal;
        }

        // Recalcular taxa de entrega usando configurações reais do Firestore
        let recalculatedDeliveryFee = 0;
        if (deliveryFee > 0) {
            // Buscar configurações de entrega do Firestore
            const deliverySettingsDoc = await admin.firestore().collection('settings').doc('delivery').get();
            if (deliverySettingsDoc.exists) {
                const deliverySettings = deliverySettingsDoc.data();
                const minFee = deliverySettings.minFee || 0;
                const pricePerKm = deliverySettings.pricePerKm || 0;

                if (typeof distance === 'number' && distance > 0 && pricePerKm > 0) {
                    // Recalcular taxa usando valores reais
                    const adjustedPricePerKm = pricePerKm * 1.25; // Multiplicador para distância real vs reta
                    const calculatedFee = distance * adjustedPricePerKm;
                    recalculatedDeliveryFee = Math.max(minFee, calculatedFee);

                    // Validar que a taxa enviada não difere muito da calculada (tolerância de 10% para arredondamentos)
                    const feeDifference = Math.abs(deliveryFee - recalculatedDeliveryFee);
                    const feeTolerance = recalculatedDeliveryFee * 0.10; // 10% de tolerância
                    if (feeDifference > feeTolerance) {
                        throw new Error(`Delivery fee mismatch detected. Possible manipulation. Expected: ${recalculatedDeliveryFee.toFixed(2)}, Received: ${deliveryFee.toFixed(2)}`);
                    }
                } else {
                    // Se não há distância ou preço por km, usar a taxa enviada mas validar que não é absurda
                    if (deliveryFee > 1000) { // Limite máximo de R$ 1000
                        throw new Error('Delivery fee exceeds maximum limit');
                    }
                    recalculatedDeliveryFee = deliveryFee;
                }
            } else {
                // Se não há configurações, usar a taxa enviada mas validar
                if (deliveryFee > 1000) {
                    throw new Error('Delivery fee exceeds maximum limit');
                }
                recalculatedDeliveryFee = deliveryFee;
            }
        }

        // Calcular total final usando valores reais
        const finalCalculatedTotal = calculatedTotal + recalculatedDeliveryFee;

        // Validar que o total enviado corresponde ao calculado (com tolerância de 0.50 para arredondamentos)
        if (Math.abs(total - finalCalculatedTotal) > 0.50) {
            throw new Error(`Total mismatch detected. Possible manipulation. Calculated: ${finalCalculatedTotal.toFixed(2)}, Received: ${total.toFixed(2)}`);
        }

        // Validar e normalizar método de pagamento
        // Aceitar 'delivery' e converter para 'delivery_money' para compatibilidade
        let normalizedPaymentMethod = paymentMethod;
        if (paymentMethod === 'delivery') {
            normalizedPaymentMethod = 'delivery_money';
        }

        const validPaymentMethods = ['delivery_money', 'delivery_card', 'online_payment', 'online_pix', 'delivery'];
        if (!validPaymentMethods.includes(paymentMethod)) {
            throw new Error(`Invalid payment method: ${paymentMethod}`);
        }

        // Determinar paymentStatus baseado no método
        let paymentStatus = 'pending';
        if (normalizedPaymentMethod === 'delivery_money' || normalizedPaymentMethod === 'delivery_card') {
            paymentStatus = 'pending'; // Será atualizado quando o pedido for entregue
        } else if (normalizedPaymentMethod.startsWith('online')) {
            paymentStatus = 'pending'; // Será atualizado pelo webhook
        }

        // SEGURANÇA CRÍTICA: Sempre criar com paid: false
        // Apenas o webhook do Mercado Pago pode marcar como paid: true
        // Usar valores RECALCULADOS do servidor, não os enviados pelo frontend
        const orderData = {
            userId: uid, // Usar uid do token, não do request
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            customerAddress: customerAddress.trim(),
            items: validatedItems, // Usar itens validados com preços reais
            total: finalCalculatedTotal, // Usar total recalculado
            deliveryFee: recalculatedDeliveryFee, // Usar taxa recalculada
            distance: distance,
            status: 'pendente',
            paymentMethod: normalizedPaymentMethod, // Usar método normalizado
            paymentStatus: paymentStatus,
            paid: false, // SEMPRE false - apenas webhook pode mudar para true
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
        };

        const orderRef = await admin.firestore().collection('orders').add(orderData);

        return {
            success: true,
            orderId: orderRef.id
        };

    } catch (error) {
        console.error('[createOrder] Error creating order:', error);
        console.error('[createOrder] Error message:', error.message);
        console.error('[createOrder] Error stack:', error.stack);
        console.error('[createOrder] Request data received:', JSON.stringify(request.data, null, 2));

        // Retornar mensagem de erro mais detalhada para debug
        const errorMessage = error.message || 'Unknown error occurred';
        throw new Error(`Failed to create order: ${errorMessage}`);
    }
});

/**
 * Process Payment from Payment Brick
 */
exports.processPayment = onCall({
    ...defaultRegion,
    secrets: ['MERCADOPAGO_ACCESS_TOKEN', 'MERCADOPAGO_PUBLIC_KEY']
}, async (request) => {
    // Security check
    if (!request.auth) {
        throw new Error('User must be logged in.');
    }

    // Rate limiting: máximo 10 requisições por minuto por usuário
    const uid = request.auth.uid;
    const rateLimitOk = await checkRateLimit(uid, 'processPayment', 10, 60000);
    if (!rateLimitOk) {
        throw new Error('Too many requests. Please try again later.');
    }

    try {
        const { formData, orderId } = request.data;

        // Validação de entrada
        if (!formData || !orderId) {
            throw new Error('Missing required fields: formData and orderId');
        }

        if (!formData.payment_method_id) {
            throw new Error('Payment method is required');
        }

        const transactionAmount = formData.transaction_amount || formData.amount;
        if (!transactionAmount || transactionAmount <= 0) {
            throw new Error('Invalid transaction amount');
        }

        if (transactionAmount > 100000) { // Limite máximo de R$ 100.000
            throw new Error('Transaction amount exceeds maximum limit');
        }

        // Get Token with detailed error handling
        let accessToken;
        try {
            accessToken = await getAccessToken();
        } catch (tokenError) {
            console.error('[STEP 1] ✗ Failed to get Access Token:', tokenError);
            throw new Error('Failed to retrieve payment credentials: ' + tokenError.message);
        }

        // Initialize Client (v2)
        const client = new MercadoPagoConfig({ accessToken: accessToken });
        const payment = new Payment(client);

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

        let result;
        try {
            result = await payment.create(paymentData);
        } catch (mpError) {
            console.error('[STEP 3] ✗ Mercado Pago API error:', mpError);
            console.error('MP Error message:', mpError.message);
            console.error('MP Error cause:', mpError.cause);
            console.error('MP Error details:', JSON.stringify(mpError, null, 2));

            // Extract more specific error message if available
            const errorMsg = mpError.cause?.message || mpError.message || 'Unknown error';
            throw new Error('Mercado Pago error: ' + errorMsg);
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
        throw new Error('Payment processing failed: ' + error.message);
    }
});

/**
 * Create a Preference for Checkout Pro
 * Call this from the Frontend when the user clicks 'Pay Online'
 */
exports.createPreference = onCall({
    ...defaultRegion,
    secrets: ['MERCADOPAGO_ACCESS_TOKEN', 'MERCADOPAGO_PUBLIC_KEY']
}, async (request) => {
    // Basic security check
    if (!request.auth) {
        throw new Error('User must be logged in.');
    }

    // Rate limiting: máximo 10 requisições por minuto por usuário
    const uid = request.auth.uid;
    const rateLimitOk = await checkRateLimit(uid, 'createPreference', 10, 60000);
    if (!rateLimitOk) {
        throw new Error('Too many requests. Please try again later.');
    }

    try {
        const { items, pendingOrderId, payer, deliveryFee = 0 } = request.data;

        // Validação de entrada
        if (!items || !Array.isArray(items) || items.length === 0) {
            throw new Error('Items array is required and must not be empty');
        }

        if (!pendingOrderId) {
            throw new Error('Pending order ID is required');
        }

        if (!payer || !payer.email) {
            throw new Error('Payer information with email is required');
        }

        // SEGURANÇA CRÍTICA: Validar e buscar produtos reais do Firestore
        // Não confiar nos dados enviados pelo frontend
        const validatedItemsForMP = [];
        let calculatedTotal = 0;

        for (const item of items) {
            if (!item.productId || typeof item.quantity !== 'number' || item.quantity <= 0) {
                throw new Error('Invalid item: missing productId or invalid quantity');
            }
            if (item.quantity > 100) {
                throw new Error('Item quantity exceeds maximum limit');
            }

            // Buscar produto real no Firestore
            const productDoc = await admin.firestore().collection('products').doc(item.productId).get();
            if (!productDoc.exists) {
                throw new Error(`Product not found: ${item.productId}`);
            }

            const productData = productDoc.data();
            if (!productData.available) {
                throw new Error(`Product is not available: ${productData.name}`);
            }

            const realProductPrice = productData.price;
            if (typeof realProductPrice !== 'number' || realProductPrice <= 0) {
                throw new Error(`Invalid product price: ${productData.name}`);
            }

            let itemTotal = realProductPrice * item.quantity;

            // Validar e buscar adicionais reais do Firestore
            if (item.addonIds && Array.isArray(item.addonIds)) {
                for (const addonItem of item.addonIds) {
                    if (!addonItem.id || typeof addonItem.quantity !== 'number' || addonItem.quantity <= 0) {
                        throw new Error('Invalid addon: missing id or invalid quantity');
                    }

                    const addonDoc = await admin.firestore().collection('addons').doc(addonItem.id).get();
                    if (!addonDoc.exists) {
                        throw new Error(`Addon not found: ${addonItem.id}`);
                    }

                    const addonData = addonDoc.data();
                    if (!addonData.available) {
                        throw new Error(`Addon is not available: ${addonData.name}`);
                    }

                    const realAddonPrice = addonData.price;
                    if (typeof realAddonPrice !== 'number' || realAddonPrice < 0) {
                        throw new Error(`Invalid addon price: ${addonData.name}`);
                    }

                    itemTotal += realAddonPrice * addonItem.quantity;
                }
            }

            calculatedTotal += itemTotal;

            // Usar nome e preço REAL do banco para Mercado Pago
            validatedItemsForMP.push({
                title: productData.name, // Nome real do banco
                unit_price: itemTotal / item.quantity, // Preço real calculado
                quantity: item.quantity,
                currency_id: 'BRL'
            });
        }

        // Adicionar taxa de entrega como item separado se houver (validar também)
        if (deliveryFee > 0) {
            // Validar taxa de entrega usando configurações reais do Firestore
            const deliverySettingsDoc = await admin.firestore().collection('settings').doc('delivery').get();
            if (deliverySettingsDoc.exists) {
                const deliverySettings = deliverySettingsDoc.data();
                const minFee = deliverySettings.minFee || 0;
                const pricePerKm = deliverySettings.pricePerKm || 0;

                // Buscar pending_order para obter distância
                const pendingOrderDoc = await admin.firestore().collection('pending_orders').doc(pendingOrderId).get();
                if (pendingOrderDoc.exists) {
                    const pendingData = pendingOrderDoc.data();
                    const distance = pendingData.distance || 0;

                    if (distance > 0 && pricePerKm > 0) {
                        const adjustedPricePerKm = pricePerKm * 1.25;
                        const calculatedFee = distance * adjustedPricePerKm;
                        const recalculatedFee = Math.max(minFee, calculatedFee);

                        // Validar que a taxa enviada não difere muito da calculada
                        const feeDifference = Math.abs(deliveryFee - recalculatedFee);
                        const feeTolerance = recalculatedFee * 0.10;
                        if (feeDifference > feeTolerance) {
                            throw new Error(`Delivery fee mismatch detected. Possible manipulation.`);
                        }
                    }
                }
            }

            validatedItemsForMP.push({
                title: 'Taxa de Entrega',
                unit_price: deliveryFee,
                quantity: 1,
                currency_id: 'BRL'
            });
            calculatedTotal += deliveryFee;
        }


        // Gerar código secreto único para validação do webhook
        const secretCode = generateSecretCode();

        // Salvar código secreto no pending_order ANTES de criar a preference
        await admin.firestore().collection('pending_orders').doc(pendingOrderId).update({
            webhookSecretCode: secretCode,
            preferenceCreatedAt: admin.firestore.FieldValue.serverTimestamp()
        });

        // Get Token
        const accessToken = await getAccessToken();

        // Initialize Client (v2)
        const client = new MercadoPagoConfig({ accessToken: accessToken });
        const preference = new Preference(client);

        // Build preference body usando dados validados do banco
        const body = {
            items: validatedItemsForMP, // Usar itens validados com dados reais do banco
            payer: {
                name: payer.name,
                email: payer.email,
                phone: payer.phone ? {
                    area_code: payer.phone.substring(0, 2),
                    number: payer.phone.substring(2)
                } : undefined
            },
            // Metadata - incluir código secreto para validação no webhook
            metadata: {
                pending_order_id: pendingOrderId,
                secret_code: secretCode // Código secreto para validação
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
                installments: 1 // Allow up to 1 installments for credit cards
            }
        };

        const result = await preference.create({ body });

        return {
            id: result.id,
            init_point: result.init_point,
            sandbox_init_point: result.sandbox_init_point
        };

    } catch (error) {
        console.error("Error creating preference:", error);
        console.error('Error stack:', error.stack);
        // Provide more detailed error if possible, but keep it safe
        throw new Error('Unable to create payment preference: ' + error.message);
    }
});

/**
 * Get Mercado Pago Public Key (safe to expose to frontend)
 * Returns only the public key, never the access token
 * Public key is safe to expose - it's designed to be used in frontend
 */
exports.getMercadoPagoPublicKey = onCall({
    ...defaultRegion,
    secrets: ['MERCADOPAGO_PUBLIC_KEY']
}, async (request) => {
    // Verificar se usuário está autenticado (qualquer usuário autenticado pode obter a public key)
    if (!request.auth) {
        throw new Error('User must be authenticated to access payment configuration.');
    }

    try {
        const publicKey = await getPublicKey();
        return { success: true, publicKey };
    } catch (error) {
        console.error('Error getting public key:', error);
        throw new Error('Unable to retrieve payment configuration: ' + error.message);
    }
});

/**
 * Webhook to receive payment notifications
 * Mercado Pago sends a POST here when payment status changes
 *
 * NOTA: Em produção, adicionar validação de assinatura do webhook do Mercado Pago
 * usando o header 'x-signature' e o 'x-request-id' para evitar requisições falsas
 */
exports.mercadoPagoWebhook = onRequest({
    ...defaultRegion,
    secrets: ['MERCADOPAGO_ACCESS_TOKEN']
}, async (req, res) => {
    // Validar método HTTP
    if (req.method !== 'GET' && req.method !== 'POST') {
        return res.status(405).send('Method Not Allowed');
    }

    const topic = req.query.topic || req.query.type;
    const id = req.query.id || req.query['data.id'];

    // Validação básica de parâmetros
    if (!topic || !id) {
        return res.status(400).send('Bad Request: Missing topic or id');
    }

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
            const metadata = payment.metadata || {};

            if (status === 'approved' && pendingOrderId) {
                try {
                    // PRIMEIRA VERIFICAÇÃO: Verificar se já existe pedido (fora da transação)
                    const existingByPaymentId = await admin.firestore().collection('orders')
                        .where('mercadopagoReference', '==', String(id))
                        .limit(1)
                        .get();

                    if (!existingByPaymentId.empty) {
                        console.log('[WEBHOOK] Order already exists with payment ID:', id);
                        return res.status(200).send("OK - Order already exists");
                    }

                    const existingByPendingId = await admin.firestore().collection('orders')
                        .where('originalPendingOrderId', '==', pendingOrderId)
                        .limit(1)
                        .get();

                    if (!existingByPendingId.empty) {
                        console.log('[WEBHOOK] Order already exists with pending_order_id:', pendingOrderId);
                        return res.status(200).send("OK - Order already exists");
                    }

                    // Usar transação para garantir idempotência e evitar duplicação
                    let customerUpsertData = null;
                    await admin.firestore().runTransaction(async (transaction) => {
                        // Fetch the pending order from Firestore dentro da transação
                        const pendingOrderRef = admin.firestore().collection('pending_orders').doc(pendingOrderId);
                        const pendingOrderDoc = await transaction.get(pendingOrderRef);

                        if (!pendingOrderDoc.exists) {
                            console.error('[WEBHOOK] Pending order not found:', pendingOrderId);
                            throw new Error('Pending order not found');
                        }

                        const orderData = pendingOrderDoc.data();

                        // VALIDAÇÃO DE CÓDIGO SECRETO - Proteção contra webhooks falsos
                        const storedSecretCode = orderData.webhookSecretCode;
                        const receivedSecretCode = metadata.secret_code;

                        if (!storedSecretCode) {
                            console.error('[SECURITY] Pending order missing secret code. Webhook rejected.');
                            throw new Error('Forbidden: Invalid payment reference');
                        }

                        if (!receivedSecretCode || receivedSecretCode !== storedSecretCode) {
                            throw new Error('Forbidden: Invalid secret code');
                        }

                        // Verificar se já foi processado (flag no pending_order) - dentro da transação
                        if (orderData.orderCreated === true) {
                            console.log('[WEBHOOK] Order already created for pending_order:', pendingOrderId);
                            throw new Error('Order already created'); // Sair da transação
                        }

                        // SEGURANÇA CRÍTICA: Validar e buscar produtos reais do Firestore
                        // Não confiar nos dados do pending_order (podem ter sido manipulados)
                        const validatedItems = [];
                        let calculatedTotal = 0;

                        if (!orderData.items || !Array.isArray(orderData.items)) {
                            throw new Error('Invalid items in pending order');
                        }

                        for (const item of orderData.items) {
                            if (!item.id || typeof item.quantity !== 'number' || item.quantity <= 0) {
                                throw new Error('Invalid item: missing id or invalid quantity');
                            }

                            // Buscar produto real no Firestore
                            const productDoc = await admin.firestore().collection('products').doc(item.id).get();
                            if (!productDoc.exists) {
                                throw new Error(`Product not found: ${item.id}`);
                            }

                            const productData = productDoc.data();
                            if (!productData.available) {
                                throw new Error(`Product is not available: ${productData.name}`);
                            }

                            const realProductPrice = productData.price;
                            if (typeof realProductPrice !== 'number' || realProductPrice <= 0) {
                                throw new Error(`Invalid product price: ${productData.name}`);
                            }

                            let itemTotal = realProductPrice * item.quantity;

                            // Validar acompanhamentos (são gratuitos, apenas armazenar)
                            const validatedAccompaniments = [];
                            if (item.selectedAccompaniments && Array.isArray(item.selectedAccompaniments)) {
                                for (const accItem of item.selectedAccompaniments) {
                                    if (!accItem.id || typeof accItem.quantity !== 'number' || accItem.quantity <= 0) {
                                        continue;
                                    }
                                    const accDoc = await admin.firestore().collection('accompaniments').doc(accItem.id).get();
                                    if (!accDoc.exists) continue;
                                    const accData = accDoc.data();
                                    validatedAccompaniments.push({
                                        id: accItem.id,
                                        name: accData.name,
                                        quantity: accItem.quantity
                                    });
                                }
                            }

                            // Validar e buscar adicionais reais do Firestore
                            const validatedAddons = [];
                            if (item.selectedAddons && Array.isArray(item.selectedAddons)) {
                                for (const addonItem of item.selectedAddons) {
                                    if (!addonItem.id || typeof addonItem.quantity !== 'number' || addonItem.quantity <= 0) {
                                        throw new Error('Invalid addon: missing id or invalid quantity');
                                    }

                                    const addonDoc = await admin.firestore().collection('addons').doc(addonItem.id).get();
                                    if (!addonDoc.exists) {
                                        throw new Error(`Addon not found: ${addonItem.id}`);
                                    }

                                    const addonData = addonDoc.data();
                                    if (!addonData.available) {
                                        throw new Error(`Addon is not available: ${addonData.name}`);
                                    }

                                    const realAddonPrice = addonData.price;
                                    if (typeof realAddonPrice !== 'number' || realAddonPrice < 0) {
                                        throw new Error(`Invalid addon price: ${addonData.name}`);
                                    }

                                    itemTotal += realAddonPrice * addonItem.quantity;

                                    validatedAddons.push({
                                        id: addonItem.id,
                                        name: addonData.name,
                                        price: realAddonPrice,
                                        quantity: addonItem.quantity
                                    });
                                }
                            }

                            calculatedTotal += itemTotal;

                            validatedItems.push({
                                id: item.id,
                                productName: productData.name,
                                quantity: item.quantity,
                                price: realProductPrice,
                                observation: item.observation || '',
                                selectedAccompaniments: validatedAccompaniments,
                                selectedAddons: validatedAddons
                            });
                        }

                        // Recalcular taxa de entrega usando configurações reais do Firestore
                        let recalculatedDeliveryFee = orderData.deliveryFee || 0;
                        if (recalculatedDeliveryFee > 0) {
                            const deliverySettingsDoc = await admin.firestore().collection('settings').doc('delivery').get();
                            if (deliverySettingsDoc.exists) {
                                const deliverySettings = deliverySettingsDoc.data();
                                const minFee = deliverySettings.minFee || 0;
                                const pricePerKm = deliverySettings.pricePerKm || 0;
                                const distance = orderData.distance || 0;

                                if (distance > 0 && pricePerKm > 0) {
                                    const adjustedPricePerKm = pricePerKm * 1.25;
                                    const calculatedFee = distance * adjustedPricePerKm;
                                    recalculatedDeliveryFee = Math.max(minFee, calculatedFee);
                                }
                            }
                        }

                        // Calcular total final usando valores reais
                        const finalCalculatedTotal = calculatedTotal + recalculatedDeliveryFee;

                        // Validar que o total do pending_order corresponde ao calculado (tolerância de 0.50)
                        if (Math.abs(orderData.total - finalCalculatedTotal) > 0.50) {
                            throw new Error(`Total mismatch detected. Possible manipulation. Calculated: ${finalCalculatedTotal.toFixed(2)}, Received: ${orderData.total.toFixed(2)}`);
                        }

                        // Criar o pedido REAL no Firestore usando dados validados do banco
                        const orderDoc = {
                            userId: orderData.userId,
                            customerName: orderData.customerName,
                            customerPhone: orderData.customerPhone,
                            customerAddress: orderData.customerAddress,
                            items: validatedItems, // Usar itens validados com dados reais do banco
                            total: finalCalculatedTotal, // Usar total recalculado
                            deliveryFee: recalculatedDeliveryFee, // Usar taxa recalculada
                            distance: orderData.distance || 0,
                            status: 'pendente',
                            paymentMethod: 'online_payment',
                            paymentStatus: 'approved',
                            paid: true,
                            mercadopagoReference: String(id),
                            originalPendingOrderId: pendingOrderId,
                            createdAt: admin.firestore.FieldValue.serverTimestamp(),
                            updatedAt: admin.firestore.FieldValue.serverTimestamp()
                        };

                        const orderRef = admin.firestore().collection('orders').doc();
                        transaction.set(orderRef, orderDoc);

                        // Marcar pending_order como processado
                        transaction.update(pendingOrderRef, {
                            orderCreated: true,
                            orderCreatedAt: admin.firestore.FieldValue.serverTimestamp(),
                            orderId: orderRef.id
                        });

                        // Capturar dados para upsert do cliente (fora da transação)
                        const fallbackEmail = (orderData.customerEmail && orderData.customerEmail.trim())
                          ? orderData.customerEmail.trim()
                          : `${(orderData.customerName || 'cliente').replace(/\s+/g, '').toLowerCase()}@cliente.com`;

                        customerUpsertData = {
                            name: orderData.customerName,
                            phone: orderData.customerPhone,
                            address: orderData.customerAddress,
                            cep: orderData.customerCep || '',
                            street: orderData.customerStreet || '',
                            number: orderData.customerNumber || '',
                            neighborhood: orderData.customerNeighborhood || '',
                            city: orderData.customerCity || '',
                            state: orderData.customerState || '',
                            complement: orderData.customerComplement || '',
                            email: fallbackEmail,
                            total: finalCalculatedTotal,
                            orderId: orderRef.id
                        };

                        console.log('[WEBHOOK] Order created successfully:', orderRef.id);
                    });

                    // Upsert do cliente após a transação
                    if (customerUpsertData) {
                        const phoneDigits = customerUpsertData.phone.replace(/\D/g, '');
                        if (phoneDigits) {
                            const customerRef = admin.firestore().collection('customers').doc(phoneDigits);
                            const customerDoc = await customerRef.get();
                            const addressFields = {
                                address: customerUpsertData.address,
                                cep: customerUpsertData.cep,
                                street: customerUpsertData.street,
                                number: customerUpsertData.number,
                                neighborhood: customerUpsertData.neighborhood,
                                city: customerUpsertData.city,
                                state: customerUpsertData.state,
                                complement: customerUpsertData.complement,
                            };
                            if (customerDoc.exists) {
                                await customerRef.update({
                                    name: customerUpsertData.name,
                                    email: customerUpsertData.email,
                                    ...addressFields,
                                    totalOrders: admin.firestore.FieldValue.increment(1),
                                    totalSpent: admin.firestore.FieldValue.increment(customerUpsertData.total),
                                    lastOrderAt: admin.firestore.FieldValue.serverTimestamp(),
                                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                                });
                            } else {
                                await customerRef.set({
                                    name: customerUpsertData.name,
                                    phone: customerUpsertData.phone,
                                    email: customerUpsertData.email,
                                    ...addressFields,
                                    totalOrders: 1,
                                    totalSpent: customerUpsertData.total,
                                    firstOrderAt: admin.firestore.FieldValue.serverTimestamp(),
                                    lastOrderAt: admin.firestore.FieldValue.serverTimestamp(),
                                    createdAt: admin.firestore.FieldValue.serverTimestamp(),
                                    updatedAt: admin.firestore.FieldValue.serverTimestamp()
                                });
                            }
                            console.log('[WEBHOOK] Customer upserted:', phoneDigits);
                        }
                    }
                } catch (transactionError) {
                    // Se for erro de validação, retornar erro apropriado
                    if (transactionError.message.includes('Forbidden')) {
                        console.error('[WEBHOOK] Security error:', transactionError.message);
                        return res.status(403).send(transactionError.message);
                    }
                    // Se for erro de "já criado", apenas retornar OK
                    if (transactionError.message.includes('already created') || transactionError.message.includes('not found')) {
                        console.log('[WEBHOOK] Order processing skipped:', transactionError.message);
                        return res.status(200).send("OK - Already processed");
                    }
                    // Outros erros de transação (concorrência, etc) - logar mas não falhar
                    console.error('[WEBHOOK] Transaction error:', transactionError.message);
                    // Verificar se o pedido foi criado mesmo assim (pode ter sido criado por outro webhook simultâneo)
                    const existingCheck = await admin.firestore().collection('orders')
                        .where('mercadopagoReference', '==', String(id))
                        .limit(1)
                        .get();
                    if (!existingCheck.empty) {
                        console.log('[WEBHOOK] Order exists despite transaction error (duplicate webhook handled)');
                        return res.status(200).send("OK - Order exists");
                    }
                    // Se não existe e houve erro, retornar erro
                    return res.status(500).send("Internal Server Error");
                }
            }

            res.status(200).send("OK");
        } catch (error) {
            res.status(500).send("Internal Server Error");
        }
    } else {
        res.status(200).send("OK");
    }
});
