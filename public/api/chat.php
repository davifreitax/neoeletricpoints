<?php
// =============================================================================
// IEM — Assistente: ponte segura entre o mapa e um provedor de IA.
// A chave de API fica só no servidor (config.php). O navegador envia a
// pergunta e os fatos já calculados a partir dos dados do mapa; a IA apenas
// redige a resposta, sem inventar dados.
// =============================================================================
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

$configFile = __DIR__ . '/config.php';
$config = is_file($configFile) ? require $configFile : null;
$enabled = is_array($config)
    && !empty($config['api_key'])
    && $config['api_key'] !== 'COLE_SUA_CHAVE_AQUI'
    && function_exists('curl_init');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    respond(200, ['enabled' => $enabled]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['error' => 'Método não permitido.']);
}
if (!$enabled) {
    respond(503, ['error' => 'Assistente com IA não configurado no servidor.']);
}

// --- Origem: só o próprio site pode chamar -----------------------------------
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
$allowed = trim((string)($config['allowed_origin'] ?? ''));
if ($origin !== '') {
    $originHost = parse_url($origin, PHP_URL_HOST);
    $ok = ($allowed !== '' && rtrim($origin, '/') === rtrim($allowed, '/')) || $originHost === explode(':', $host)[0];
    if (!$ok) respond(403, ['error' => 'Origem não autorizada.']);
}

// --- Limite de uso por IP ------------------------------------------------------
$limit = max(1, (int)($config['rate_limit_per_minute'] ?? 15));
$ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
$bucket = sys_get_temp_dir() . '/iem_rl_' . hash('sha256', $ip) . '.json';
$now = time();
$hits = [];
if (is_file($bucket)) {
    $hits = json_decode((string)@file_get_contents($bucket), true) ?: [];
    $hits = array_values(array_filter($hits, fn($t) => $t > $now - 60));
}
if (count($hits) >= $limit) {
    respond(429, ['error' => 'Muitas perguntas em pouco tempo. Aguarde um minuto.']);
}
$hits[] = $now;
@file_put_contents($bucket, json_encode($hits), LOCK_EX);

// --- Entrada ------------------------------------------------------------------
$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 24000) respond(413, ['error' => 'Pergunta muito longa.']);
$in = json_decode($raw, true);
if (!is_array($in)) respond(400, ['error' => 'Requisição inválida.']);

$clip = fn($v, int $n) => mb_substr(trim((string)$v), 0, $n);
$question = $clip($in['question'] ?? '', 600);
$facts = $clip($in['facts'] ?? '', 6000);
$draft = $clip($in['draft'] ?? '', 3000);
$context = json_encode($in['context'] ?? [], JSON_UNESCAPED_UNICODE);
if ($question === '') respond(400, ['error' => 'Pergunta vazia.']);

$history = [];
foreach (array_slice(is_array($in['history'] ?? null) ? $in['history'] : [], -6) as $h) {
    $role = ($h['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
    $text = $clip($h['text'] ?? '', 800);
    if ($text !== '') $history[] = ['role' => $role, 'text' => $text];
}

$system = <<<TXT
Você é o Assistente do IEM (Indica Electric Map), ferramenta da INDICA Assessoria e Serviços para equipes de campo e operação da rede elétrica de distribuição no Rio de Janeiro.
Regras:
- Responda sempre em português do Brasil, de forma direta e cordial, com no máximo 120 palavras.
- Use SOMENTE os fatos fornecidos em "FATOS DO MAPA" para números, códigos, cidades, alimentadores e distâncias. Nunca invente dados.
- Se os fatos não responderem à pergunta, diga isso claramente e sugira como perguntar (ex.: código do ativo, alimentador, cidade).
- Pode explicar conceitos gerais de redes de distribuição (religador, chave fusível, seccionalizador etc.) com conhecimento técnico correto.
- Formatação permitida: **negrito** e listas com "- ". Sem títulos, sem tabelas, sem links.
- A interface já mostra os ativos encontrados e os botões de rota abaixo da sua resposta; não repita listas longas de códigos.
TXT;

$userPrompt = "PERGUNTA: {$question}\n\nFATOS DO MAPA: {$facts}\n\nCONTEXTO: {$context}\n\nRASCUNHO AUTOMÁTICO (reescreva melhor, mantendo os fatos): {$draft}";

$provider = strtolower((string)($config['provider'] ?? 'anthropic'));
$key = (string)$config['api_key'];
$model = trim((string)($config['model'] ?? ''));

function http_post_json(string $url, array $headers, array $body): array
{
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers),
        CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
        CURLOPT_TIMEOUT => 30,
        CURLOPT_CONNECTTIMEOUT => 8,
    ]);
    $res = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    return [$status, is_string($res) ? json_decode($res, true) : null];
}

$reply = null;
if ($provider === 'anthropic') {
    $messages = [];
    foreach ($history as $h) $messages[] = ['role' => $h['role'], 'content' => $h['text']];
    $messages[] = ['role' => 'user', 'content' => $userPrompt];
    // A API exige alternância user/assistant começando por user
    while ($messages && $messages[0]['role'] !== 'user') array_shift($messages);
    [$st, $data] = http_post_json('https://api.anthropic.com/v1/messages', [
        'x-api-key: ' . $key,
        'anthropic-version: 2023-06-01',
    ], [
        'model' => $model ?: 'claude-haiku-5-5',
        'max_tokens' => 500,
        'system' => $system,
        'messages' => $messages,
    ]);
    if ($st === 200) {
        $reply = implode('', array_map(fn($c) => $c['text'] ?? '', $data['content'] ?? []));
    }
} elseif ($provider === 'openai') {
    $messages = [['role' => 'system', 'content' => $system]];
    foreach ($history as $h) $messages[] = ['role' => $h['role'], 'content' => $h['text']];
    $messages[] = ['role' => 'user', 'content' => $userPrompt];
    [$st, $data] = http_post_json('https://api.openai.com/v1/chat/completions', [
        'Authorization: Bearer ' . $key,
    ], [
        'model' => $model ?: 'gpt-4o-mini',
        'max_tokens' => 500,
        'messages' => $messages,
    ]);
    if ($st === 200) $reply = $data['choices'][0]['message']['content'] ?? null;
} elseif ($provider === 'gemini') {
    $contents = [];
    foreach ($history as $h) {
        $contents[] = ['role' => $h['role'] === 'assistant' ? 'model' : 'user', 'parts' => [['text' => $h['text']]]];
    }
    $contents[] = ['role' => 'user', 'parts' => [['text' => $userPrompt]]];
    $m = $model ?: 'gemini-2.0-flash';
    [$st, $data] = http_post_json(
        'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($m) . ':generateContent',
        ['x-goog-api-key: ' . $key],
        [
            'systemInstruction' => ['parts' => [['text' => $system]]],
            'contents' => $contents,
            'generationConfig' => ['maxOutputTokens' => 500],
        ]
    );
    if ($st === 200) $reply = $data['candidates'][0]['content']['parts'][0]['text'] ?? null;
} else {
    respond(500, ['error' => 'Provedor de IA desconhecido no config.php.']);
}

if (!$reply) {
    // O navegador usa a resposta automática quando a IA falha
    respond(502, ['error' => 'A IA não respondeu. Usando a resposta automática.']);
}
respond(200, ['reply' => trim($reply)]);
