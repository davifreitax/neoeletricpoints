<?php
// =============================================================================
// IEM — configuração do Assistente com IA (opcional)
//
// 1. Copie este arquivo para "config.php" na mesma pasta (public_html/api/).
// 2. Escolha o provedor e cole a sua chave de API.
// 3. Pronto: o assistente passa a responder em linguagem natural.
//
// Sem o config.php o assistente continua funcionando, respondendo direto com
// os dados do mapa (sem custo e sem chave).
// NUNCA envie o config.php para o GitHub.
// =============================================================================
return [
    // 'anthropic' (Claude), 'openai' (ChatGPT) ou 'gemini' (Google)
    'provider' => 'anthropic',

    // Chave de API do provedor escolhido
    'api_key' => 'COLE_SUA_CHAVE_AQUI',

    // Modelo (deixe vazio para usar o padrão do provedor; confira os nomes
    // atuais na documentação do provedor)
    'model' => '',

    // Limite de perguntas por minuto por usuário (proteção de custo)
    'rate_limit_per_minute' => 15,

    // Domínio autorizado a usar a API (ex.: 'https://mapa.indicaservicos.com.br').
    // Vazio = aceita apenas chamadas do próprio domínio.
    'allowed_origin' => '',
];
