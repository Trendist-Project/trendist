package com.trendist.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;

/**
 * 주기 작업(@Scheduled) 스레드. 가상 스레드를 켜면 기본 스케줄러는 고정 간격(fixedDelay) 작업을 스레드 하나에서 차례로 돌려,
 * 외부 API를 기다리는 작업(제미나이 AI 설명, 구글 트렌드 수집)이 몬스터 감독(1초)·메모리 수치 1분 저장·매분 키워드 작업을 함께 늦췄다.
 * 스레드 여러 개에 나눠 한 작업이 느려도 다른 작업은 제때 돈다(같은 작업끼리는 여전히 겹치지 않는다).
 */
@Configuration
public class SchedulingConfig {
    @Bean
    public ThreadPoolTaskScheduler taskScheduler() {
        ThreadPoolTaskScheduler s = new ThreadPoolTaskScheduler();
        s.setPoolSize(8);
        s.setThreadNamePrefix("scheduling-");
        s.setWaitForTasksToCompleteOnShutdown(true); // 종료할 때 돌던 저장 작업을 끝까지 하게 한다
        s.setAwaitTerminationSeconds(15);
        return s;
    }
}
