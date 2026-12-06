# 3D 彩色积木滑动消除

本项目按用户在 2026-12-06 提供的原始单文件 HTML 源码整理为独立文件结构。游戏场景、积木模型、关卡布局、出口匹配、逐格碰撞、倒计时和粒子效果均保留原始实现。

## 项目结构

- `index.html`：页面结构和入口
- `styles/main.css`：从原始源码提取的页面样式
- `src/main.js`：从原始源码提取的 Three.js 游戏逻辑
- `src/config/levels.js`：原始 COLORS 和 LEVELS 配置
- `package.json`：Three.js r128 与 Vite 依赖

## 本地运行

```sh
npm install
npm run dev
```

构建：`npm run build`
