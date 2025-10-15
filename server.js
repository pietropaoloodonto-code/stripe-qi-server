// server.js
const express = require('express');
const app = express();
const stripe = require('stripe')('SUA_CHAVE_LIVE_DO_STRIPE'); // coloque aqui sua chave live do Stripe

app.use(express.json());

// Rota para criar a sessão de pagamento
app.post('/create-checkout-session', async (req, res) => {
  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'Teste de QI Profissional',
            },
            unit_amount: 999, // $9,99 em centavos
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: 'https://2152df21-teste-qi-profissional-zeta.lasy.pro/quiz?success=true',
