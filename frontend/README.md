# Front-end Mapa da Cultura — React (Vite) + HTML5 + CSS3

Este diretório contém a aplicação front-end em **React 18 + Vite + HTML5 + CSS3**, que substitui os templates PHP de visualização (`layouts` e `views`), mantendo o **back-end PHP do Mapas Culturais como API REST**.

## Como executar em modo de desenvolvimento (Vite)

```bash
cd frontend
npm install
npm run dev
```

Acesse `http://localhost:5173`.
- Se o back-end PHP estiver rodando (por padrão em `http://localhost:8080` ou configurado via `VITE_PHP_BACKEND_URL`), o Vite faz o proxy automático das chamadas `/api/*` para o PHP.
- Caso você esteja rodando apenas o front-end isoladamente sem o Docker do PHP ligado, o serviço `src/services/api.js` possui fallback automático com dados iniciais das entidades (Oportunidades, Agentes, Eventos, Espaços e Projetos) e persistência em `localStorage`.

## Como gerar o build para o servidor PHP

```bash
cd frontend
npm run build
```

Os arquivos compilados são gerados automaticamente em `src/themes/BaseV2/assets/react-dist/` (`js/mapas-react.js` e `css/mapas-react.css`), que são carregados pelo container SPA em `src/themes/BaseV2/layouts/parts/react-spa.php`.

