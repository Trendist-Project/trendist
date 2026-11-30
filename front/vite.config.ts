import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// 로컬 개발: 브라우저는 이 개발 서버(http://localhost:8080) 하나로 접속하고,
// /api, /ws, /share/(공유 카드), /{kr|global}/keywords/(키워드 페이지)는 백엔드(8081)로 넘긴다. 운영에서는 Nginx가 같은 일을 한다(7절).
const BACKEND = 'localhost:8081';

/** 개발 서버: /guide/<카테고리>/<글>/ 같은 경로도 가이드 페이지로 보낸다(없으면 vite가 게임 index.html로 되돌린다). 운영은 빌드가 만든 폴더별 index.html을 웹 서버가 연다 */
const guideRoutes: Plugin = {
  name: 'guide-routes',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const r = req as { url?: string };
      const [path, query = ''] = (r.url ?? '').split('?');
      if (path.startsWith('/guide/') && !/\.[a-z0-9]+$/i.test(path)) r.url = '/guide/index.html' + (query ? `?${query}` : '');
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), guideRoutes],
  // 게임(index.html)·관리자 페이지(admin/index.html, 13절)·가이드 페이지(guide/index.html, 4.17)를 따로 만든다. 주소는 /admin/, /guide/ (웹 서버가 폴더의 index.html을 연다)
  build: {
    rollupOptions: {
      input: { main: 'index.html', admin: 'admin/index.html', guide: 'guide/index.html' },
    },
  },
  server: {
    port: 8080,
    strictPort: true,
    proxy: {
      '/api': `http://${BACKEND}`,
      '/ws': { target: `ws://${BACKEND}`, ws: true },
      // 자랑하기 카드 공유 페이지·이미지(4.24). 프론트 파일(/src/ShareCardView.tsx 등)과 겹치지 않게 /share/로 시작하는 것만
      '^/share/': `http://${BACKEND}`,
      // 공개 키워드 페이지(/kr/keywords/…, /global/keywords/…)와 키워드 사이트맵(4.28)
      '^/(kr|global)/keywords/': `http://${BACKEND}`,
      '^/sitemap\\.xml$': `http://${BACKEND}`,
    },
  },
});
