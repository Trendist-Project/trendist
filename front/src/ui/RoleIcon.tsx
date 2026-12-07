/**
 * 트렌드 시티 직업 아이콘(경찰·범죄자·시민). 이모지는 기기마다 그림이 달라(윈도·삼성·아이폰) 세 직업이 한 벌로 보이지 않아서,
 * 같은 굵기의 선 그림으로 그린다. 색은 글자색(currentColor)을 따른다: 칩에서는 직업 색, 추첨 연출에서는 흰색.
 */
export type RoleIconKind = 'police' | 'criminal' | 'citizen';

export function RoleIcon({ role, size = '1.15em' }: { role: RoleIconKind; size?: number | string }) {
  return (
    <svg className={`role-icon role-icon-${role}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {role === 'police' && (<>
        {/* 방패 배지와 별 */}
        <path d="M12 2.8 4.8 5.6v5.6c0 4.5 3 8.4 7.2 9.8 4.2-1.4 7.2-5.3 7.2-9.8V5.6z" />
        <path d="m12 8.2 1.15 2.35 2.6.38-1.88 1.83.44 2.58L12 14.1l-2.31 1.24.44-2.58-1.88-1.83 2.6-.38z" fill="currentColor" strokeWidth={1.2} />
      </>)}
      {role === 'criminal' && (<>
        {/* 도둑 눈가리개 마스크(작게 그려도 수갑보다 또렷하다): 마스크 윤곽, 뚫린 두 눈, 뒤로 묶은 끈 */}
        <path d="M3.2 10.4c0-2.2 2-3.4 4.6-3.4 1.9 0 2.9.9 4.2.9s2.3-.9 4.2-.9c2.6 0 4.6 1.2 4.6 3.4 0 2.8-2 5-4.5 5-1.8 0-2.7-1.3-4.3-1.3s-2.5 1.3-4.3 1.3c-2.5 0-4.5-2.2-4.5-5z" />
        <ellipse cx="8.2" cy="10.8" rx="1.7" ry="1.15" fill="currentColor" stroke="none" />
        <ellipse cx="15.8" cy="10.8" rx="1.7" ry="1.15" fill="currentColor" stroke="none" />
        <path d="M3.2 10.4 1.6 12.6M20.8 10.4l1.6 2.2" />
      </>)}
      {role === 'citizen' && (<>
        {/* 사람: 머리와 어깨 */}
        <circle cx="12" cy="7.8" r="3.8" />
        <path d="M4.8 20.6c.6-3.9 3.6-6.4 7.2-6.4s6.6 2.5 7.2 6.4" />
      </>)}
    </svg>
  );
}
// 배포 다시 실행용 주석
