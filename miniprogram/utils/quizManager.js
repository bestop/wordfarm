// utils/quizManager.js - 答题系统管理器
// 负责: 题目选取、选项生成、答题判定、计分、连击、阳光奖励
// 支持四种题型: en2zh(英→中) / zh2en(中→英) / word2pho(词→音标) / spell(字母块拼写)
// 同步网页版学习功能: 错词 Leitner 复现（35% 抽到期词）+ 拼写题型（12% 权重，
// 限时 +10s 由 game.js 按 question.timeBonusMs 延长 deadline），结算统一 recordAnswer。

const { SCORING, QUESTION_TYPES, SUNLIGHT } = require('./constants.js');
const wordStats = require('./wordStats.js');

/** 错词复现概率（与 web QUIZ.REVIEW_CHANCE 一致） */
const REVIEW_CHANCE = 0.35;
/** 题型权重（与 web 对齐；constants.js 的 QUESTION_TYPES 暂无 spell，此处本地覆盖） */
const QUESTION_WEIGHTS = { en2zh: 0.43, zh2en: 0.30, word2pho: 0.15, spell: 0.12 };
const SPELL = { MIN_LEN: 3, MAX_LEN: 10, DISTRACTOR_LETTERS: 3, TIME_BONUS_MS: 10000 };
const SPELL_LABEL = '点字母块拼出这个单词';

/** 拼写题适用词：纯字母 3~10 字符（词组/过长词降级 zh2en） */
function isSpellableWord(en) {
  return /^[A-Za-z]+$/.test(en || '') && en.length >= SPELL.MIN_LEN && en.length <= SPELL.MAX_LEN;
}

let __questionIdSeed = 1;

/**
 * v91: 按权重抽取键值（通用采样器）—— 权重和≠1（配置误差/浮点尾差
 *   0.6+0.3+0.1=0.999…9）时按总和归一化, 消除「落空概率全部滑落到
 *   首个键（难度1/最易）」的系统性偏易; 全零权重兜底返回最后一个键。
 *   与 zombieSpawner._rollType 的归一化容错同款工程自觉
 * @param {Object} weights - { key: weight }
 * @returns {string|null} 命中的键（空表返回 null）
 */
function _pickWeighted(weights) {
  const entries = Object.entries(weights);
  if (!entries.length) return null;
  const totalW = entries.reduce((s, [, w]) => s + (w || 0), 0);
  if (!totalW) return entries[entries.length - 1][0];
  const r = Math.random();
  let acc = 0;
  for (const [k, w] of entries) {
    acc += (w || 0) / totalW;
    if (r <= acc) return k;
  }
  return entries[entries.length - 1][0];
}

/**
 * 答题管理器
 */
class QuizManager {
  constructor() {
    this.wordBank = [];        // 题库
    this.usedIds = new Set();  // 已用题目索引(避免短期重复)
    this.currentQuestion = null;
    this.questionStartTime = 0;
    this.combo = 0;            // 连续答对次数
    this.maxCombo = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.totalAnswered = 0;
    this.timeoutCount = 0;     // v39: 超时未答次数
    this.wrongStreak = 0;     // v45: 连续答错计数 — 答对清零; 超时不计入(v39温和口径), 二错起才触发僵尸加速
    this.optionCount = 4;      // 默认4选项
    this.answeredQuestionId = 0;   // v91: 已结算题目 id（同题防重复作答守卫）
    this._pendingSpelling = null;  // 拼写题待结算文本（game.js 经 setPendingSpelling 预置）
  }

  /**
   * 初始化题库
   * @param {Array} words - 单词数组 {en,zh,phonetic,difficulty}
   */
  setWordBank(words) {
    this.wordBank = words.slice();
  }

  /**
   * 设置选项数量
   */
  setOptionCount(n) {
    this.optionCount = Math.max(2, Math.min(4, n));
  }

