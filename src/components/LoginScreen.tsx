import { useState } from 'react';
import { Button } from './ui/button';
import { login } from '../lib/userStore';

interface LoginScreenProps {
  onLogin: (username: string) => void; // 登入成功後回呼，帶入暱稱
}

// 登入畫面：輸入暱稱即登入（Demo 不驗證密碼，名稱不存在則自動註冊）。
// Input: onLogin（登入成功回呼）。Output: 登入表單 JSX。
export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  // 送出表單、嘗試登入。Input: 表單事件。Output: 無。
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const user = login(name);
    if (!user) {
      setError('請輸入暱稱');
      return;
    }
    onLogin(user.username);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-amber-100 flex flex-col items-center justify-center p-8">
      <form
        onSubmit={handleSubmit}
        className="text-center p-8 bg-amber-200/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-amber-400"
        style={{ width: '100%', maxWidth: '24rem' }}
      >
        <h1 className="text-4xl mb-4 text-amber-900">🏴‍☠️ 尋寶遊戲</h1>
        <p className="text-amber-800 mb-4">輸入你的暱稱開始遊戲</p>

        <input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          placeholder="你的暱稱"
          className="w-full px-4 py-3 rounded-lg border-2 border-amber-400 text-amber-900"
          style={{ backgroundColor: '#fffdf7', marginBottom: '0.5rem' }}
          autoFocus
        />

        {error && (
          <p className="text-sm text-red-600" style={{ marginBottom: '0.5rem' }}>
            {error}
          </p>
        )}

        <Button
          type="submit"
          className="w-full text-lg px-8 py-3 bg-amber-600 hover:bg-amber-700 text-white"
        >
          登入 / 開始
        </Button>

        <p className="text-xs text-amber-700 opacity-70" style={{ marginTop: '1rem' }}>
          Demo 版：無需密碼，暱稱即帳號
        </p>
      </form>
    </div>
  );
}
