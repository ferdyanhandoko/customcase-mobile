<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — 3D 手机壳设计工具

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**在线演示:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · [Bahasa Indonesia](README.id.md) · **中文（简体）** · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

一款在 3D 模型上设计自定义手机壳的网页应用：在手机壳背面绘制图案、添加图片/文字、选择手机型号和手机壳材质，然后下载设计稿或其 3D 渲染图。

使用 Next.js 16、React 19、TypeScript、Tailwind CSS 4、
Three.js / @react-three/fiber / @react-three/drei 构建。

## 预览

![动画演示：在 Custom Case Studio 中设计霓虹日落主题手机壳](docs/assets/preview.gif)

[观看完整高清演示视频（MP4，9.2 秒）](docs/assets/preview.mp4)

### 截图

**桌面编辑器 — 深色主题**

![桌面编辑器：在 3D 手机壳上展示自定义霓虹日落设计](docs/assets/desktop-editor.png)

**桌面编辑器 — 浅色主题**

![浅色主题下的桌面编辑器及相同的自定义手机壳设计](docs/assets/desktop-editor-light.png)

**移动端编辑器**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="响应式移动端编辑器，带底部导航和 3D 手机壳预览" width="320" />
</p>

## 界面

- **情境式引导**：首次进入会用聚光灯介绍 3D 工作区，之后在使用工具、添加图层或打开导出时会逐步出现简短提示。提示跟随界面语言，并记录在 `localStorage` 中。

编辑器布局参照 Adobe Photoshop 的模式：

- **顶部工具栏**（`src/components/PaintToolbar.tsx`）：所有绘制工具（移动、画笔、喷枪、涂抹、模糊、橡皮擦、填充区域、吸管、直线、矩形、椭圆）、对称、形状模式、画笔大小、不透明度，以及添加图层/图片/文字按钮。
- **绘画图层**（`src/components/LayerPanel.tsx`、`src/lib/paint-engine.ts`）：可从顶部工具栏或图层面板添加任意数量的 Photoshop 风格绘画图层。每个绘画图层都有独立的栅格画布，因此画笔、橡皮擦、填充、形状和对称只作用于所选绘画图层，图层顺序决定它们与图片、文字的叠加效果。绘画图层可选择、重命名、排序、复制、隐藏、锁定或删除（至少保留一个绘画图层）；所选绘画图层被隐藏或锁定时会提示并阻止绘制。
- **直接在 3D 手机壳上编辑图片与文字**（`src/components/TransformGizmo.tsx`、`src/components/PainterOverlay.tsx`、`src/lib/layer-transform.ts`）：点击 **图片**（或 **文字** / 贴纸）后，图层会直接出现在手机壳上，并自动激活 **移动 (V)** 工具。在 3D 手机壳表面：拖动图片可移动，拖动角点可缩放（保持图片宽高比），拖动顶部控制点可旋转。更改会立即同步到 2D 图层与打印区域面板，并保存在撤销/重做历史中；控制手柄不会导出到 3D 渲染 PNG。
- **画布光标**（`src/lib/tool-cursors.ts`）：3D 视口中的光标会变为当前工具图标（热点位于工作端）——适用于画笔、喷枪、涂抹、模糊、橡皮擦、填充区域、吸管和移动工具；形状工具（直线、矩形、椭圆）使用 **十字准星** 光标。通过工具栏或键盘快捷键 V/B/S/U/K/E/F/I/L/R/O 选择时均生效。旋转相机时（右键 / Shift+拖动）光标变为 `grabbing`，松开后恢复。
- **喷枪、涂抹与模糊**（`spray`、`smudge`、`blur`）：喷枪散布柔和的颜料点（画笔越大越密集），涂抹沿拖动方向拉伸已有颜色，模糊柔化画笔下的像素。它们遵循对称、不透明度、画笔大小和摄像头开孔遮罩，绘制到当前绘画图层（隐藏或锁定时会提示并阻止），并支持撤销/重做与 Esc 取消。
- **形状工具**（`line`、`rect`、`ellipse`）：形状绝不会自动放置在中心。用户从手机壳表面的起点拖动以放置并确定尺寸，带有实时预览和跟随光标的 **mm** 尺寸读数。按住 **Shift** 可锁定为正方形 / 圆形或 45° 倍数的直线，按 **Esc** 取消。只点击不拖动不会生成形状，也不会增加历史记录。
- **左侧边栏**：手机型号选择、手机壳材质、机身颜色、贴纸和项目。
- **右侧边栏**：**图层** 面板、**颜色** 面板，然后是 2D 打印区域 + 视图控制。
- **颜色面板**（`src/components/ColorPanel.tsx`）：HSV 颜色选择器，包含饱和度/明度方块和可拖动的色相滑块、HEX & RGB 输入、快速调色板、最近使用的颜色，以及**自定义色库**（保存在 `localStorage`），可将其应用到画笔颜色或手机壳机身颜色。
- **平板（768–1279px）**：左右面板通过标题栏中的抽屉按钮打开。**手机（<768px）**：顶部工具栏保持可见（可横向滚动），面板通过底部导航访问（手机壳、颜色、图层、贴纸、视图）。

