package com.trendist.player.memory;

import com.trendist.common.lock.MemoryLocks;
import org.springframework.stereotype.Component;

/** 플레이어별 메모리 잠금(PlayerRepository.findByIdForUpdate가 쓴다). 잠금 순서: 플레이어 → 키워드 */
@Component
public class PlayerLocks extends MemoryLocks {}
