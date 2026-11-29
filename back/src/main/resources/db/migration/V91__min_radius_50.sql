-- 최소 반지름(min_radius) 기본값 30 → 50px. 코드 기본값만 바꾸면 이미 저장된 행에는 반영되지 않는다. 이전 기본값(30) 그대로인 행만 바꾸고, 관리자가 직접 바꾼 값은 그대로 둔다.
update settings set value = '50' where name = 'min_radius' and value = '30';
