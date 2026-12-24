---
name: game-material-master
description: 游戏素材大师操作手册 —— 八个模块的推进顺序、计费边界、验收方式，以及单一工具 game_material 的用法。
---

# 游戏素材大师（game material master）

八个模块共用同一个工具 `game_material`。模块 key：

| key | 模块 | 计费 |
|---|---|---|
| `sprite` | 八方向图生成 | 生图 / 生视频按平台计费，抽帧与合成在本机 |
| `image` | 图片生成 | 按平台计费 |
| `sequence` | 序列帧生成 | 生视频按平台计费，抽帧与合成在本机 |
| `rig` | 骨骼动画生成 | 只有拆件那一步生图花钱，装配 / 骨骼 / 图集全在本机 |
| `iso` | 45° 地图编辑器 | 全本地，一次模型调用都没有 |
| `map` | 俯视地图编辑器（导入素材图） | 全本地，一次模型调用都没有 |
| `music` | 音乐生成编辑 | 谱曲 / 试听本地免费；交远端生成按积分计费 |
| `sfx` | 音效生成 | 火山引擎 Seed-Audio，每次生成真实计费 |

## 起手式

1. `game_material({action:'guide'})` —— 读手册与方法表，确认可用方法名。
2. `game_material({action:'intake', module, id?})` —— 让宿主算出「哪些已经知道、还缺什么、有什么阻塞」，不要自己猜。
3. `game_material({action:'status'})` / `{action:'status', module, id}` —— 看当前阶段与下一步建议。

## 推进动作

- `call`：`game_material({action:'call', method, payload})` 调一个远程方法（方法名与 payload 形状见 `guide` 的 `methods` 主题）。
- `wait`：长任务提交后立刻 `game_material({action:'wait', module, id, timeoutSeconds})`，不要重复提交。
- `upload`：`{action:'upload', module, id, kind, path}` 把本地图片/视频交给某个任务。
- `review` / `approve`：产出一个阶段后打验收标；`reviewMode` 决定自动审核还是每一步人工审核。
- `status`：返回里带下一步建议（`nextActions`），照它走即可。

## 关键约束

- **不要重复提交**：生成类调用由宿主拦重复提交，报「任务已在进行中」时用 `wait` 或 `status`，不要重试。
- **两套地图编辑器全本地**：`iso` 与 `map` 的素材导入、自动连接、绘制、生成、预览、导出都不花钱，也不需要 API Key。地图数据与界面画布出自同一份绘制计划，不存在「预览好看、导出位移」。
- **id 是目录名**：所有 id 只允许字母数字与 `-_.`，不得包含路径分隔符或 `..`。
- **凭据由用户在设置里配置**：`game_material({action:'call', method:'saveConfig', payload:{...}})` 可写配置，但 `hiddenModules`（功能可见性）只能由用户在设置页改。
- **验收链接**：结果里的 `openUrl` 在上游是切到 Web 界面的链接；AGH 没有插件网页半区，把它当作定位信息，改用 `status` + 产物绝对路径验收。
