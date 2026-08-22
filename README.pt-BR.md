# Estacionamento / React

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Grátis](https://img.shields.io/badge/pre%C3%A7o-gr%C3%A1tis-brightgreen)

Um estacionamento com os dois lados, feito em React 19, TypeScript, Vite 6 e Tailwind CSS v4: o site que vende mensalidade e o balcão que toca o pátio. O motorista vê cada unidade com as vagas livres agora, a tabela de tarifas e os planos. O operador dá entrada num veículo — com a vaga compatível mais próxima sugerida — e dá saída com o valor calculado pela tarifa: primeira faixa, faixas adicionais, tolerância que sai de graça, teto da diária e adicional noturno, mostrados linha a linha em vez de um total seco. Tem mapa de vagas por setor e andar, mensalistas com vencimento e caixa que fecha por forma de pagamento. A ocupação é derivada das próprias vagas, então mapa e painel nunca divergem. Três unidades, cento e vinte vagas e um mês de tickets vêm como dados de exemplo, persistidos em `localStorage`, sem backend nenhum.

Prévia ao vivo: https://template.dev.br/preview/parking-react/

## Telas incluídas

14 telas, cobrindo o site público e a área autenticada:

- Início: busca por unidade, cartões com as vagas livres agora, planos mensais, como funciona e depoimentos
- Unidades: endereço, horário, vagas por tipo e ocupação atual
- Unidade: fotos, tabela de tarifas por período, mapa de vagas simplificado e formulário de reserva
- Planos: mensalista de carro, moto ou vaga fixa, com comparativo e contratação
- Contato: formulário de contato validado
- Login e Registro: telas de autenticação em layout próprio
- Visão geral: ocupação agora, entradas hoje, receita do dia, tempo médio de permanência, gráfico de ocupação por hora, veículos no pátio e saídas recentes
- Pátio: entrada com placa, tipo e vaga sugerida, e saída com o valor calculado; a lista do que está dentro, com busca por placa
- Mapa de vagas: grade por setor e andar, cada vaga com livre, ocupada, reservada, mensalista ou bloqueada; clicar abre detalhe e ações
- Mensalistas: CRUD com veículo, plano, vencimento e situação, mais a cobrança do mês
- Tarifas: tabela por tipo de veículo e faixa de tempo, com tolerância, diária, valor máximo e adicional noturno, e um simulador de saída
- Caixa: o dia por forma de pagamento, sangria, fechamento e histórico
- Configurações: perfil, unidade, setores e vagas, tema e idioma
- Não encontrado: página 404

## Stack

- React 19 com react-dom 19 e TypeScript 5.7 (strict)
- Tailwind CSS v4 configurado em CSS (`@tailwindcss/vite`)
- Vite 6 com `vite-plugin-pwa` (PWA instalável, cache offline)
- React Router 7 com um `RequireAuth` nas rotas da área logada
- Zustand 5 com o middleware `persist`
- i18next + react-i18next + detector de idioma do navegador (en, es, pt-BR)
- ApexCharts 5 via react-apexcharts
- Validação de formulário com Formik + Yup

## Requisitos

- Node.js 18 ou mais novo
- npm

## Como rodar

```bash
npm install
npm run dev
```

O Vite sobe um servidor de desenvolvimento com hot reload. A autenticação é simulada no store de auth (Zustand), então não há backend. Credenciais de demonstração:

- `operador@vagalivre.com` / `demo123`

Qualquer e-mail e senha não vazios entram; o par acima é a conta sugerida na tela de login e a dona dos dados de exemplo.

## Build de produção

```bash
npm run build
```

Roda a checagem de tipos e escreve o bundle de produção em `dist/`. Para ver localmente: `npm run preview`.

## Estrutura do projeto

```
src/
├── components/{app,layout,pk,ui}/
├── data/              types.ts, mock.ts, query.ts
├── i18n/locales/      en.json, es.json, pt-BR.json
├── pages/{public,app}/
└── stores/            auth.ts, ui.ts, parking.ts, desk.ts (Zustand + persist)
```

## Tema e customização

O Tailwind CSS v4 é configurado em CSS, não em arquivo de configuração JavaScript. A folha de estilo importa o Tailwind, declara a variante dark e define os tokens dentro de `@theme`: a fonte Outfit, breakpoints extras e a rampa de cor da marca (`--color-brand-25` até `--color-brand-950`). Os tokens semânticos de superfície usam o prefixo `--tx-`. O dark mode é uma classe no elemento raiz, alternada em runtime e persistida. Tarifas, setores e vagas são dados, então abrir outra unidade é mudança de dado, não de template.

## Internacionalização

O template vem com três idiomas: inglês, espanhol e português do Brasil. O idioma do navegador é detectado no primeiro acesso e o seletor do cabeçalho guarda a escolha. Os plurais seguem as regras CLDR do idioma ativo, então as contagens saem certas nos três. Datas, moeda e durações são formatadas por idioma.

## O mesmo sistema em outras tecnologias

O mesmo sistema existe em cinco tecnologias, com as mesmas telas e a mesma identidade visual, e todas são gratuitas:

- Vue 3.5: https://github.com/danilo62x/parking-vue3
- Angular 19: https://github.com/danilo62x/parking-angular
- Laravel 11 + Blade: https://github.com/danilo62x/parking-laravel
- HTML estático: https://github.com/danilo62x/parking-html

O catálogo completo, de templates grátis e pagos, está em https://template.dev.br

## Apoie este projeto

Este template é gratuito e licenciado sob MIT. Se ele te poupou tempo, você pode apoiar o trabalho com uma doação em https://template.dev.br/doar?template=parking-react

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.
