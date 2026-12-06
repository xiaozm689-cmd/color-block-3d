# 3D 彩色积木滑动消除

将原始单文件 HTML 游戏按职责拆分为独立文件。游戏关卡数据、3D 棋盘和积木模型、逐格碰撞移动、出口消除、倒计时及粒子效果均保留原源码中的实现逻辑。

## 项目结构

```text
color-block-3d/
├── index.html
├── package.json
├── vite.config.js
├── styles/
│   └── main.css
└── src/
    ├── main.js
    ├── config/
    │   └── levels.js
    ├── scene/
    │   ├── Scene.js
    │   └── Board.js
    ├── game/
    │   ├── Game.js
    │   └── Collision.js
    ├── effects/
    │   └── Particles.js
    └── ui/
        └── HUD.js
```

## 依赖与运行

Three.js 使用原源码说明的 r128（npm 版本 0.128.0）。本地开发需要 Node.js 18 或更高版本：

```bash
npm install
npm run dev
```

## 构建

```bash
npm run build
npm run preview
```

GitHub Actions 会在推送到 main 分支后自动构建并部署 GitHub Pages。
