# Game Material Master（AGH 移植）

上游是一个带网页界面的游戏素材工作台：一个远程服务承载八个模块的控制面，浏览器半区渲染八套编辑器。本包保留**整个控制面**，并把上游唯一的模型工具 `game_material` 原样接到 AGH 工具面。

## 八个模块

| key | 模块 | 依赖 |
|---|---|---|
| `sprite` | 八方向图生成 | 生图 / 生视频后端 |
| `image` | 图片生成 | 生图后端（火山方舟 Seedream / 自定义协议 / ToAPIs） |
| `sequence` | 序列帧生成 | 生视频后端（MiniMax / ToAPIs / 本机 ComfyUI） |
| `rig` | 骨骼动画生成 | 只有拆件生图需要后端，装配 / 骨骼 / 图集全本机 |
| `iso` | 45° 地图编辑器 | 全本机 |
| `map` | 俯视地图编辑器（导入素材图） | 全本机 |
| `music` | 音乐生成编辑 | 谱乐 AI 或本机谱曲（Python + scoremill + FluidSynth） |
| `sfx` | 音效生成 | 火山引擎 Seed-Audio |

## 工具

单一工具 `game_material`，`action` 取 `guide` / `intake` / `call` / `status` / `wait` / `review` / `approve` / `reviewMode` / `upload`。

- `call` 直接调网关方法（方法表由 `action:'guide'` 的 `methods` 主题给出）。
- `status` 返回各模块项目清单、阶段进度与下一步建议。
- `wait` 轮询长任务；生成类调用由宿主拦重复提交。

## 数据与凭据

数据落在 `<AGH_HOME>/game-material-master/` 下（各模块项目 / 任务子目录）。平台凭据由用户通过 `saveConfig` 写入同一目录的 `config.json`，`configView` 返回掩码后的配置。没有配置凭据时，工具返回平台自带的阻塞说明文本，而不是静默失败。

## 上游网页半区

上游的浏览器编辑器、远程服务 RPC 通道与资源 HTTP 路由属于宿主 UI，AGH 不提供对应表面，因此不在此包内；界面上的每个操作都对应本工具的一个 action，能力不丢。
