# WorkLife AI 平台 V2 · 工作空间

算薪专家工作空间的交互演示站：以「启元集团 12 月度算薪」为业务场景，演示从数据采集、规则配置、核算计算、异常核对到审批发放的全流程工作空间界面。

## 预览与访问

- 在线预览（公开）：[https://37pa4pzib0dbij6ck9j.traesite.cn](https://37pw3rrgvtikw2u5qds.traesite.cn/)
- 源码仓库：https://github.com/novsky2026/CDPAI-V2

## 技术栈

| 分类 | 选型 |
| --- | --- |
| 框架 | React 18 |
| 构建 | Vite 5 |
| 样式 | Tailwind CSS 3 + 少量自定义 CSS |
| 图标 | lucide-react + 设计稿导出的 SVG 资源 |
| 字体 | HarmonyOS Sans SC、Poppins（CDN 引入） |

## 目录结构

```
.
├─ index.html                     # HTML 入口
├─ PMO-工作空间-开启右侧栏.jsx      # 主界面实现（单文件组件，约 2700 行）
├─ src/
│  ├─ main.jsx                    # 应用入口，挂载主界面组件
│  └─ index.css                   # 全局样式、滚动条规则、动效关键帧
├─ public/
│  └─ asset/                      # 图标与图片静态资源（/asset/... 直接对外可见）
├─ dist/                          # 生产构建产物
├─ tailwind.config.js
├─ postcss.config.js
└─ vite.config.js
```

## 界面结构

- 一级菜单：首页 / 工作空间 / 工单，带滑动指示条与图标悬停微放大
- 左栏：工作空间切换、专家与会签工单、按工作空间分组的历史对话、空间引导词
- 中栏：专家对话面板，包含消息流、指令输入、知识库与附件入口
- 右栏：可开关的工作流程 / 对话 / 产物 / 浏览器面板，支持标签新增、关闭、拖拽调宽与全屏

## 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 生产构建，输出到 dist/
npm run build

# 本地预览构建产物
npm run preview
```

## 交互说明

- 左右栏开合使用宽度与透明度过渡，收起时中间对话面板回到 12px 外边距
- 右栏标签切换使用滑动指示块，标签新建/关闭有进出场动画
- 滚动条默认隐藏，鼠标悬停容器时才显示，显隐不引起内容抖动
- 删除历史对话、关闭标签等操作带二次确认或离场动画

## 部署

站点为纯静态资源，构建后发布 `dist/` 目录即可。当前线上版本通过静态站点托管发布，访问策略为所有人可见。
