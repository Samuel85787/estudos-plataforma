# Estudos — Plataforma de Gestão de Estudos

Aplicação web responsiva e instalável (PWA) criada para organizar a preparação para concursos públicos. O projeto reúne planejamento, registro de sessões, revisões, acompanhamento de matérias e importação assistida de editais.

> **Demonstração:** https://estudos.samuelanjos857.workers.dev  
> A demonstração está protegida por autenticação e pode exigir autorização do proprietário. Não contém uma conta pública de demonstração.

## Visão geral

A plataforma nasceu de uma necessidade prática: reunir em um único lugar o planejamento, o histórico de estudos, as revisões e o conteúdo programático dos concursos. O foco do projeto é transformar tarefas repetitivas — como cadastrar disciplinas e organizar tópicos de editais — em fluxos mais rápidos, revisáveis e consistentes.

## Funcionalidades

- **Painel de acompanhamento:** horas registradas, atividade recente, matérias e revisões pendentes.
- **Planejamento:** calendário, visão anual, rotina semanal, meta diária flexível e cronômetro de foco.
- **Sessões de estudo:** registro de duração, matéria, assunto e desempenho em questões; histórico com filtros, edição e possibilidade de desfazer exclusões recentes.
- **Revisão espaçada:** criação de revisões D+1, D+7 e D+30 a partir das sessões registradas.
- **Matérias e assuntos:** cadastro e acompanhamento de status, com possibilidade de voltar um assunto para “Não estudado”.
- **Importação de editais:** leitura de PDFs por link, extração de metadados e conteúdo programático, revisão manual dos campos e sugestões de matérias/assuntos.
- **Tratamento de conteúdo:** limpeza de URLs e ruídos comuns de rodapé, identificação de títulos de disciplinas e separação heurística de tópicos.
- **Comparação de editais:** comparação literal de linhas/tópicos, com normalização de acentos, caixa e marcadores. Não é uma análise semântica.
- **Caderno de erros e Anki:** registro de erros e exportação de cartões em CSV.
- **Backup:** exportação e restauração de dados em JSON.
- **PWA:** interface instalável e suporte offline após o carregamento inicial, com atualização de arquivos em segundo plano.

## Tecnologias

| Camada | Tecnologia | Uso no projeto |
|---|---|---|
| Interface | HTML, CSS e JavaScript | Aplicação responsiva e interações |
| Processamento de PDF | PDF.js | Extração de texto de documentos PDF no navegador |
| Backend | Cloudflare Workers | Rotas de API, validação e lógica de servidor |
| Persistência | Cloudflare D1 | Armazenamento dos dados por usuário |
| Arquivos estáticos | Cloudflare Workers Assets | Entrega da interface e dos arquivos do PWA |
| Autenticação | Cloudflare Access | Restrição de acesso à aplicação |
| PWA | Service Worker e Web App Manifest | Cache, instalação e experiência offline |
| Ferramentas | Node.js e Wrangler | Desenvolvimento e publicação |

## Arquitetura resumida

1. O navegador carrega a interface estática e registra o Service Worker.
2. O usuário acessa a aplicação após passar pela camada de autenticação.
3. O frontend utiliza a API do Worker para sincronizar os dados.
4. O Worker identifica o usuário autenticado e armazena o conjunto de dados correspondente no D1.
5. Na importação de PDFs, o backend obtém o arquivo e o navegador utiliza PDF.js para extrair o texto. A aplicação então apresenta os campos para revisão antes de salvar.
6. A sugestão de matérias e tópicos é uma etapa revisável: o usuário pode editar, selecionar ou descartar sugestões.

## Executar localmente

Pré-requisitos: Node.js LTS e npm.

```bash
npm install
npx wrangler dev
```

A configuração local do Cloudflare deve ser preparada a partir de `wrangler.example.jsonc`. Configure um banco D1 de desenvolvimento e os parâmetros da autenticação no ambiente local antes de testar as rotas protegidas. Não compartilhe arquivos de configuração, credenciais, backups ou dados de usuários.

Para publicar em uma conta Cloudflare autorizada:

```bash
npx wrangler deploy
```

A publicação exige que o projeto esteja configurado com os recursos Cloudflare correspondentes e que o usuário esteja autenticado no Wrangler.

## Limitações conhecidas

- PDFs digitalizados como imagem podem não conter texto selecionável; OCR não está implementado.
- A extração automática é heurística e varia conforme a estrutura de cada edital. Os campos e as sugestões devem ser revisados antes de salvar.
- A separação de tópicos depende da formatação do documento; não há garantia de interpretação semântica perfeita.
- A comparação de editais é literal após normalização textual; tópicos equivalentes escritos de formas diferentes podem não ser reconhecidos.
- A demonstração online é protegida por autenticação. Não há credenciais públicas de teste.

## Segurança e privacidade

- Não inclua dados reais de estudo, e-mails de usuários, backups ou identificadores de infraestrutura em capturas de tela e repositórios públicos.
- O arquivo `wrangler.jsonc` contém parâmetros específicos do ambiente e deve permanecer fora do controle de versão público.
- Use `wrangler.example.jsonc` como referência, preenchendo os valores no seu próprio ambiente.
- Nunca publique tokens, chaves, códigos de acesso ou dados pessoais.

## Documentação do projeto

- [Estudo de caso](docs/CASE_STUDY.md)
- [Roteiro de demonstração em vídeo](docs/DEMO_SCRIPT.md)
- [Textos para currículo e LinkedIn](docs/CV_LINKEDIN.md)
- [Página de apresentação do portfólio](docs/portfolio/index.html)

## Sobre o desenvolvimento

Projeto pessoal concebido a partir de uma necessidade real, com definição de requisitos, priorização de funcionalidades, validação prática, iteração de interface e implementação técnica com apoio de ferramentas de IA. O desenvolvimento incluiu investigação de falhas, correção de fluxos e publicação de versões funcionais.

---