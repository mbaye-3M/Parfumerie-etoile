require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const nodemailer = require('nodemailer');

const app = express();

app.use(cors());
app.use(express.json());

const WAVE_SECRET_KEY = process.env.WAVE_SECRET_KEY;

// Configuration du transporteur Nodemailer
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Route 1 : Création de la session de paiement Wave
app.post('/api/create-wave-session', async (req, res) => {
    try {
        const { amount } = req.body;

        const response = await axios.post('https://api.wave.com/v1/checkout/sessions', {
            amount: amount,
            currency: "XOF",
            success_url: "http://127.0.0.1:5500/index.html?payment=success", 
            error_url: "http://127.0.0.1:5500/index.html?payment=error"
        }, {
            headers: {
                'Authorization': `Bearer ${WAVE_SECRET_KEY}`
            }
        });

        res.json({ checkoutUrl: response.data.wave_launch_url });
    } catch (error) {
        console.error("Erreur API Wave:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: "Impossible de générer le lien de paiement." });
    }
});

// Route 2 : Envoi automatique de l'e-mail de confirmation
app.post('/api/send-order-email', async (req, res) => {
    try {
        const { name, phone, deliveryOption, deliveryFee, subtotal, finalTotal, items, isWavePaid } = req.body;

        // Construction de la liste des produits en HTML
        let itemsListHtml = '';
        items.forEach(item => {
            itemsListHtml += `
                <li style="padding: 10px 0; border-bottom: 1px solid #eee;">
                    <strong>${item.name}</strong> (${item.variant || 'Standard'}) <br>
                    Quantité : x${item.qty} — Spécification : ${(item.price * item.qty).toLocaleString()} FCFA
                </li>`;
        });

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: process.env.EMAIL_RECEIVER,
            subject: isWavePaid ? `🚨 COMMANDE PAYÉE WAVE — ${name}` : `🛍️ Nouvelle Commande — ${name}`,
            html: `
                <div style="font-family: 'Montserrat', Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 12px; padding: 25px;">
                    <h2 style="color: #d81b60; text-align: center; border-bottom: 2px solid #fce4ec; padding-bottom: 15px;">Détails de la commande</h2>
                    
                    ${isWavePaid ? `
                    <div style="background-color: #e8f5e9; color: #2e7d32; padding: 12px; border-radius: 8px; text-align: center; font-weight: bold; margin-bottom: 20px;">
                        ✅ Règlement effectué avec succès via Wave Mobile Money
                    </div>` : ''}

                    <p><strong>Nom du client :</strong> ${name}</p>
                    <p><strong>Téléphone :</strong> ${phone}</p>
                    <p><strong>Zone de livraison :</strong> ${deliveryOption}</p>
                    
                    <h3 style="color: #1a1a1a; margin-top: 25px;">Articles commandés</h3>
                    <ul style="list-style: none; padding-left: 0;">
                        ${itemsListHtml}
                    </ul>
                    
                    <div style="background-color: #fce4ec; padding: 15px; border-radius: 8px; margin-top: 25px;">
                        <p style="margin: 5px 0; display: flex; justify-content: space-between;"><span>Sous-total :</span> <strong>${subtotal.toLocaleString()} FCFA</strong></p>
                        <p style="margin: 5px 0; display: flex; justify-content: space-between;"><span>Frais de port :</span> <strong>${deliveryFee > 0 ? deliveryFee.toLocaleString() + ' FCFA' : 'Gratuit'}</strong></p>
                        <hr style="border: 0; border-top: 1px solid #d81b60; margin: 10px 0;">
                        <h3 style="color: #d81b60; margin: 0; display: flex; justify-content: space-between;"><span>Total Général :</span> <span>${finalTotal.toLocaleString()} FCFA</span></h3>
                    </div>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        res.json({ success: true, message: "Notification e-mail transmise au gérant." });

    } catch (error) {
        console.error("Erreur lors de l'envoi du mail :", error);
        res.status(500).json({ error: "Échec de la transmission du message." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Serveur backend démarré sur http://localhost:${PORT}`);
});