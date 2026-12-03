# Estudo de caso — Plataforma de Gestão de Estudos

## Resumo

**Projeto:** Estudos — Plataforma de Gestão de Estudos  
**Tipo:** Aplicação web responsiva e instalável (PWA)  
**Problema:** A preparação para concursos envolve informações espalhadas: editais, matérias, tópicos, sessões, revisões, calendário e erros. Organizar tudo manualmente cria atrito e aumenta o risco de perder o acompanhamento.  
**Solução:** Uma aplicação que centraliza a rotina de estudos e automatiza parte do trabalho de organização, mantendo o usuário no controle das decisões.

## 1. O problema

A preparação para concursos públicos exige acompanhar diferentes dimensões ao mesmo tempo:

- quais concursos e cargos estão no planejamento;
- quais disciplinas e tópicos fazem parte de cada edital;
- o que foi estudado e por quanto tempo;
- quais revisões estão pendentes;
- quais questões foram erradas e precisam ser retomadas;
- como distribuir o tempo disponível.

O cadastro manual de conteúdos programáticos extensos também é demorado. Por isso, a importação de editais foi tratada como um fluxo central do produto.

## 2. Objetivos do produto

1. Centralizar planejamento, execução e acompanhamento dos estudos.
2. Reduzir trabalho manual na organização dos editais.
3. Permitir correção humana antes de salvar conteúdo extraído automaticamente.
4. Manter histórico e revisões ligados às sessões de estudo.
5. Oferecer uma interface clara em desktop e dispositivos móveis.
6. Preservar os dados de cada usuário de forma independente.

## 3. Solução construída

### Organização e acompanhamento

A aplicação reúne painel, calendário, visão anual, rotina, matérias, assuntos, sessões de estudo, revisões, caderno de erros e cartões para Anki. O histórico pode ser filtrado e editado; uma exclusão recente de sessão pode ser desfeita enquanto a página permanece aberta.

### Importação assistida de editais

O fluxo de importação foi construído em etapas:

1. O usuário informa um link público para o edital.
2. A aplicação tenta obter o PDF e extrair seu texto com PDF.js.
3. O sistema procura informações como nome do concurso, cargo, banca e conteúdo programático.
4. O conteúdo passa por limpeza de ruídos comuns, como URLs, referências de rodapé e sequências longas que não pertencem ao programa.
5. O usuário revisa os dados extraídos antes de salvar o edital.
6. A aplicação sugere disciplinas e assuntos para cadastro, permitindo editar, selecionar ou descartar cada sugestão.

A extração e a divisão dos tópicos são heurísticas. O fluxo foi desenhado para não tratar a sugestão automática como verdade definitiva: a revisão humana faz parte da experiência.

### Revisão espaçada

Ao registrar uma sessão, a aplicação agenda revisões D+1, D+7 e D+30. A conclusão de uma revisão não apaga nem substitui o estudo original.

### Dados e acesso

O frontend utiliza uma API implementada em Cloudflare Workers. Os dados são persistidos no Cloudflare D1 e associados ao usuário autenticado. Cloudflare Access é usado para restringir o acesso à aplicação.

## 4. Arquitetura e tecnologias

- **Frontend:** HTML, CSS e JavaScript.
- **PDF:** PDF.js para leitura de texto em documentos PDF.
- **Backend:** Cloudflare Workers.
- **Banco de dados:** Cloudflare D1.
- **Entrega de arquivos:** Cloudflare Workers Assets.
- **Autenticação:** Cloudflare Access.
- **Experiência instalável/offline:** Service Worker e Web App Manifest.
- **Desenvolvimento e deploy:** Node.js e Wrangler.

### Fluxo simplificado

```mermaid
flowchart TD
    A[Usuário] --> B[Cloudflare Access]
    B --> C[Frontend PWA]
    C --> D[API Cloudflare Worker]
    D --> E[Cloudflare D1]
    C --> F[PDF.js]
    F --> G[Extração e limpeza do texto]
    G --> H[Revisão humana]
    H --> C
```

## 5. Decisões de produto e engenharia

- **Automação com confirmação:** a extração sugere informações, mas o usuário revisa antes de salvar.
- **Tolerância a formatos diferentes:** editais variam muito; a lógica de extração usa padrões e heurísticas, sem presumir que todos os documentos seguem o mesmo modelo.
- **Separação entre conteúdo e ruído:** URLs e resíduos de rodapé são removidos para reduzir contaminação dos assuntos.
- **Comparação transparente:** o comparador informa que trabalha com correspondência textual literal, em vez de prometer entendimento semântico.
- **Histórico preservado:** operações de edição e exclusão foram pensadas para reduzir perda acidental de registros.
- **Acesso restrito:** a aplicação não foi configurada como uma demonstração pública irrestrita.

## 6. Desafios enfrentados

- PDFs de diferentes fontes e estruturas apresentam texto extraído de maneiras distintas.
- Visualizadores de PDF podem usar uma URL intermediária em vez de apontar diretamente para o arquivo.
- Rodapés, URLs e códigos de sistemas de distribuição podem aparecer misturados ao texto do edital.
- O conteúdo programático pode vir em blocos longos, exigindo heurísticas para reconhecer disciplinas e separar assuntos.
- Atualizações de uma aplicação PWA precisam considerar cache e atualização do Service Worker.
- A persistência e a autenticação precisam funcionar em conjunto sem misturar dados de usuários.

## 7. Limitações atuais

- Não há OCR para PDFs compostos somente por imagens.
- A extração de cargo, banca, disciplina e tópicos pode falhar em documentos atípicos.
- A divisão de tópicos usa regras textuais; não equivale a uma classificação semântica.
- A comparação entre editais é literal e pode não detectar equivalências conceituais.
- O acesso à demonstração exige autorização do proprietário.

## 8. Como validar a aplicação

Uma demonstração guiada pode mostrar:

1. painel e indicadores;
2. criação de matéria e assunto;
3. registro de uma sessão e geração de revisões;
4. importação de um edital PDF;
5. revisão das informações extraídas;
6. sugestões de matérias e tópicos;
7. histórico, caderno de erros e exportação para Anki.

Use dados fictícios na gravação e não mostre e-mails, dados pessoais, tokens, configurações privadas ou conteúdo de estudo particular.

## 9. Minha participação

Projeto pessoal conduzido desde a identificação do problema e definição dos requisitos até a validação funcional e evolução do produto. A implementação técnica contou com apoio de ferramentas de IA; as decisões de escopo, prioridades, avaliação dos resultados, testes práticos e direcionamento das melhorias foram conduzidos no projeto.

## 10. Próximas evoluções possíveis

- testes automatizados para os fluxos de importação e sincronização;
- OCR opcional para documentos digitalizados;
- parser mais robusto para separar disciplinas e tópicos;
- comparação semântica de conteúdos programáticos;
- ambiente de demonstração com dados fictícios e acesso público controlado;
- documentação de API e diagrama de dados mais detalhado.