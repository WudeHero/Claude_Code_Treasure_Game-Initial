import { getLeaderboard } from '../lib/userStore';

interface LeaderboardProps {
  currentUser: string; // 目前登入者，用來高亮自己那一列
  refreshKey?: number; // 變動時觸發重新讀取（例如遊戲結束後）
}

// 排行榜：依最高分列出本機所有帳號。
// Input: currentUser（目前使用者）、refreshKey（重讀觸發鍵）。Output: 排行榜 JSX。
export function Leaderboard({ currentUser, refreshKey }: LeaderboardProps) {
  // 讀取當下排行榜（refreshKey 改變時 React 會重新呼叫本元件）。
  void refreshKey;
  const users = getLeaderboard();

  // 依名次給出獎牌圖示。Input: index（0 起算名次）。Output: 圖示字串。
  const medal = (index: number) => ['🥇', '🥈', '🥉'][index] ?? `#${index + 1}`;

  return (
    <div
      className="p-4 bg-amber-200/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-amber-400"
      style={{ width: '100%', maxWidth: '28rem' }}
    >
      <h2 className="text-2xl text-amber-900 text-center" style={{ marginBottom: '0.75rem' }}>
        🏆 排行榜
      </h2>

      <div className="flex flex-col gap-2">
        {users.map((u, i) => {
          const isMe = u.username === currentUser;
          return (
            <div
              key={u.username}
              className="flex items-center justify-between px-3 py-2 rounded-md"
              style={{
                backgroundColor: isMe ? 'rgba(217,119,6,0.25)' : 'rgba(255,255,255,0.5)',
                border: isMe ? '2px solid #d97706' : '2px solid transparent',
              }}
            >
              <span className="text-amber-900 text-left">
                <span style={{ display: 'inline-block', width: '2.2rem' }}>{medal(i)}</span>
                <span className={isMe ? 'font-semibold' : ''}>{u.username}</span>
                {isMe && <span className="text-xs text-amber-700">（你）</span>}
              </span>
              <span className="text-amber-900">
                <span className="font-semibold">${u.bestScore}</span>
                <span className="text-xs text-amber-700 opacity-70">
                  {' '}
                  · {u.wins}/{u.plays} 勝
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
