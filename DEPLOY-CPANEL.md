# Publicar o IEM no cPanel da HostGator

O IEM é um site estático (HTML, JS e JSON) com um único arquivo PHP opcional para o assistente
com IA. Funciona em qualquer plano de hospedagem compartilhada da HostGator, sem Node.js no
servidor.

## 1. Gerar o pacote

No computador, dentro da pasta do projeto:

```bash
npm install
npm run build
npm run package:cpanel
```

O arquivo `dist/iem-cpanel.zip` (cerca de 7 MB) contém tudo o que vai para o servidor.

## 2. Escolher onde publicar

O IEM precisa ficar na **raiz** de um domínio ou subdomínio. Recomendado: criar um subdomínio.

1. cPanel → **Domínios** (ou **Subdomínios**) → criar, por exemplo, `mapa.seudominio.com.br`.
2. Anote a pasta raiz criada (ex.: `public_html/mapa`).

## 3. Enviar os arquivos

1. cPanel → **Gerenciador de Arquivos** → abra a pasta raiz do passo anterior.
2. **Carregar** → selecione `iem-cpanel.zip`.
3. Clique com o botão direito no zip → **Extrair** → confirme na mesma pasta.
4. Apague o zip depois de extrair.
5. Em **Configurações** (canto superior direito), marque **Mostrar arquivos ocultos** e confira se
   o arquivo `.htaccess` está na pasta.

A pasta deve ficar assim:

```
index.html   404.html   favicon.ico   manifest.webmanifest   .htaccess
_next/   brand/   data/   api/
```

## 4. Ativar HTTPS (obrigatório para o GPS)

Os navegadores só liberam a localização em sites com HTTPS.

1. cPanel → **SSL/TLS Status** → selecione o domínio → **Run AutoSSL**.
2. Aguarde alguns minutos e acesse `https://mapa.seudominio.com.br`.

O `.htaccess` já redireciona HTTP para HTTPS automaticamente.

## 5. (Opcional) Ligar a IA no assistente

Sem esta etapa o assistente já funciona, respondendo direto com os dados do mapa.

1. Crie uma chave de API em um provedor:
   - Claude (Anthropic): https://console.anthropic.com
   - ChatGPT (OpenAI): https://platform.openai.com
   - Gemini (Google): https://aistudio.google.com
2. No Gerenciador de Arquivos, entre em `api/`, copie `config.example.php` e renomeie a cópia para
   `config.php`.
3. Edite o `config.php`: escolha o `provider`, cole a `api_key` e, se quiser, defina o `model`.
   Os nomes de modelo mudam com o tempo; confira o nome atual na documentação do provedor.
4. cPanel → **Selecionar versão do PHP**: use PHP 8.0 ou superior com a extensão `curl` ativa.
5. Teste em `https://mapa.seudominio.com.br/api/chat.php?status=1`. O resultado deve ser
   `{"enabled":true}`.

Proteções já incluídas: a chave fica só no servidor, o acesso ao `config.php` é bloqueado, só o
próprio site pode chamar a API e há limite de perguntas por minuto (`rate_limit_per_minute`).

## 6. Uso sem internet

O pacote já inclui o `sw.js`, que deixa o app disponível offline. Isso exige HTTPS (passo 4). No
celular:

1. Abra o site com internet e instale na tela inicial (Android: menu → **Instalar app**; iPhone:
   Compartilhar → **Adicionar à Tela de Início**).
2. Em **Uso sem internet**, baixe as bases onde a equipe trabalha, de preferência no Wi-Fi.

Depois de publicar uma versão nova, os aparelhos atualizam o app sozinhos na próxima abertura com
internet. Os mapas baixados são mantidos.

## 7. Atualizar o mapa depois

Repita os passos 1 e 3 (extrair por cima substitui os arquivos). O `api/config.php` não vem no
pacote, então a chave configurada no servidor é mantida.

## Solução de problemas

| Sintoma | Causa provável |
|---|---|
| Mapa abre, mas aparece "Não foi possível carregar os ativos" | Pasta `data/` não foi extraída ou está em outro lugar |
| Página em branco ou sem estilo | Pasta `_next/` faltando, ou o site não está na raiz do domínio |
| "Localização bloqueada" | Site sem HTTPS ou permissão negada no navegador |
| Assistente diz "Responde com os dados do mapa" mesmo com chave | `config.php` com chave vazia, PHP sem `curl` ou nome do arquivo errado |
| Carregamento lento na primeira visita | Normal: são cerca de 24 MB de dados, comprimidos para cerca de 4 MB pelo `.htaccess`. As visitas seguintes usam o cache |