## 语言

- 语言选择器位于**标题栏**，为下拉菜单（而非分段按钮）。
- 默认语言：**English**。用户的选择保存在 `localStorage`（`ccs.locale`）中，`<html lang>` 属性跟随当前语言。
- 支持的语言（10 种）：English、Bahasa Indonesia、中文（简体）、日本語、한국어、Español、Français、Deutsch、Português、Русский。
- English/Indonesian 词典位于 `src/lib/i18n/dict-common.ts`、`dict-tools.ts`、`dict-panels.ts`、`dict-scene.ts`；其他语言词典位于 `src/lib/i18n/locales/*.ts`，类型为 `Record<TranslationKey, string>`，因此编译时可保证所有键完整。语言列表配置在 `src/lib/i18n/languages.ts`。

## 运行

```bash
npm install
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000)。

## 3D 手机壳模型

手机壳几何体以毫米为单位通过程序生成（`src/lib/outline.ts`、`src/lib/case-spec.ts`、`src/lib/case-geometry.ts`），然后缩放到场景单位（`1 unit = 35 mm`）。手机壳形状遵循真实保护壳：侧壁 + 圆角边缘、带摄像头开孔的后板、前屏幕唇边、摄像头保护唇边、按键凸起、底部的 USB-C 和扬声器开孔，以及比例为 5:12 且不变形的打印面板。

手机壳内的摄像头模组、屏幕玻璃和手机机身被用作形状和尺寸的参考（而不仅仅是空壳）。手机尺寸参考以下公开资料：

| 应用中的型号         | 参考                               | 尺寸 (mm)             | 来源                                                            |
| -------------------- | ---------------------------------- | --------------------- | --------------------------------------------------------------- |
| iPhone 15 Pro        | Apple iPhone 15 Pro                | 70.6 × 146.61 × 8.25  | Apple Accessory Design Guidelines（尺寸图，经 Xem Studio 引用） |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max            | 76.73 × 159.86 × 8.25 | 同上                                                            |
| iPhone 15            | Apple iPhone 15                    | 71.63 × 147.64 × 7.81 | 同上                                                            |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra           | 79.0 × 162.3 × 8.6    | Samsung 官方规格；圆角半径 ≈ 6 mm；摄像头布局根据官方渲染图测量 |
| Pixel 8 Pro          | Google Pixel 8 Pro                 | 76.5 × 162.6 × 8.8    | Google Store 规格；护目镜与镜头根据官方渲染图测量               |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5（折叠状态） | 67.1 × 154.9 × 13.4   | Samsung 官方规格；摄像头布局根据官方渲染图估算                  |
| Xiaomi 14            | Xiaomi 14                          | 71.5 × 152.8 × 8.2    | Xiaomi 官方规格；摄像头布局根据官方渲染图估算                   |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                    | 75.3 × 161.4 × 9.2    | Xiaomi 官方规格；摄像头布局根据官方渲染图估算                   |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G               | 74.24 × 161.15 × 7.98 | Xiaomi 官方规格；摄像头布局根据官方渲染图估算                   |
| Galaxy S24           | Samsung Galaxy S24                 | 70.6 × 147.0 × 7.6    | Samsung 官方规格；摄像头布局根据官方渲染图估算                  |
| Galaxy A55           | Samsung Galaxy A55                 | 77.4 × 161.1 × 8.2    | Samsung 官方规格；摄像头布局根据官方渲染图估算                  |

注：未在官方尺寸图中公布的摄像头位置（Pixel 8 Pro、Galaxy Z Fold5、Xiaomi 14、Xiaomi 14 Ultra、Redmi Note 13 Pro 5G、Galaxy S24、Galaxy A55，以及 S24 Ultra 的部分布局）是根据官方渲染图测量的估算值，并非厂商官方数据。

## 脚本

```bash
npm run dev    # 开发服务器
npm run build  # 生产构建
npm run start  # 运行构建产物
npm run lint   # eslint
npm run typecheck # 类型检查（首先生成 Next.js 路由类型）
```

## 贡献

欢迎贡献！请阅读 [`CONTRIBUTING.md`](CONTRIBUTING.md) 了解环境设置、编码规范、翻译规则和 Pull Request 检查清单。

## 许可证

本项目采用 [Apache License 2.0](LICENSE) 许可。完整文本请参阅
[`LICENSE`](LICENSE) 文件。

版权所有 © 2026 ferdyanhandoko。

### 免责声明

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