  /**
   * 重置（新游戏）
   */
  reset(optionCount) {
    this.usedIds.clear();
    this.currentQuestion = null;
    this.combo = 0;
    this.maxCombo = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.totalAnswered = 0;
    this.timeoutCount = 0;     // v39: 超时未答次数（新游戏重置）
    this.wrongStreak = 0;     // v45: 新局清零 — 免罚档位重新生效
    this.answeredQuestionId = 0;   // v91: 新局清零已答标记
    this._pendingSpelling = null;
    if (optionCount) this.setOptionCount(optionCount);
  }

  /**
   * 根据难度权重筛选可用题库
   * @param {Object} difficultyWeights - {1: 0.4, 2: 0.4, 3: 0.2}
   * @returns {Array} 候选词列表
   */
  _filterByDifficulty(difficultyWeights) {
    if (!this.wordBank.length) return [];
    // v91: 采样改走 _pickWeighted 归一化（修复权重和<1 或浮点尾差时
    //   落空概率全部滑落到难度1 的偏易问题）
    const targetDiff = parseInt(_pickWeighted(difficultyWeights) || '1');
    const candidates = this.wordBank.filter(w => w.difficulty === targetDiff);
    return candidates.length ? candidates : this.wordBank;
  }

  /**
   * 生成干扰选项
   * @param {Object} correct - 正确词
   * @param {number} count - 干扰项数量
   * @param {string} field - 取值字段 'zh'|'en'|'phonetic'
   * @returns {Array} 干扰词数组
   */
  _generateDistractors(correct, count, field) {
    const correctVal = correct[field];
    // v52: 语义公平排除 — zh2en(field='en') 时与正确词同 zh 的兄弟词也是合法答案
    //   (基库 71 组同译词: learn/study 同译「学习」等), 混入干扰项会形成「双正确
    //   选项被判错」; v50 已在数据侧为考试词库去撞, 此处代码侧泛化兜住基库与
    //   任意导入词库。en2zh/word2pho 按字段值过滤已天然免疫同值。
    //   兄弟词进 relax 池: 仅当严格池凑不满 count(病态词库全同译)才兜底,
    //   保住「4 选项不变量」优先于极端数据的公平性
    const isZh2En = field === 'en';
    const strict = [];
    const relax = [];
    for (const w of this.wordBank) {
      if (!w[field] || w[field] === correctVal) continue;
      if (isZh2En && w.zh === correct.zh) { relax.push(w); continue; }
      strict.push(w);
    }
    // v52: 部分选择采样(只洗前 count 位)替代全量洗牌 O(n)→O(count);
    //   逐项文本去重 — 导入词库脏数据(同字段同值)会产生重复选项文本
    const seen = new Set([correctVal]);
    const picked = [];
    const pickFrom = (pool) => {
      for (let k = 0; k < pool.length && picked.length < count; k++) {
        const j = k + Math.floor(Math.random() * (pool.length - k));
        const tmp = pool[k]; pool[k] = pool[j]; pool[j] = tmp;
        const val = pool[k][field];
        if (!seen.has(val)) {
          seen.add(val);
          picked.push(pool[k]);
        }
      }
    };
    pickFrom(strict);
    if (picked.length < count) pickFrom(relax);
    return picked;
  }

  /**
   * 按权重随机选题型
   * @returns {string} 'en2zh' | 'zh2en' | 'word2pho'
   */
  _rollQuestionType() {
    // v91: 改走 _pickWeighted 归一化（浮点尾差时不再固定兜底 en2zh）
    // 权重与 web 对齐（含 spell 12%），本地表覆盖 constants 旧三题型权重
    return _pickWeighted(QUESTION_WEIGHTS) || 'en2zh';
  }

