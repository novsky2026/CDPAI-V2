# CDP AI 平台 V2 · 启元算薪工作空间

算薪专家工作空间的交互演示站：以「启元集团 12 月度算薪」为业务场景，演示从数据采集、规则配置、核算计算、异常核对到审批发放的全流程工作空间界面。

## 预览与访问

- 在线预览（公开）：[https://37pw3rrgvtikw2u5qds.traesite.cn](https://37pw3rrgvtikw2u5qds.traesite.cn/)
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
- 右栏：可开关的工作流程 / 对话 / 产物 / 浏览器面板，支持标签新增、关闭、拖拽换位
- 支持新窗口打开右侧面板（PostMessage + w.closed 双保险）、顶栏按钮溢出自适应、对话面板专家专属欢迎语与停止生成

## 开发

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 产物输出到 dist/
```

## 部署

静态站点构建产物可直接发布到任意静态托管（Vercel / Netlify / Cloudflare Pages），已部署至 TraeSite：
- 公开访问：https://37pw3rrgvtikw2u5qds.traesite.cn