-- 최대 속도(max_speed) 허용 범위 상한을 1000 → 10000으로 넓혔다. 설정 범위는 settings 행에 저장돼 있어 코드(SettingKeys)만 바꾸면 기존 행에는 반영되지 않는다. 이전 상한(1000) 그대로인 행만 바꾼다.
update settings set max_value = 10000 where name = 'max_speed' and max_value = 1000;
