# Dauntless Launcher Ultimate

Projeto comunitário para jogar **Dauntless 1.4.4** em servidores compatíveis com Dauntless Revived. Este repositório reúne nosso launcher, **uma cópia completa e fixada da base do servidor**, nossas integrações e o backend de personagens na nuvem.

**Comece pelo [tutorial de instalação](docs/INSTALACAO.md).** Para entender as peças antes de instalar, leia a [arquitetura e os fluxos](docs/ARQUITETURA.md).

> **Repositório público:** arquivos `senha/`, `*.key`, `client_secret*.json`, `.env` e autorizações do Google/Supabase devem ficar exclusivamente no PC, fora do Git. Consulte o [guia de proteção de credenciais](docs/SEGURANCA-CREDENCIAIS.md). O CI verifica nomes de arquivos sensíveis rastreados.

## Onde está cada coisa

| Local | Conteúdo |
|---|---|
| [`src/`](src/) | Nosso launcher Electron e os módulos de integração aplicados ao servidor |
| [`server/upstream/`](server/upstream/) | Base Dauntless Revived completa, preservada na revisão usada pelo projeto |
| [`server/upstream.lock.json`](server/upstream.lock.json) | Repositório de origem, commit, árvore Git e licença da base |
| [`supabase/`](supabase/) | SQL, API de personagens e API de backups |
| [`scripts/`](scripts/) | Preparação do servidor, testes integrados e autorização inicial da nuvem |
| [`test/`](test/) | Testes unitários, contratos e testes com Metagame real |
| [`docs/`](docs/README.md) | Instalação, funcionamento, nuvem, desenvolvimento e diagnóstico |
| [`.github/workflows/`](.github/workflows/) | Validação, instaladores, importação da base e releases |
| `runtime/` | Pasta local gerada; configurações e dados privados, fora do Git |

O código fonte do Metagame está em [`server/upstream/UndauntedMetagame`](server/upstream/UndauntedMetagame/); o gerenciador de processos em [`UndauntedDeployServer`](server/upstream/UndauntedDeployServer/); a DLL em [`UndauntedInternalServer`](server/upstream/UndauntedInternalServer/). O launcher em `server/upstream/UndauntedLauncher` é o **launcher da base**, não o nosso produto.

## Início para desenvolvimento

Instale Git e Node.js 24 com npm. Em uma máquina com acesso ao repositório:

```bash
git clone https://github.com/Fenysx/Dauntless-Fenys.git
cd Dauntless-Fenys
npm ci
npm test
npm start
```

Preparar uma instalação separada do servidor:

```bash
npm run server:prepare
```

Isso copia a base para `runtime/server`, instala as dependências travadas e compila Metagame e DeployServer. **Ainda é necessário configurar o servidor e fornecer o cliente 1.4.4**, conforme o tutorial. O comando recusa um destino existente para preservar configurações e saves.

## O que é replicável

O código do launcher, serviços, integração e banco está versionado. Os arquivos `package-lock.json` e a revisão da base fixam as dependências do projeto. A base fica dentro deste repositório: não exige submódulo nem buscar a versão mais recente de outro projeto para começar.

O cliente proprietário original, mapas e arquivos `.pak` **não são distribuídos**. É necessário possuir uma instalação compatível. A base contém binários de integração de terceiros; o código fonte do proxy `dxgi.dll` não é fornecido pelo upstream. Portanto, não prometemos reconstrução de todos os binários exclusivamente a partir do código deste repositório.

## Escolher servidor e comunidade

A interface apresenta **Servidor local**, **Servidores da comunidade** e a opção de entrar usando convite de jogador **DLU3**. O painel **Hospedar servidor** oferece três modos: LAN, **Tailscale privado** e HTTPS público. O Tailscale é opcional, útil para jogar com amigos em outras casas sem abrir portas no roteador; neste modo, os dois PCs precisam ter Tailscale e o amigo precisa aceitar o compartilhamento do computador anfitrião. Google/Supabase cuidam do personagem, enquanto o Tailscale fornece a rede. Os controles antigos de cadastro/rede global não foram restaurados. [Configuração de rede](docs/REDES.md) · [Hospedar com Tailscale](docs/TAILSCALE-HOST-PRIVADO.md) · [Limpeza e motivos](docs/LIMPEZA-2026-10-14.md).

## Situação atual

- Launcher para Windows; pacotes Linux com execução experimental do cliente via Wine.
- Metagame e DeployServer compiláveis; partidas nativas dependem do cliente Windows 1.4.4.
- Servidor local e servidores da comunidade, com catálogo, convites Google por e-mail/nome de usuário e sino de notificações; permissões de entrada livre ou por convite Google. O progresso continua vinculado ao Supabase. Hospedagem externa exige HTTPS público e portas UDP alcançáveis. Veja [guia da comunidade](docs/COMUNIDADE.md).
- O login Google real foi confirmado no launcher; o vínculo do personagem antigo e as partidas em VPS ainda precisam ser testados antes de considerar a migração finalizada.
- Beta.15: corrigidas as falhas dos testes da main e o painel local quando a consulta Tailscale falha. Testes de API e progresso entre Metagames usam identidades isoladas; vínculo/recuperação do personagem real, partida em dois PCs e partida via Wine continuam pendentes.
- O instalador do launcher não embute toda a base nem instala automaticamente o jogo.

[Releases](https://github.com/Fenysx/Dauntless-Fenys/releases) · [Guia do launcher](docs/GUIA-LAUNCHER.md) · [Limitações e testes](docs/DESENVOLVIMENTO.md)

## Créditos e licença

Projeto independente, sem vínculo com Phoenix Labs ou Epic Games. Base: [Dauntless Revived](https://github.com/mixutin/dauntless-revived), derivada de Undaunted. Código sob **AGPL-3.0-only**, com licenças específicas dos componentes de terceiros. Preserve [LICENSE](LICENSE), [NOTICE.md](NOTICE.md) e os avisos da base ao redistribuir.

## Diagnosticar o host antes de iniciar

Após configurar os serviços em `runtime/server`, execute `npm run doctor`. O verificador examina Node.js, builds, `.env`, portas esperadas, chaves RSA, caminho do banco, chave de game server e executável, **sem iniciar processos, alterar saves ou imprimir segredos**. Use `npm run doctor -- --server C:/MinhaInstalacao` para uma pasta personalizada, ou `npm run doctor -- --json` para integrar com scripts. [Detalhes e soluções](docs/OPERACAO.md#diagnostico-automatico-do-host).
