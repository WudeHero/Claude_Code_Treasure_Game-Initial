import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Button } from './components/ui/button';
import { LoginScreen } from './components/LoginScreen';
import { Leaderboard } from './components/Leaderboard';
import { getCurrentUser, logout, recordGame } from './lib/userStore';
import closedChest from './assets/treasure_closed.webp';
import treasureChest from './assets/treasure_opened.webp';
import skeletonChest from './assets/treasure_opened_skeleton.webp';
import chestOpenSound from './audios/chest_open.mp3';
import evilLaughSound from './audios/chest_open_with_evil_laugh.mp3';
import keyCursor from './assets/key.png';

interface Box {
  id: number;
  isOpen: boolean;
  hasTreasure: boolean;
}

export default function App() {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [score, setScore] = useState(0);
  const [gameEnded, setGameEnded] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(getCurrentUser());
  const [leaderboardKey, setLeaderboardKey] = useState(0);

  // 遊戲結束時記錄本場結果並刷新排行榜。Input: 無（依 gameEnded/currentUser）。Output: 無。
  useEffect(() => {
    if (gameEnded && currentUser) {
      recordGame(currentUser, score);
      setLeaderboardKey((k) => k + 1);
    }
    // 僅在 gameEnded 由 false 變 true 時觸發一次；score 於此時已為最終值
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameEnded]);

  // 登出並回到登入畫面。Input: 無。Output: 無。
  const handleLogout = () => {
    logout();
    setCurrentUser(null);
  };

  const initializeGame = () => {
    // Randomly assign treasure to one box
    const treasureBoxIndex = Math.floor(Math.random() * 3);
    const newBoxes: Box[] = Array.from({ length: 3 }, (_, index) => ({
      id: index,
      isOpen: false,
      hasTreasure: index === treasureBoxIndex,
    }));
    
    setBoxes(newBoxes);
    setScore(0);
    setGameEnded(false);
  };

  // Initialize game automatically when component mounts
  useEffect(() => {
    initializeGame();
  }, []);

  // Play a sound effect from the given source url. Input: soundSrc (string). Output: none.
  const playSound = (soundSrc: string) => {
    const audio = new Audio(soundSrc);
    audio.volume = 1;
    // play() returns a promise that can reject (e.g. browser autoplay policy); log instead of failing silently
    audio.play().catch((err) => console.error('Sound playback failed:', err));
  };

  const openBox = (boxId: number) => {
    if (gameEnded) return;

    const targetBox = boxes.find(box => box.id === boxId);
    if (!targetBox || targetBox.isOpen) return;

    // Play the sound directly in the click handler so it counts as a user gesture
    // Happy sound when gaining money, evil laugh when losing money
    playSound(targetBox.hasTreasure ? chestOpenSound : evilLaughSound);

    if (targetBox.hasTreasure) {
      setScore(score + 75);
    } else {
      setScore(score - 50);
    }

    setBoxes(prevBoxes => {
      const updatedBoxes = prevBoxes.map(box =>
        box.id === boxId ? { ...box, isOpen: true } : box
      );

      // Check if treasure is found or all boxes are opened
      const treasureFound = updatedBoxes.some(box => box.isOpen && box.hasTreasure);
      const allOpened = updatedBoxes.every(box => box.isOpen);
      if (treasureFound || allOpened) {
        setGameEnded(true);
      }

      return updatedBoxes;
    });
  };

  const resetGame = () => {
    initializeGame();
  };

  // Decide the game result label and style based on the final score. Input: score (number). Output: { label, className }.
  const getResultInfo = (finalScore: number) => {
    if (finalScore > 0) {
      return { label: '贏了 🎉', className: 'border-green-300 text-green-600' };
    }
    if (finalScore < 0) {
      return { label: '輸了 💀', className: 'border-red-300 text-red-600' };
    }
    return { label: '平手 🤝', className: 'border-amber-400 text-amber-900' };
  };

  const resultInfo = getResultInfo(score);

  // 未登入時顯示登入畫面
  if (!currentUser) {
    return <LoginScreen onLogin={(name) => setCurrentUser(name)} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-amber-100 flex flex-col items-center justify-center p-8">
      <div
        className="flex items-center justify-between w-full"
        style={{ maxWidth: '28rem', marginBottom: '1rem' }}
      >
        <span className="text-amber-900">
          👤 <span className="font-semibold">{currentUser}</span>
        </span>
        <Button
          onClick={handleLogout}
          className="text-sm px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white"
        >
          登出
        </Button>
      </div>

      <div className="text-center mb-8">
        <h1 className="text-4xl mb-4 text-amber-900">🏴‍☠️ Treasure Hunt Game 🏴‍☠️</h1>
        <p className="text-amber-800 mb-4">
          Click on the treasure chests to discover what's inside!
        </p>
        <p className="text-amber-700 text-sm">
          💰 Treasure: +$75 | 💀 Skeleton: -$50
        </p>
      </div>

      <div className="mb-8 flex items-center justify-center gap-4">
        <div className="text-2xl text-center p-4 bg-amber-200/80 backdrop-blur-sm rounded-lg shadow-lg border-2 border-amber-400">
          <span className="text-amber-900">Current Score: </span>
          <span className={`${score >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            ${score}
          </span>
        </div>
        {gameEnded && (
          <div className={`text-2xl text-center p-4 bg-amber-200/80 backdrop-blur-sm rounded-lg shadow-lg border-2 ${resultInfo.className}`}>
            {resultInfo.label}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            {boxes.map((box) => (
              <motion.div
                key={box.id}
                className="flex flex-col items-center"
                style={{
                  // Show the key.png as the mouse cursor while hovering a still-closed chest
                  cursor: box.isOpen ? 'default' : `url(${keyCursor}) 16 16, pointer`,
                }}
                whileHover={{ scale: box.isOpen ? 1 : 1.05 }}
                whileTap={{ scale: box.isOpen ? 1 : 0.95 }}
                onClick={() => openBox(box.id)}
              >
                <motion.div
                  initial={{ rotateY: 0 }}
                  animate={{ 
                    rotateY: box.isOpen ? 180 : 0,
                    scale: box.isOpen ? 1.1 : 1
                  }}
                  transition={{ 
                    duration: 0.6,
                    ease: "easeInOut"
                  }}
                  className="relative"
                >
                  <img
                    src={box.isOpen 
                      ? (box.hasTreasure ? treasureChest : skeletonChest)
                      : closedChest
                    }
                    alt={box.isOpen 
                      ? (box.hasTreasure ? "Treasure!" : "Skeleton!")
                      : "Treasure Chest"
                    }
                    className="w-48 h-48 object-contain drop-shadow-lg"
                  />
                  
                  {box.isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3, duration: 0.5 }}
                      className="absolute -top-8 left-1/2 transform -translate-x-1/2"
                    >
                      {box.hasTreasure ? (
                        <div className="text-2xl animate-bounce">✨💰✨</div>
                      ) : (
                        <div className="text-2xl animate-pulse">💀👻💀</div>
                      )}
                    </motion.div>
                  )}
                </motion.div>
                
                <div className="mt-4 text-center">
                  {box.isOpen ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.4, duration: 0.3 }}
                      className={`text-lg p-2 rounded-lg ${
                        box.hasTreasure 
                          ? 'bg-green-100 text-green-800 border border-green-300' 
                          : 'bg-red-100 text-red-800 border border-red-300'
                      }`}
                    >
                      {box.hasTreasure ? '+$75' : '-$50'}
                    </motion.div>
                  ) : (
                    <div className="text-amber-700 p-2">
                      Click to open!
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
      </div>

      {gameEnded && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="mb-4 p-6 bg-amber-200/80 backdrop-blur-sm rounded-xl shadow-lg border-2 border-amber-400">
                <h2 className="text-2xl mb-2 text-amber-900">Game Over!</h2>
                <p className="text-lg text-amber-800">
                  Final Score: <span className={`${score >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    ${score}
                  </span>
                </p>
                <p className="text-sm text-amber-600 mt-2">
                  {boxes.some(box => box.isOpen && box.hasTreasure) 
                    ? 'Treasure found! Well done, treasure hunter! 🎉' 
                    : 'No treasure found this time! Better luck next time! 💀'}
                </p>
              </div>
              
              <Button
                onClick={resetGame}
                className="text-lg px-8 py-4 bg-amber-600 hover:bg-amber-700 text-white"
              >
                Play Again
              </Button>
            </motion.div>
          )}

      <div style={{ marginTop: '2rem' }}>
        <Leaderboard currentUser={currentUser} refreshKey={leaderboardKey} />
      </div>
    </div>
  );
}
