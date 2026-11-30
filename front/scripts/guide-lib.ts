// 빌드 스크립트(prerender-guide.mjs)가 esbuild로 묶어 쓰는 입구: 브라우저와 같은 순수 함수를 그대로 가져온다
export { bodyToHtml, HOME_META, pageMeta, plainText, SITE } from '../src/guide/seo';
export { DEFAULT_VALUES, renderBody } from '../src/guide/values';
export { guidePath } from '../src/guide/paths';
