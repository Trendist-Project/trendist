-- 카드 등급을 점수 기준에서 별(성) 개수 기준으로 바꿨다(노멀 1성~, 레어 3성~, 에픽 5성~ … 2성씩, 4.42). 점수 기준 설정은 쓰지 않는다.
delete from settings where name = 'keyword_grade_base';
