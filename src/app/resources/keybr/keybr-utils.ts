// --- COMMON VOCABULARY & CODE SNIPPETS ---

export const COMMON_WORDS = [
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
  "this", "but", "his", "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my", "one", "all", "would", "there", "their", "what",
  "so", "up", "out", "if", "about", "who", "get", "which", "go", "me", "when", "make", "can", "like", "time", "no", "just", "him", "know", "take",
  "people", "into", "year", "your", "good", "some", "could", "them", "see", "other", "than", "then", "now", "look", "only", "come", "its", "over", "think", "also",
  "back", "after", "use", "two", "how", "our", "work", "first", "well", "way", "even", "new", "want", "because", "any", "these", "give", "day", "most", "us",
  "person", "thing", "man", "world", "life", "hand", "part", "child", "eye", "woman", "place", "week", "case", "point", "government",
  "company", "number", "group", "problem", "fact", "find", "tell", "ask", "seem", "feel", "try", "leave", "call", "last", "long", "great", "little", "own", "old",
  "right", "big", "high", "different", "small", "large", "next", "early", "young", "important", "few", "public", "bad", "same", "able"
];

export const CODE_SNIPPETS = [
  `const calculateSpeed = (chars, timeMs) => Math.round((chars / 5) / (timeMs / 60000));`,
  `function binarySearch(arr, target) { let low = 0, high = arr.length - 1; while (low <= high) { const mid = Math.floor((low + high) / 2); if (arr[mid] === target) return mid; } return -1; }`,
  `useEffect(() => { const handler = (e) => { if (e.key === 'Escape') setOpen(false); }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler); }, []);`,
  `const formatCurrency = (amount, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);`,
  `export async function fetchData(endpoint) { const response = await fetch(endpoint); if (!response.ok) throw new Error('Network error'); return await response.json(); }`,
  `<div className="flex items-center justify-between p-4 bg-slate-900 border border-white/10 rounded-xl shadow-lg"></div>`
];

export const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

export const DEFAULT_INITIAL_TEXT = "the be to of and a in that have it for not on with he";

export interface CharStats {
  hits: number;
  misses: number;
  totalTime: number;
}

export interface KeystrokeRecord {
  expected: string;
  typed: string;
  time: number;
  isCorrect: boolean;
}

// --- KEYBR ADAPTIVE GENERATOR ALGORITHM ---
export function generateAdaptiveLesson(matrix: Record<string, CharStats>, count: number): string {
  const weights: Record<string, number> = {};

  for (const char of ALPHABET) {
    const stats = matrix[char] || { hits: 0, misses: 0, totalTime: 0 };
    const totalAttempts = stats.hits + stats.misses;

    let weight = 1;
    if (totalAttempts > 0) {
      const errorRate = stats.misses / totalAttempts;
      const avgTime = stats.hits > 0 ? Math.min(stats.totalTime / stats.hits, 2000) : 500;
      const timeFactor = Math.max(0, avgTime - 200) / 200;
      weight = 1 + errorRate * 12 + timeFactor * 1.5;
    } else {
      weight = 2.5; // High priority for unpracticed characters
    }
    weights[char] = weight;
  }

  const wordScores = COMMON_WORDS.map((word) => {
    let score = 0;
    const lowerWord = word.toLowerCase();
    for (const char of lowerWord) {
      score += weights[char] || 1;
    }
    return { word, score };
  });

  const totalScore = wordScores.reduce((sum, w) => sum + w.score, 0);

  const getRandomWord = () => {
    let rand = Math.random() * totalScore;
    for (const item of wordScores) {
      rand -= item.score;
      if (rand <= 0) return item.word;
    }
    return COMMON_WORDS[0];
  };

  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    words.push(getRandomWord());
  }

  return words.join(" ");
}
