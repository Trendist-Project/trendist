-- 키워드 점수식에서 활동 인원을 뺐다(4.8 개정): 점수 = 소스 가중치 × 가진 사람 수 × 보유자당 점수 + 글자 수 가점.
-- 옛 식의 설정(최고점 비율·최소 인원·로그 완만도·기본 비율·최대 기준값)을 지운다. 새 설정(keyword_points_per_holder, keyword_grade_base)은 시더가 넣는다.
delete from settings where name in ('trend_full_share', 'trend_min_population', 'trend_log_softness', 'trend_base_ratio', 'trend_max_base');
