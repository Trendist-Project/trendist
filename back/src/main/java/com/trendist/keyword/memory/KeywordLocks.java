package com.trendist.keyword.memory;

import com.trendist.common.lock.MemoryLocks;
import org.springframework.stereotype.Component;

/** 키워드별 메모리 잠금(KeywordRepository.findByIdForUpdate·findAllByIdForUpdate가 쓴다). 잠금 순서: 플레이어 → 키워드(번호 순) */
@Component
public class KeywordLocks extends MemoryLocks {}
