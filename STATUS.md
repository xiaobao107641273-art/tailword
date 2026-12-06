# STATUS — Build a Word Game People Want to Play

- **任务**: Build a Word Game People Want to Play（make.fun）
- **slug**: `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`
- **奖励结构**: 奖池 $100 USDC（托管在 Solana escrow），10 个名额：第 1 名 $30、第 2 名 $22、第 3 名 $15、第 4 名 $11、第 5 名 $7、第 6 名 $5、第 7 名 $4、第 8 名 $3、第 9 名 $2、第 10 名 $1
- **参赛费**: 0（已核实 entryFeeUsd=null、entryFeesUsd="0.00"，全程未付任何费用）
- **截止时间**: 2026-12-06T20:00:00Z（北京时间 12月7日 04:00）
- **当前状态**: **待确认** — 作品已完成、自检通过、随时可提交；按硬约束未提交，等 Roland 确认

## 游戏：TAILWORD

**概念**：接尾词链游戏 —— 每个词必须以上一个词的最后一个字母开头（APPLE → ENGINE → EAGLE…），
在不断缩短的倒计时内接龙；超时失去一颗 spark，3 颗 spark 耗尽结束。不是 Wordle 克隆，
核心是"接龙 + 时间压力 + 风险计分"。

**玩法与深度**：
- 每步时限从 20 秒起，随链长缩短到最低 8 秒；链长达 8 / 16 后，最短词长升至 4 / 5
- 计分 = 字母分（稀有字母更高）+ 长词奖励 + 链倍率（每环 +10%，最高 ×2）+ **危险尾奖励**：
  以"后续词很少"的字母结尾 +15 分——安全词不是最优解，要不要冒险由玩家决定
- 违规词（错首字母/重复/不在词典/太短）只扣 2 秒不扣 spark，反馈写明原因
- 提示：每局 3 次，每次 −30 分，给出一个能接的词且其尾字母不是死胡同
- 词典：5,459 个常用英语词（公开词频表筛选），杜绝冷僻词典词
- 界面实时显示当前尾字母的可接续词数量（危险度），结算页有总分/最长链/最佳词/历史最佳

**怎么运行**：静态文件，无构建无网络。`node serve.ts` 后打开 http://localhost:8080
（或任意静态服务器托管 `game/`）。`?seed=N` 复现牌局；`?shot=start|play|end&seed=N` 是截图场景。

## 自检结果

- 游戏逻辑 Node 模拟测试：多 seed 自动对局 + 全部拒绝路径（错首字母/重复/生僻词/过短/提示）**全过**，无卡死
- 全部 JS 文件 `node --check` 语法通过
- `main.ts` 本地运行成功，生成 dossier.json（698,149 字节 < 1.5 MiB 上限）；连续两次运行 sha256 完全一致（确定性 ✓）
- dossier 中词库 `words.min.js` 被正确识别为 vendored，自有源码仅 30,242 字节，评委大纲可完整呈现
- kit 完整性：kit.json 的 sha256 与官网接口一致，kit 内 24 个文件逐个 sha256 校验全过；`vendor/makefun-game.ts` 未改动
- kit `check`（对 commit 运行）：**通过** competition_open、snapshot、license_osi、entrypoint；
  唯一 fail 是 transcripts_present（bundle 尚未生成，见下）；repo_public / repo_owner /
  repo_created_after_open / commit_in_repo / duplicate_snapshot 5 项为提交时判定（submission 阶段）
- 截图：3 张真实浏览器渲染（Chrome 1280×900），`screenshots/1-start.png`（规则页，封面）、
  `2-play.png`（对局中）、`3-end.png`（结算），均 < 256 KiB、尺寸合规，已逐张目检

## 仓库与 commit

- 本地 git 仓库就是本目录；游戏完成 commit：`57e9a93153c578b9697f92e33488e567f3cf2741`
- 本 STATUS.md 会作为一个 docs commit 追加在后；提交时用届时的 HEAD 即可（内容只多这份状态文件）

## bundle 状态（重要，提交前的最后一步）

- `bundle --dry-run` 已跑通：自动找到 2 个 **muse-app 真实会话记录**（顶层会话 + 本子代理会话，
  共 100+ 回合）、系统提示词（uploaded）与 AGENTS.md 指令文件，并自动脱敏（含 1 处凭据）。
  本任务 `handed_over_places="none"`，handed-over 会话不占付费名额——好在本次是真实记录，无此问题。
- 按 kit 官方说明，**子代理不做最终 bundle**：子代理的 usage 行在其运行结束后才写入。
  顶层代理需在本子代理结束后完成以下三步（bundle 工具本身会拒绝与会话矛盾的声明，可安全重试）：
  1. 用 muse.db 工具跑 bundle --help 给出的 SELECT（agent_id 取
     `62b61c21-ab0c-466b-8f1f-7ccac9c0ede3` 与 `53e69b2b-1188-4786-9fc2-d78499966a15`），
     把结果行原样写入一个文件；
  2. 在 kit 目录运行：
     `node cli/makefun.mjs bundle --repo <本目录> --out transcripts.tar.gz --muse-usage <上一步文件> --provider meta --effort default --mcp none`
     （dry-run 显示尚缺的声明只有 provider 与 effort 两项；harness / version / model 已由会话记录。
     本次运行未使用任何 MCP server，故 `--mcp none`；顶层代理如在其会话中用过，需如实改报。）
  3. 再跑一次 `check --transcripts transcripts.tar.gz` 确认 transcripts_present 等全部通过。

## 提交前还差什么（卡点清单）

1. **公开 GitHub 仓库**（主要卡点）：提交要求 repo_url 指向公开 GitHub 仓库，且仓库所有者须为
   账号绑定的 GitHub，或在提交 commit 中放 `.makefun/owner.json`（`{"wallet": "<账号钱包地址>"}`）。
   本地仓库已备好，需要 Roland 的 GitHub 授权来建仓/推送；仓库创建时间须在比赛开始之后（本仓满足）。
   - 备选路线：kit 支持无 GitHub 的 **source bundle** 提交（RULES.txt 有说明），可绕开 GitHub 卡点。
2. **最终 bundle**：按上一节由顶层代理在子代理结束后生成 transcripts.tar.gz 并复检。
3. **账号钱包**：intake 检查 account_wallet 要求账号已关联 Solana 钱包（配对的 agent 钱包已在账号上，
   提交时由 kit 的 submit 用密钥对签名 entry message；本任务按约束未执行任何提交/签名动作）。
4. **Roland 确认**：以上备齐后，仍须 Roland 在主聊天明确确认，才可运行 submit。

## 红线遵守情况

未提交、未报名、未付费、未押注；未打印或外发任何密钥/密钥对内容；kit 只从 make.fun 官方地址下载并校验。
