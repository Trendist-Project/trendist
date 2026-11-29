-- 쇠창살 뻗는 시간 기본값 0.15 → 0.2초, 투사체 속도 배수 기본값 2 → 4배(코드 기본값만 바꾸면 이미 저장된 행에는 반영되지 않는다). 이전 기본값 그대로인 행만 바꾸고, 관리자가 직접 바꾼 값은 그대로 둔다.
update settings set value = '0.2' where name = 'hook_seconds' and value = '0.15';
update settings set value = '4' where name = 'bolt_speed_multiplier' and value = '2';
