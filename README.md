# 单词农场 · WordFarm

![单词农场](miniprogram/images/banner-hero.jpg)

> 萌系塔防 × 背单词：答对英语题积攒阳光，种下植物消灭僵尸，守住农场篱笆门。

面向小学生的英语词汇学习游戏。把「植物大战僵尸」式塔防和背单词绑在一起：答题是唯一的阳光来源，连击有里程碑奖励和「单词魔法弹」直接参战；答错先免罚、连错后僵尸减速喘息（护学系统），不让孩子陷入死亡螺旋。通关还能攒亲子积分，兑换和家长约好的小奖励。

本仓库是**双端 monorepo**：网页版（Next.js）和微信小程序版共用同一套词库与玩法参数。

## 特色

- 📖 **4968 词题库**：基础库 1274（小学/初中/高中）+ 剑桥 KET/PET 679 + 教材词库 3015
  - 教材词库 34 档：沪教版（牛津上海）10 档、人教 PEP 12 档、外研版 12 档，按「版本 → 年级 → 上下册」三级筛选，和课本同步
  - 支持导入自定义词库（JSON，见下文格式）
- 🌱 **完整塔防玩法**：7 种植物（向日葵/豌豆射手/坚果/寒冰射手/樱桃炸弹/食人花/火焰射手）+ 铲子回收，5 种僵尸（铁桶/小鬼/橄榄球/舞王/僵尸王），10 关推进 + 中场波 + 终局大波
- 🎯 **四种题型**：英译中 / 中译英 / 选音标 / 字母块拼写（听发音拼单词），干扰项会排除同义兄弟词，避免双正确答案
- 🔊 **单词发音**（网页版）：出题自动朗读、点喇叭重听、结算错词可点读；中译英答题前不读防泄题
- 🔁 **错词复现**（网页版）：Leitner 盒子法记录每个词的掌握度，答错的词会在后续局里按间隔反复出现，答对逐级拉长间隔
- 🎁 **亲子奖励系统**：通关积分 + 连续打卡 + 月度目标，三档奖励（即时小奖励/周末奖励/长线大奖）
- 📊 **家长学习报告**：掌握度分布、近 7 天练习量、待加强词清单（可点读）、最近掌握，数据全在本地
- 🎨 **零图片资源**：角色全部 Canvas 矢量手绘，音效全部程序化合成
- 💾 **纯本地、无后端**：最高分、积分、掌握度都存在本地，不收集任何用户数据

## 快速开始

### 网页版

需要 [Bun](https://bun.sh)（或 Node.js 20+，把 `bun` 换成 `npm` 即可）。

```bash
bun install
bun run dev        # 开发服务器 http://localhost:3000
```

生产构建：

```bash
bun run build
bun test        # 单元测试（tests/，bun:test）      # Next.js standalone 构建
bun run start      # 启动生产服务器
```

### 微信小程序版

1. 打开**微信开发者工具**，导入**仓库根目录**（根目录 `project.config.json` 已把 `miniprogramRoot` 指向 `miniprogram/`，工具会自动定位）
2. AppID 已内置在配置中；如需游客体验可改为 `touristappid`
3. 点击「编译」在模拟器预览，或「真机调试」扫码体验

小程序版的详细说明见 [`miniprogram/README.md`](miniprogram/README.md)。

> 注意：发音与错词复现目前仅网页版有，小程序版待同步（存储键名已预留同名同构）。

## 玩法

1. 首页选难度（小学/初中/高中/KET/PET/自定义）或教材词库档位，点开始
2. 答对题目得阳光（+30）和分数，连击越高倍率越高；连击 5/10/15 触发里程碑奖励
3. 用阳光在草地上种植物，植物自动攻击沿车道推进的僵尸
4. 僵尸突破篱笆门扣一条防线，3 条防线失守则失败；撑满 10 关并清掉终局大波获胜
5. 结算看星级、准确率和错词回顾，错词自动加入复习队列

## 自定义词库格式

首页选「自定义」导入 JSON 文件（≤512KB，8–600 词）：

```json
{
  "name": "三年级上册生词",
  "words": [
    { "en": "apple", "zh": "苹果", "phonetic": "/ˈæpl/", "difficulty": 1 },
    { "en": "banana", "zh": "香蕉" }
  ]
}
```

`en` / `zh` 必填，`phonetic` 可选，`difficulty` 取 1/2/3（缺省 1）。也可以直接用顶层数组 `[{ "en": ..., "zh": ... }, ...]`。

## 项目结构

```
wordfarm/
├── src/                        # 网页版（Next.js 16 + React 19 + TypeScript）
│   ├── app/                    # 页面入口与全局样式
│   ├── components/game/        # 菜单/HUD/商店/答题面板/结算/奖励中心
│   └── game/                   # 游戏逻辑层（与 React 解耦）
│       ├── engine.ts           # 主引擎：战斗/波次/阳光经济/护学
│       ├── quizEngine.ts       # 出题/判定/计分/连击
│       ├── wordStats.ts        # 掌握度记录与错词复现（Leitner）
│       ├── speech.ts           # 单词发音（浏览器 TTS）
│       ├── painters/           # 植物/僵尸 Canvas 矢量绘制
│       ├── words.ts            # 词库按需加载门面（动态 import 分片）
│       ├── words/              # 词库分片：meta/basic/exam/textbook-*（自动生成，勿手改）
│       └── constants.ts        # 难度/植物/僵尸/奖励等全部参数
├── miniprogram/                # 微信小程序版（原生 WXML/JS）
│   ├── pages/                  # 首页/游戏/奖励
│   ├── utils/                  # 引擎/答题/渲染/音效等模块
│   └── data/                   # 词库源数据（双端同源的源头）
├── scripts/
│   ├── gen-web-words.mjs       # 小程序词库 → 网页端 words/ 分片
│   ├── verify-*.mjs            # 引擎级断言脚本（bun 直跑）
│   └── *_phonetics.py          # 音标校验/重建工具（CMU 词典参照）
└── project.config.json         # 微信开发者工具入口（指向 miniprogram/）
```

## 词库维护

词库源数据在 `miniprogram/data/*.js`（`words` / `examWords` / `shanghaiWords` / `pepWords` / `wyWords`）。改完后重跑生成脚本同步网页端：

```bash
bun scripts/gen-web-words.mjs
```

`src/game/words/` 下的分片是生成产物，不要手改。网页版首屏只加载元数据，开局时按所选档位动态加载对应分片。

## 验证脚本

```bash
bun scripts/verify-v104.mjs        # 发音字段 + 错词复现
bun scripts/verify-engine-v91.mjs  # 答题防重复/护学/刷怪上限等
bun scripts/verify-engine-v90.mjs  # 连击里程碑/魔法弹/中场波等
```

## 说明

- 本项目为个人学习作品，与教材出版社及相关游戏厂商无关联；教材名称仅用于标识词库对应的课本版本。
- 所有数据保存在本地（浏览器 localStorage / 小程序本地存储），无账号、无服务器、不收集个人信息。

## License

[MIT](LICENSE) © 2026 WordFarm
