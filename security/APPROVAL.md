# Aprovação de acesso zFORENSE — homologação
Substitui o OTP por solicitação e aprovação/reprovação no chat privado do Zentra Manager. O navegador mantém uma capacidade aleatória em cookie HttpOnly, a decisão é assinada pelo Manager e o banco consome a autorização uma única vez. O cookie de sessão anterior não é aceito. O pedido é automaticamente recusado após 30 segundos sem decisão, contados da entrega; o próximo polling ou callback consolida a recusa no banco. Tanto recusa explícita quanto automática redirecionam para o vídeo definido; falhas de entrega não redirecionam. a sessão dura oito horas. A limpeza tenta apagar a mensagem após 30 segundos, sujeita ao tempo de execução da função e à disponibilidade do Telegram.
Pré-requisitos antes de ativar: aplicar security/approval-migration.sql ao banco Z_GATE existente (não a outro projeto); configurar Z_APPROVAL_ENABLED=true no ambiente de teste, manter Z_GATE_* e Z_OTP_BOT_TOKEN/Z_OTP_CHAT_ID do mesmo bot privado; publicar a integração de callback do Zentra Manager para o ambiente correto. O callback deve ser POST /__zapproval/review com assinatura HMAC, usando o token do mesmo bot apenas como chave de assinatura interna. Não expor o token.
Validação: node --test tests/approval.test.mjs; testar solicitação, aprovação, reprovação, expiração, uso único, cookie de outro navegador, bloqueios, API sem sessão, exclusão manual e automática. Não promover até a homologação completa. A migração é aditiva; o banco e a produção OTP não são alterados por esta branch.

Após a migração inicial, aplique também `security/approval-timeout-30s.sql`.

## Revisão de estabilidade
- Polling de 650 ms, sem chamadas sobrepostas, reconexão com backoff e retomada ao voltar à aba. POST de solicitação redireciona para GET, evitando reenvio ao atualizar.
- Erros de transporte não equivalem a recusa nem liberam sessão. Formulário permite nova tentativa; limites permanecem no servidor.
- Preflight confirma RPC, identidade e webhook ativo, com retentativas somente para verificações de leitura.
- APIs foram convertidas para ESM conforme package.json, com testes de importação; respostas JSON privadas não ficam em cache compartilhado. Timeout de fetch também se aplica à leitura do corpo.
- Pendências: clique real no Telegram, verificação de exclusão após 30 s sob carga, medição de latência em produção, auditoria separada de SSRF/DNS rebinding e fornecedores externos.

## Contagem sonora
O clique em solicitar acesso habilita Web Audio; após entrega, bipes aceleram e sobem de frequência com ganho limitado, até 30 segundos. O resultado continua determinado pelo banco. Recusa confirmada toca um alerta alternado de frequência durante cinco segundos, com ganho digital limitado, e então redireciona mesmo sem áudio disponível. Aprovação encerra a contagem imediatamente. Não há botão de silenciamento no formulário; o volume do dispositivo continua sob controle do usuário. Após recarregar, o áudio exige interação e a contagem é recuperada quando possível. Navegadores podem impedir reprodução automática. O fluxo sem JavaScript permanece funcional.

## Interface Crimson Frost
Marca Lúmen original incorporada como SVG, cartão Liquid Glass, ilha de estado, progresso contínuo no perímetro do cartão, sem contador numérico e estados visuais de envio, espera, recusa e autorização. CSS responsivo, sem fontes externas ou novas dependências, com suporte a redução de movimento e transparência. O protocolo e o alarme permanecem inalterados.

## Progresso no perímetro
SVG de contorno arredondado com geometria ajustada ao cartão por ResizeObserver; preenchimento contínuo até o prazo da aprovação. Contorno vermelho completo durante o alarme de recusa; sem cronômetro numérico, barra interna ou segundos visíveis. A decisão permanece no servidor e o alarme final de cinco segundos continua inalterado.