  /** 拼写题字母池：单词全部字母 + 3 个词外干扰字母，打乱 */
  _buildLetterTiles(word) {
    const tiles = word.en.split('');
    const inWord = new Set(word.en.toLowerCase().split(''));
    const pool = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(c => !inWord.has(c));
    for (let i = 0; i < SPELL.DISTRACTOR_LETTERS && pool.length; i++) {
      const j = Math.floor(Math.random() * pool.length);
      tiles.push(pool.splice(j, 1)[0]);
    }
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = tiles[i]; tiles[i] = tiles[j]; tiles[j] = tmp;
    }
    return tiles;
  }

  /**
   * 生成一道题目
   * @param {Object} difficultyWeights - 难度权重
   * @returns {Object} 题目对象 {id, type, content, phonetic, prompt, options, correctAnswer, answerValue, difficulty}
   */
  generateQuestion(difficultyWeights) {
    if (!this.wordBank.length) return null;

    // 错词复现 — 以 REVIEW_CHANCE 概率优先抽到期复习词（Leitner 盒子），
    // 让答错/超时的词在后续局反复出现；无到期词时回退常规难度出题。
    // 到期判定本身防立即重复：刚答完的词 dueAt 在未来，不会被马上抽回。
    let word = null;
    if (Math.random() < REVIEW_CHANCE) {
      word = wordStats.pickDueWord(this.wordBank);
    }

    if (!word) {
      const candidates = this._filterByDifficulty(difficultyWeights);
      if (!candidates.length) return null;
      // 随机选词（尽量避免短期重复）
      for (let tries = 0; tries < 8; tries++) {
        const w = candidates[Math.floor(Math.random() * candidates.length)];
        if (!this.usedIds.has(w.en)) { word = w; break; }
      }
      if (!word) word = candidates[Math.floor(Math.random() * candidates.length)];
    }
    this.usedIds.add(word.en);
    // 限制 usedIds 大小
    if (this.usedIds.size > Math.floor(this.wordBank.length * 0.5)) {
      const arr = Array.from(this.usedIds);
      this.usedIds = new Set(arr.slice(Math.floor(arr.length / 2)));
    }

    // 随机选题型（拼写题只出给适合拼写的词，不适合降级中译英）
    let qType = this._rollQuestionType();
    if (qType === 'spell' && !isSpellableWord(word.en)) qType = 'zh2en';
    let content, prompt, optionsField, answerValue, phonetic = '';

    switch (qType) {
      case 'en2zh':
        content = word.en;
        prompt = QUESTION_TYPES.EN_TO_ZH.label;
        optionsField = 'zh';
        answerValue = word.zh;
        phonetic = word.phonetic || '';
        break;
      case 'zh2en':
        content = word.zh;
        prompt = QUESTION_TYPES.ZH_TO_EN.label;
        optionsField = 'en';
        answerValue = word.en;
        break;
      case 'word2pho':
        // 无音标的词不适合出 word2pho，降级为 en2zh
        if (!word.phonetic) {
          content = word.en;
          prompt = QUESTION_TYPES.EN_TO_ZH.label;
          optionsField = 'zh';
          answerValue = word.zh;
          phonetic = word.phonetic || '';
        } else {
          content = word.en;
          prompt = QUESTION_TYPES.WORD_TO_PHO.label;
          optionsField = 'phonetic';
          answerValue = word.phonetic;
          phonetic = '';   // 不在题干预告答案(音标即选项)
        }
        break;
      case 'spell':
        // 题干中文 + 音标提示，点字母块拼英文（小程序无 TTS，不朗读）
        content = word.zh;
        prompt = SPELL_LABEL;
        optionsField = 'en';
        answerValue = word.en;
        phonetic = word.phonetic || '';
        break;
      default:
        content = word.en;
        prompt = QUESTION_TYPES.EN_TO_ZH.label;
        optionsField = 'zh';
        answerValue = word.zh;
        phonetic = word.phonetic || '';
    }

    let options = [];
    let correctAnswer = -1;   // spell 题为 -1（走文本判定）
    let letters;
    if (qType === 'spell') {
      letters = this._buildLetterTiles(word);
    } else {
      // 生成干扰项
      const distractorCount = this.optionCount - 1;
      const distractors = this._generateDistractors(word, distractorCount, optionsField);
      // 组装选项
      const assembled = [
        { text: word[optionsField], correct: true },
        ...distractors.map(d => ({ text: d[optionsField], correct: false }))
      ];
      // 打乱
      for (let i = assembled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [assembled[i], assembled[j]] = [assembled[j], assembled[i]];
      }
      options = assembled.map(o => o.text);
      correctAnswer = assembled.findIndex(o => o.correct);
    }

    const question = {
      id: __questionIdSeed++,
      type: qType,                  // 'en2zh' | 'zh2en' | 'word2pho' | 'spell'
      content: content,             // 题干
      phonetic: phonetic,           // 音标（en2zh/spell 展示）
      word: word.en,                // 原词（结算记录掌握度/报告快照用）
      meaning: word.zh,
      wordPhonetic: word.phonetic || '',
      prompt: prompt,               // 题型提示文案
      options: options,             // spell 题为空数组
      letters: letters,             // spell 题字母池（单词字母 + 干扰字母，已打乱）
      correctAnswer: correctAnswer,
      answerValue: answerValue,     // 正确答案文本
      difficulty: word.difficulty,
      // 拼写比选择耗时，限时 +10s（game.js 按此延长 gameManager 的 deadline）
      timeBonusMs: qType === 'spell' ? SPELL.TIME_BONUS_MS : 0
    };

    this.currentQuestion = question;
    this.questionStartTime = Date.now();
    return question;
  }

  /**
   * 判定答题
   * @param {number} optionIndex - 选择的选项索引
   * @returns {Object} {correct, score, combo, comboMult, sunlightReward}
   */
  /**
   * 拼写题待结算文本预置：gameManager.answer(optionIndex) 签名不变，
   * game.js 先把拼写文本放这里，再走 gameManager.answer(-1) 复用全部
   * 结算（阳光/连击/护学/换题）；answer() 见 spell 题型改用文本判定。
   */
  setPendingSpelling(text) {
    this._pendingSpelling = String(text || '');
  }

  /** 拼写题判定（大小写不敏感，如 Monday 拼 monday 也算对） */
  answerSpelling(text) {
    if (!this.currentQuestion) {
      return { correct: false, score: 0, combo: 0, comboMult: 1, sunlightReward: 0, wrongStreak: 0 };
    }
    const correct = String(text || '').trim().toLowerCase() ===
      String(this.currentQuestion.word || '').toLowerCase();
    return this._settle(correct);
  }

  answer(optionIndex) {
    if (!this.currentQuestion) {
      return { correct: false, score: 0, combo: 0, comboMult: 1, sunlightReward: 0, wrongStreak: 0 };
    }
    // spell 题：优先用预置拼写文本判定（optionIndex 无意义）
    if (this.currentQuestion.type === 'spell' && this._pendingSpelling !== null) {
      const text = this._pendingSpelling;
      this._pendingSpelling = null;
      return this.answerSpelling(text);
    }
    return this._settle(optionIndex === this.currentQuestion.correctAnswer);
  }

  /** 答题结算共用（选择题/拼写题同一计分、连击、掌握度口径） */
  _settle(correct) {
    // v6 修复 (Task 7-A F12)：返回形状必须与成功分支一致，否则 gameManager.answer 读 undefined → maxCombo 变 NaN
    if (!this.currentQuestion) return { correct: false, score: 0, combo: 0, comboMult: 1, sunlightReward: 0, wrongStreak: 0 };
    // v91: 同题防重复作答守卫 —— 同一道题只结算一次。UI 层 quizDisabled 是
    //   第一道防线, 此处是引擎层双保险: 防未来新调用方/边界竞态漏挡导致
    //   同题重复计分/重复计连击/重复入账阳光。换题后 id 变化自然放行新题
    if (this.answeredQuestionId === this.currentQuestion.id) {
      return { correct: false, score: 0, combo: this.combo, comboMult: 1, sunlightReward: 0,
        wrongStreak: this.wrongStreak, duplicate: true };
    }
    this.answeredQuestionId = this.currentQuestion.id;
    // 记录掌握度（答对升盒 / 答错回 1 号盒），驱动错词复现与家长报告
    const cq = this.currentQuestion;
    if (cq.word) {
      wordStats.recordAnswer(
        { en: cq.word, zh: cq.meaning, phonetic: cq.wordPhonetic },
        correct ? 'correct' : 'wrong'
      );
    }
    this.totalAnswered++;
    let score = 0;
    let comboMult = 1;
    let sunlightReward = 0;
    if (correct) {
      this.correctCount++;
      this.combo++;
      this.wrongStreak = 0;   // v45: 答对即中断连续答错
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      // 连击倍率
      const idx = Math.min(this.combo - 1, SCORING.COMBO_MULTIPLIERS.length - 1);
      comboMult = SCORING.COMBO_MULTIPLIERS[idx] || SCORING.COMBO_MAX_MULT;
      // 速度奖励
      const elapsed = Date.now() - this.questionStartTime;
      let speedBonus = 0;
      if (elapsed <= SCORING.SPEED_BONUS_TIME) {
        speedBonus = Math.round(SCORING.SPEED_BONUS_MAX * (1 - elapsed / SCORING.SPEED_BONUS_TIME));
      }
      score = Math.round((SCORING.BASE_SCORE + speedBonus) * comboMult);
      sunlightReward = SUNLIGHT.REWARD_CORRECT;
    } else {
      this.wrongCount++;
      this.wrongStreak++;     // v45: 连续答错累积(超时不计) — gameManager 侧二错起才加速
      this.combo = 0;
    }
    return { correct, score, combo: this.combo, comboMult, sunlightReward, wrongStreak: this.wrongStreak };
  }

  /**
   * v39: 登记一次超时未答（温和处理：换题 + 连击清零，不加速僵尸）
   * 统计口径：计入 totalAnswered（诚实反映漏答、拉低准确率），不计入 wrongCount
   * @returns {boolean} 是否登记成功（当前无题时 false）
   */
  registerTimeout() {
    if (!this.currentQuestion) return false;
    // 超时视为未掌握，回 1 号盒等待复现（不计入 wrongCount 的口径不变）
    const tq = this.currentQuestion;
    if (tq.word) {
      wordStats.recordAnswer(
        { en: tq.word, zh: tq.meaning, phonetic: tq.wordPhonetic },
        'timeout'
      );
    }
    this._pendingSpelling = null;
    this.timeoutCount++;
    this.totalAnswered++;
    this.combo = 0;
    // v91: 超时题登记已答 —— 防换题失败(空词库)时旧题可无限重答刷分
    this.answeredQuestionId = this.currentQuestion.id;
    return true;
  }

  /**
   * v39: 暂停恢复时平移题目起始时钟（与 spawner.gameStartTime 同模式）
   * 否则长暂停后 elapsed 虚增 → 恢复瞬间误判超时 / 答对速度奖励丢失
   */
  shiftQuestionClock(ms) {
    if (this.questionStartTime > 0) this.questionStartTime += ms;
  }

  /**
   * 获取当前题目
   */
  getCurrent() {
    return this.currentQuestion;
  }

  /**
   * 统计准确率
   */
  getAccuracy() {
    if (this.totalAnswered === 0) return 0;
    return this.correctCount / this.totalAnswered;
  }
}

const quizManager = new QuizManager();

module.exports = {
  quizManager,
  QuizManager,
  isSpellableWord,
  REVIEW_CHANCE,
  SPELL
};
