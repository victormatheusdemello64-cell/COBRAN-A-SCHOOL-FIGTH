require('dotenv').config();
const axios = require('axios');

const instance = process.env.ZAPI_INSTANCE;
const token = process.env.ZAPI_TOKEN;

async function enviarMensagem(destino, mensagem) {
    try {
        const response = await axios.post(
            `https://api.z-api.io/instances/${instance}/token/${token}/send-messages`,
            {
                phone: destino,
                message: mensagem
            }
        );
        console.log('Mensagem enviada:', response.data);
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error.response?.data || error.message);
    }
}

enviarMensagem('5541996271050', 'Olá! Teste Z-API funcionando!');
