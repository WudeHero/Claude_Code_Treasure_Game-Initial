// 使用者資料存取層（Demo 版）。
// 以瀏覽器 localStorage 作為儲存，管理帳號、遊戲記錄與排行榜。
// 注意：這是純前端 Demo，沒有真正的密碼驗證；「排行榜」只涵蓋本機瀏覽器登入過的帳號。
// 若日後要跨裝置，可將本檔各函式改接 Supabase/Firebase，其餘畫面不必更動。

const USERS_KEY = 'thg_users';
const CURRENT_KEY = 'thg_current_user';

// 單場遊戲的記錄。
export interface GameRecord {
  score: number; // 本場最終分數
  won: boolean; // 是否找到寶藏（分數 > 0）
  playedAt: number; // 完成時間（Unix 毫秒）
}

// 一個使用者的完整資料。
export interface User {
  username: string; // 暱稱（同時作為帳號 id）
  bestScore: number; // 歷史最高分
  plays: number; // 總遊玩場數
  wins: number; // 獲勝場數
  history: GameRecord[]; // 每一場的記錄（新的在前）
}

// 讀取全部使用者。Input: 無。Output: 以 username 為 key 的使用者物件表（讀取失敗時回傳空表）。
export function loadUsers(): Record<string, User> {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, User>) : {};
  } catch (err) {
    console.error('讀取使用者資料失敗：', err);
    return {};
  }
}

// 寫回全部使用者。Input: users（使用者物件表）。Output: 無。
export function saveUsers(users: Record<string, User>): void {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (err) {
    console.error('儲存使用者資料失敗：', err);
  }
}

// 取得目前登入者的暱稱。Input: 無。Output: 暱稱字串，未登入時為 null。
export function getCurrentUser(): string | null {
  return localStorage.getItem(CURRENT_KEY);
}

// 登入；帳號不存在則自動註冊。Input: username（暱稱）。Output: 對應的 User 物件（空白名稱時回傳 null）。
export function login(username: string): User | null {
  const name = username.trim();
  if (!name) return null;

  const users = loadUsers();
  if (!users[name]) {
    users[name] = { username: name, bestScore: 0, plays: 0, wins: 0, history: [] };
    saveUsers(users);
  }
  localStorage.setItem(CURRENT_KEY, name);
  return users[name];
}

// 登出目前使用者。Input: 無。Output: 無。
export function logout(): void {
  localStorage.removeItem(CURRENT_KEY);
}

// 記錄一場遊戲結果並更新統計。Input: username（暱稱）、score（最終分數）。Output: 更新後的 User（找不到使用者時回傳 null）。
export function recordGame(username: string, score: number): User | null {
  const users = loadUsers();
  const user = users[username];
  if (!user) return null;

  const won = score > 0;
  user.history.unshift({ score, won, playedAt: Date.now() });
  user.plays += 1;
  if (won) user.wins += 1;
  if (score > user.bestScore) user.bestScore = score;

  saveUsers(users);
  return user;
}

// 取得排行榜（依最高分由高到低）。Input: 無。Output: User 陣列。
export function getLeaderboard(): User[] {
  return Object.values(loadUsers()).sort((a, b) => b.bestScore - a.bestScore);
}

// 首次執行時植入幾組示範帳號（僅在完全沒有資料時）。Input: 無。Output: 無。
function ensureSeeded(): void {
  if (localStorage.getItem(USERS_KEY) !== null) return;

  const now = Date.now();
  const day = 86_400_000;

  // 由一組歷史記錄推導出使用者統計。Input: username、records。Output: User。
  const build = (username: string, records: GameRecord[]): User => ({
    username,
    bestScore: records.reduce((max, r) => Math.max(max, r.score), 0),
    plays: records.length,
    wins: records.filter((r) => r.won).length,
    history: [...records].sort((a, b) => b.playedAt - a.playedAt),
  });

  const seeded: Record<string, User> = {
    // 現行規則（寶藏 +75、骷髏 -50，找到寶藏即結束）下，單局終盤分數只可能是 75 / 25 / -25
    海盜王: build('海盜王', [
      { score: 75, won: true, playedAt: now - day * 1 },
      { score: 75, won: true, playedAt: now - day * 2 },
      { score: 25, won: true, playedAt: now - day * 3 },
      { score: -25, won: false, playedAt: now - day * 4 },
    ]),
    小美: build('小美', [
      { score: 75, won: true, playedAt: now - day * 1 },
      { score: -25, won: false, playedAt: now - day * 2 },
    ]),
    阿明: build('阿明', [
      { score: 25, won: true, playedAt: now - day * 1 },
      { score: -25, won: false, playedAt: now - day * 2 },
      { score: -25, won: false, playedAt: now - day * 3 },
    ]),
    藏寶圖獵人: build('藏寶圖獵人', [
      { score: 75, won: true, playedAt: now - day * 1 },
      { score: 75, won: true, playedAt: now - day * 2 },
      { score: 75, won: true, playedAt: now - day * 5 },
    ]),
    新手玩家: build('新手玩家', [{ score: -25, won: false, playedAt: now - day * 1 }]),
  };

  saveUsers(seeded);
}
