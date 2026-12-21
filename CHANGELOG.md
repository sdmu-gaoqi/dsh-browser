# 变更记录

## 0.0.5

- 面板书签带右侧新增「缩小到工作台」图标按钮：缩小后回到工作台，并在工作台左下角显示一个带内嵌网页的迷你书签窗口。
- 迷你窗口复用同一个常驻 `<webview>`：缩小后网页直接显示在工作台左下角，滚动位置、表单内容和播放进度保留；点击左侧「书签导航」把同一个网页移回书签导航面板。
- 缩小状态在当前窗口会话内保留；窗口内没有打开网页时显示提示，点击左侧「书签导航」回到面板选择书签。
- 迷你书签窗口支持拖动标题栏移动，并可从右侧、底部边缘或右下角拖动调整大小；尺寸与位置会在本机保留，窗口缩小时自动约束在可视区域内。
- 迷你窗口改为沉浸式无标题栏：网页铺满整个窗口，只在顶部叠加透明拖动手柄，不再显示页面标题栏或悬浮按钮；最小可缩到 96×64，四边和右下角均可拖动调整大小。

## 0.0.4

- 去掉页面内注入的 Eruda：不再往网页里塞控制台和悬浮入口按钮，站点看到的是干净的浏览器环境。`client.js` 从 551KB 降到 61KB，每次开页面少跑一份 550KB 的脚本。
- 删掉只为它服务的 `tools/inline-eruda.mjs`，README 与 `docs/DETAIL*.md` 的相关说明同步更新。

## 0.0.3

- 修复：`client.js` 里 `__ModuleLoader__.load({ id })` 写成了不存在的 `dsh-browser`。宿主侧按包名 `@wagq/dsh-browser` 去导入这个 bundle，找不到注册过的 id 就报 `loaded without registering`，于是 Host 半侧明明 `active`，左侧却没有「书签导航」入口。现在 id 与包名一致。

## 0.0.2

- 修复：`cordis.patch.yml` 里的模块名写成了未加作用域的 `dsh-browser`，必须靠本机手工建的 `node_modules/dsh-browser` 目录联接才能解析。这会让插件元信息读取报 `icon.svg: icon must remain inside its package directory`，干净机器上更是直接解析不到模块。现在改用真实包名 `@wagq/dsh-browser`。
- `package.json` 补导出 `./package.json`，包根标识读取元信息时可以走清单分支（`name`/`description` 回退与清单 `icon` 都可用）。
- `tools/patch-guest-session.mjs` 不再写死 `D:\DeepSeek Harness\resources\app.asar`：按 `--archive` → `DSH_APP_ASAR` → 当前安装目录 → 常见安装位置依次探测，新增 `path` 子命令打印探测结果。
- `tools/commit-guest-session.cmd` 不再写死归档路径与 Node 路径，直接交给上面的探测逻辑。
- README 改为面向使用者：删掉本地开发、目录联接、`app.asar` 补丁等开发内容，只保留安装、用法、功能与限制。

## 0.0.1

- 首个版本：书签带 + 内嵌浏览器面板，每个书签独立桌面/移动端 UA。
