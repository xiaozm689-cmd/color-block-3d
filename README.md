# 3D 彩色积木滑动消除

基于 Vite + Three.js 的独立项目。HTML 仅保留页面结构，游戏逻辑、场景、关卡、UI、特效均拆分在 `src/`。

## 运行
需要 Node.js 18 或更高版本：

```bash
npm install
npm run dev
```

## 构建
```bash
npm run build
npm run preview
```

## 操作
- 单指/鼠标拖动积木，按网格移动。
- 对应颜色积木移动到相同颜色出口即可消除。
- 重置按钮重新开始当前关卡；通关后进入下一关。
