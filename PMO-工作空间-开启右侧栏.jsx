import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  GitBranch,
  Lightbulb,
  Link2,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Package,
  Paperclip,
  PanelRight,
  Plus,
  RotateCcw,
  Search,
  Send,
  MessageSquare,
  Sparkles,
  Square,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';

const ASSET_ROOT = '/asset';

const primaryNavData = [
  { id: 'home', label: '首页', icon: 'svg_780d5d89.svg' },
  { id: 'workspace', label: '工作空间', icon: 'svg_ae39c5fa.svg' },
  { id: 'tasks', label: '工单', icon: 'svg_c335d528.svg' },
];

const allRightTabs = [
  { id: 'workflow', label: '工作流程' },
  { id: 'chat', label: '对话' },
  { id: 'artifact', label: '产物' },
  { id: 'browser', label: '浏览器' },
];
const allRightTabsMap = Object.fromEntries(allRightTabs.map((t) => [t.id, t]));

// 面板 grow 总基准为 10；三栏默认 2.5:5:2.5（中间面板 5，左右各 2.5），两栏默认 6:4
const GROW = {
  total: 10,
  side: 2.5,    // 三栏左右侧栏
  middle: 5,    // 三栏中间面板
  twoMain: 6,   // 两栏主面板（对话）
  twoSide: 4,   // 两栏侧栏
  min: 1.5,     // 分隔条拖拽最小 grow
};

/**
 * 根据 panelOrder 中各面板位置，计算 sectionGrow / secondRightGrow 的默认值。
 * 三栏：中间位置（index=1）面板 grow=5，左右=2.5
 * 两栏：对话面板 grow=6，侧栏=4
 * 未知面板一律按「侧栏」默认值处理。
 */
function computeDefaultGrows(panelOrder) {
  const len = panelOrder.length;
  const sectionIdx = panelOrder.indexOf('section');
  const secondIdx = panelOrder.indexOf('second');
  let sectionGrow = 0, secondRightGrow = 0;
  if (len === 3) {
    sectionGrow = sectionIdx === 1 ? GROW.middle : GROW.side;
    secondRightGrow = secondIdx === 1 ? GROW.middle : GROW.side;
  } else if (len === 2) {
    // section 永远占主栏 6，侧栏面板（first 或 second）占 4
    sectionGrow = GROW.twoMain;
    if (secondIdx !== -1) secondRightGrow = GROW.twoSide;
    // 没有 second 时 secondRightGrow=0，first 用 total-sectionGrow-0=4（与渲染口径一致）
  } else {
    sectionGrow = GROW.twoMain;
  }
  return { sectionGrow, secondRightGrow };
}

const initialAssistantText = `你好，我是算薪专家。当前你在「启元算薪项目」空间工作，我已就绪。\n\n能做什么？\n流程贯通：按既定 5 个环节推进本月算薪，进度可见、可回溯，不需要人工在环节之间交接\n结果解释：对每笔结果说明构成（应发、代扣、实发）以及取数来源\n异常定位：找出差异和漏项，并判断问题出在数据层面还是规则层面\n处理标准一致：同一套规则全程执行，避免更换处理人员造成标准不一致\n\n当前状态：启元 12 月月度算薪・第 5 环节「算薪结果」`;

const expertData = [
  {
    id: 'knowledge',
    name: '知识沉淀',
    description: '判断是否值得沉淀',
    badge: '会签工单',
    avatar: '149d6d45f64b905ce9d094be23d5d05b.png',
    welcomeText: '你好，我是知识沉淀专家。我会协助你判断项目经验是否值得沉淀，并整理为可复用、可检索的组织知识。\n\n当前空间：启元算薪项目。',
  },
  {
    id: 'payroll',
    name: '算薪专家',
    description: '项目上线',
    badge: '会签工单',
    avatar: '9cbe2929a9e90af6f9660969d68a8ef4.png',
    welcomeText: initialAssistantText,
  },
];

const getExpertWelcome = (expertId) => expertData.find((e) => e.id === expertId)?.welcomeText ?? initialAssistantText;

const historyData = [
  { id: 1, title: '技术支持 · TK-20260325-0007' },
  { id: 2, title: '试用期间能请病假吗？' },
  { id: 3, title: '算薪核对 · TK-20261117-0009' },
  { id: 4, title: '上海社保基数咨询（建单）' },
];

// 各工作空间对应的历史对话
const historyByWorkspace = {
  启元集团: historyData,
  丹纳赫: [
    { id: 11, title: '月度考勤口径确认 · 丹纳赫' },
    { id: 12, title: '外派补贴是否计入社保基数？' },
    { id: 13, title: '2026Q4 调薪批次核对' },
  ],
};

const promptData = [
  '基于共享的实施蓝图，帮我整理配置要点',
  '当前空间我能查哪些知识源？',
];

// 各工作空间对应的引导词
const promptByWorkspace = {
  启元集团: promptData,
  丹纳赫: [
    '丹纳赫本月考勤与薪资口径有哪些差异？',
    '外派补贴是否计入社保基数？',
    '调薪批次如何回溯到历史月份？',
  ],
};

const workflowData = [
  {
    id: 1,
    title: '数据采集',
    description: '收集员工考勤、薪资档位、补贴项',
    status: 'finished',
    owner: '李静',
    ownerInitial: '静',
    timeRange: '12-01 ~ 12-03',
    outputs: [
      {
        id: 'o1',
        name: '12月考勤数据.xlsx',
        type: 'sheet',
        versions: [
          { id: 'o1-v2', label: 'v2 · 已审批', time: '12-03 14:20', size: '1.2 MB', current: true },
          { id: 'o1-v1', label: 'v1 · 草稿', time: '12-02 09:15', size: '1.1 MB' },
        ],
      },
      {
        id: 'o2',
        name: '员工薪资档位表.pdf',
        type: 'pdf',
        versions: [{ id: 'o2-v1', label: 'v1', time: '12-03 11:02', size: '820 KB', current: true }],
      },
    ],
  },
  {
    id: 2,
    title: '规则配置',
    description: '个税、社保、公积金规则核对',
    status: 'finished',
    owner: '王工',
    ownerInitial: '工',
    timeRange: '12-04 ~ 12-05',
    outputs: [
      {
        id: 'o3',
        name: '个税规则说明.docx',
        type: 'doc',
        versions: [
          { id: 'o3-v3', label: 'v3 · 生效版', time: '12-05 17:48', size: '240 KB', current: true },
          { id: 'o3-v2', label: 'v2', time: '12-05 10:20', size: '228 KB' },
          { id: 'o3-v1', label: 'v1 · 初稿', time: '12-04 15:00', size: '210 KB' },
        ],
      },
      {
        id: 'o4',
        name: '社保公积金对照表.pdf',
        type: 'pdf',
        versions: [{ id: 'o4-v1', label: 'v1', time: '12-05 16:10', size: '1.6 MB', current: true }],
      },
    ],
  },
  {
    id: 3,
    title: '核算计算',
    description: '应发、代扣、实发三栏核算',
    status: 'progress',
    owner: '张磊',
    ownerInitial: '磊',
    timeRange: '12-06 ~ 12-09（进行中）',
    outputs: [
      {
        id: 'o5',
        name: '12月算薪结果.xlsx',
        type: 'sheet',
        versions: [{ id: 'o5-v1', label: 'v1 · 草稿', time: '12-08 11:30', size: '2.4 MB', current: true }],
      },
    ],
  },
  {
    id: 4,
    title: '异常核对',
    description: '差异项、漏项、规则异常定位',
    status: 'waiting',
    owner: '待分配',
    ownerInitial: '?',
    timeRange: '12-10 ~ 12-11（待开始）',
    outputs: [],
  },
  {
    id: 5,
    title: '审批发放',
    description: '主管审批 → 银行发放 → 发放回执',
    status: 'waiting',
    owner: '待分配',
    ownerInitial: '?',
    timeRange: '12-12 ~ 12-15（待开始）',
    outputs: [],
  },
];

const artifactData = [
  { id: 1, name: '启元12月算薪结果.xlsx', meta: '更新于 12-11 14:32 · 2.4 MB', type: 'sheet' },
  { id: 2, name: '个人所得税明细.pdf', meta: '更新于 12-11 14:30 · 1.8 MB', type: 'pdf' },
  { id: 3, name: '算薪异常清单.xlsx', meta: '更新于 12-11 14:28 · 860 KB', type: 'sheet' },
];

const workspaceData = ['启元集团', '丹纳赫'];

// MasterGo 功能入口（section 2）
const actionItems = [
  { id: 'new-task', label: '新建任务', variant: 'primary' },
  { id: 'expert', label: '专家', variant: 'default' },
  { id: 'skill', label: '技能', variant: 'default' },
  { id: 'connector', label: '连接器', variant: 'default' },
  { id: 'discover', label: '发现', variant: 'default' },
];
const projectData = ['12月度算薪', '11月度算薪', '10月度算薪'];
const commandData = [
  { command: '/蓝图匹配', description: '基于实施蓝图匹配配置与知识' },
  { command: '/结果解释', description: '解释应发、代扣与实发构成' },
  { command: '/异常定位', description: '检查数据差异、漏项与规则异常' },
];

const createInitialMessages = () => [
  { id: 'welcome', role: 'assistant', content: initialAssistantText, expertId: 'payroll' },
  { id: 'initial-question', role: 'user', content: 'Tim wang 12月月度工资是多少，个人所得税是多少？', expertId: 'payroll' },
];

const createNewConversation = () => [];

function DesignIcon({ name, className = 'h-6 w-6', alt = '' }) {
  return <img src={`${ASSET_ROOT}/icons/${name}`} className={className} alt={alt} draggable="false" />;
}

function IconButton({ label, icon, onClick, active = false, className = '', children }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`icon-button group ${active ? 'bg-[#F0F5FF] text-primary' : ''} ${className}`}
    >
      {typeof icon === 'string' ? (
        <DesignIcon name={icon} className="h-[18px] w-[18px]" />
      ) : icon ? (
        icon
      ) : (
        children
      )}
      <span className="pointer-events-none absolute left-1/2 top-full z-[90] mt-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-black/[0.88] px-2 py-1 text-xs leading-[18px] text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
        {label}
      </span>
    </button>
  );
}

function PrimaryNavigation({ activeNav, onChange, onAvatarClick }) {
  return (
    <nav
      aria-label="一级菜单"
      className="flex w-16 shrink-0 flex-col items-center self-stretch rounded-xl bg-white/60 p-2 sm:w-20 sm:p-4"
    >
      <DesignIcon name="svg_d4ca8a86.svg" className="h-10 w-10 shrink-0 sm:h-12 sm:w-12" alt="CDP AI" />
      <div className="relative flex flex-1 flex-col justify-start gap-6 py-6 [--nav-stride:72px] sm:gap-8 sm:py-8 sm:[--nav-stride:80px]">
        {/* 滑动指示器：随选中项上下移动 */}
        {primaryNavData.findIndex((item) => item.id === activeNav) >= 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-6 h-12 w-12 rounded-lg bg-white shadow-nav transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:top-8"
            style={{
              transform: `translate(-50%, calc(var(--nav-stride) * ${primaryNavData.findIndex((item) => item.id === activeNav)}))`,
            }}
          />
        )}
        {primaryNavData.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-current={activeNav === item.id ? 'page' : undefined}
            onClick={() => onChange(item)}
            className={`group relative z-10 flex h-12 w-12 items-center justify-center rounded-lg transition-colors duration-200 ${
              activeNav === item.id ? '' : 'hover:bg-white/70'
            }`}
          >
            <DesignIcon
              name={item.icon}
              className="h-8 w-8 transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.08]"
            />
            <span className="pointer-events-none absolute left-full z-[70] ml-3 whitespace-nowrap rounded-md bg-black/[0.88] px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
              {item.label}
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        aria-label="打开个人中心"
        onClick={onAvatarClick}
        className="h-10 w-10 shrink-0 overflow-hidden rounded-xl ring-primary/20 transition hover:ring-4 sm:h-12 sm:w-12"
      >
        <img src={`${ASSET_ROOT}/images/afcc24fa133b5f79c100d7376d34aab9.jpg`} alt="用户头像" className="h-full w-full object-cover" />
      </button>
    </nav>
  );
}

function SecondarySidebar({
  activeExpert,
  activeHistory,
  workspace,
  openMenu,
  onWorkspaceToggle,
  onWorkspaceChange,
  onExpertChange,
  onHistoryChange,
  onNewTask,
  showToast,
}) {
  // Section 3 / 4 可收起展开
  const [wsCollapsed, setWsCollapsed] = useState(false);
  const [histCollapsed, setHistCollapsed] = useState(false);
  // 子栏目高度过渡期间隐藏滚动条，避免收起/展开瞬间闪出滚动条
  const [listAnimating, setListAnimating] = useState(false);
  useEffect(() => {
    setListAnimating(true);
    const timer = setTimeout(() => setListAnimating(false), 320);
    return () => clearTimeout(timer);
  }, [wsCollapsed, histCollapsed]);
  // 历史对话删除的二次确认（弹窗）
  const [confirmDeleteItem, setConfirmDeleteItem] = useState(null);
  const [historyItems, setHistoryItems] = useState(() => historyByWorkspace[workspace] ?? []);

  // 切换工作空间时同步切换历史对话
  useEffect(() => {
    setHistoryItems(historyByWorkspace[workspace] ?? []);
    setConfirmDeleteItem(null);
  }, [workspace]);

  const actionIcon = {
    'new-task': Sparkles,
    expert: Bot,
    skill: Lightbulb,
    connector: Link2,
    discover: Compass,
  };

  return (
    <aside
      aria-label="二级菜单"
      className="fixed bottom-2 left-[76px] top-2 z-50 flex w-[min(260px,calc(100vw-92px))] animate-slide-in flex-col gap-0 overflow-visible rounded-r-[20px] bg-canvas/95 shadow-panel backdrop-blur-xl md:static md:z-auto md:w-[260px] md:shrink-0 md:animate-none md:bg-transparent md:shadow-none"
    >
      {/* [Section 0] 顶部标题栏 */}
      <div className="flex h-[70px] shrink-0 items-center gap-2 px-[13px]">
        <DesignIcon name="svg_ae39c5fa.svg" className="h-5 w-5 shrink-0" />
        <span className="text-sm font-bold leading-[22px] text-[#1B2559]">工作空间</span>
      </div>

      {/* [Section 1] 分隔线 */}
      <div className="mx-5 h-px shrink-0 bg-[#E9EDF7]" />

      {/* [Section 2] 功能入口 5 项 */}
      <div className="flex shrink-0 flex-col gap-2 px-2 py-3">
        {actionItems.map((item) => {
          const Icon = actionIcon[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'new-task') onNewTask?.();
                else showToast(`${item.label}（演示）`);
              }}
              className="flex h-[30px] w-full items-center gap-[9px] rounded-lg px-2 text-left text-[#333333] transition-colors hover:bg-[rgba(255,255,255,0.6)]"
            >
              <Icon className="h-4 w-4 shrink-0 text-[#333333]" />
              <span className="text-sm leading-[22px]">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* [Section 3] 工作空间列表 */}
      <div className="flex shrink-0 flex-col px-2">
        <button
          type="button"
          onClick={() => setWsCollapsed((v) => !v)}
          className="flex h-[46px] w-full items-center gap-2 px-2 py-3 text-left"
        >
          <span className="flex-1 text-sm leading-[22px] text-[rgba(113,128,150,0.5)]">
            工作空间（{workspaceData.length}）
          </span>
          <ChevronDown
            className={`h-3 w-3 shrink-0 text-[rgba(113,128,150,0.5)] transition-transform ${wsCollapsed ? '-rotate-90' : ''}`}
          />
        </button>
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            wsCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
          }`}
        >
          <div className={`min-h-0 overflow-hidden ${wsCollapsed ? 'pointer-events-none' : ''}`}>
            <div className="relative flex flex-col gap-2 pb-1">
              {/* 滑动指示器：随选中项上下移动，未选中任何工作空间时不显示 */}
              {workspaceData.indexOf(workspace) >= 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 rounded-lg bg-[#002FA7] transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ top: workspaceData.indexOf(workspace) * 48, height: 40 }}
                />
              )}
              {workspaceData.map((item, index) => {
                const isActive = workspace === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      onWorkspaceChange(item);
                    }}
                    style={{
                      transitionDelay: wsCollapsed
                        ? `${(workspaceData.length - 1 - index) * 30}ms`
                        : `${index * 30}ms`,
                    }}
                    className={`relative z-10 flex h-[40px] w-full items-center gap-[9px] rounded-lg px-2 text-left transition-[color,background-color,opacity,transform] duration-200 ${
                      wsCollapsed ? '-translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
                    } ${isActive ? 'text-white' : 'text-[#333333] hover:bg-[rgba(255,255,255,0.6)]'}`}
                  >
                    <span className="text-sm leading-[22px]">{item}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* [Section 4] 历史对话 */}
      <div className="flex min-h-0 flex-1 flex-col px-2">
        <button
          type="button"
          onClick={() => setHistCollapsed((v) => !v)}
          className="flex h-[46px] w-full items-center gap-2 px-2 py-3 text-left"
        >
          <span className="flex-1 text-sm leading-[22px] text-[rgba(113,128,150,0.5)]">
            历史对话（{historyItems.length}）
          </span>
          <ChevronDown
            className={`h-3 w-3 shrink-0 text-[rgba(113,128,150,0.5)] transition-transform ${histCollapsed ? '-rotate-90' : ''}`}
          />
        </button>
        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            histCollapsed ? 'min-h-0 grid-rows-[0fr] opacity-0' : 'min-h-0 flex-1 grid-rows-[1fr] opacity-100'
          }`}
        >
          <div className={`min-h-0 overflow-hidden ${histCollapsed ? 'pointer-events-none' : ''}`}>
            <div className={`soft-scrollbar flex h-full flex-col gap-1 pb-3 ${listAnimating ? 'overflow-hidden' : 'overflow-y-auto'}`}>
              {historyItems.map((item, index) => (
                <div
                  key={item.id}
                  style={{
                    transitionDelay: histCollapsed
                      ? `${(historyItems.length - 1 - index) * 30}ms`
                      : `${index * 30}ms`,
                  }}
                  className={`group relative transition-[opacity,transform] duration-200 ${
                    histCollapsed ? '-translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onHistoryChange(item)}
                    aria-current={activeHistory === item.id ? 'page' : undefined}
                    title={item.title}
                    className={`flex h-[30px] w-full items-center gap-2 rounded-lg px-2 pr-7 text-left transition-colors ${
                      activeHistory === item.id
                        ? 'bg-white text-[#1B2559]'
                        : 'text-[#718096] hover:bg-[rgba(255,255,255,0.6)] hover:text-[#333333]'
                    }`}
                  >
                    <span className="truncate text-sm leading-[22px]">{item.title}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="删除历史对话"
                    onClick={(event) => {
                      event.stopPropagation();
                      setConfirmDeleteItem(item);
                    }}
                    className="absolute right-1 top-1/2 flex h-[22px] w-[22px] -translate-y-1/2 items-center justify-center rounded-md text-[#718096] opacity-0 transition-opacity hover:bg-black/[0.06] group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {confirmDeleteItem && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px]"
            onClick={() => setConfirmDeleteItem(null)}
          />
          <div className="animate-fade-up relative w-full max-w-[320px] rounded-xl bg-white p-4 shadow-panel">
            <h3 className="text-sm font-semibold leading-[22px] text-[#1B2559]">删除历史对话</h3>
            <p className="mt-1.5 break-words text-xs leading-[18px] text-[#718096]">
              「{confirmDeleteItem.title}」删除后不可恢复，确认删除吗？
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteItem(null)}
                className="rounded-lg bg-[#F8F8F8] px-3 py-1.5 text-xs font-medium leading-[18px] text-[#41475E] transition-colors hover:bg-black/[0.06]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  setHistoryItems((list) => list.filter((row) => row.id !== confirmDeleteItem.id));
                  showToast(`已删除：${confirmDeleteItem.title}`);
                  setConfirmDeleteItem(null);
                }}
                className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-medium leading-[18px] text-white transition-colors hover:bg-red-600"
              >
                删除
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </aside>
  );
}

function ChatMessage({ message }) {
  // 头像优先级：消息自带 expertId → 对应专家头像；没有 expertId 永远用默认配图（不受当前 composer 专家影响）
  const avatar = message.expertId
    ? expertData.find((e) => e.id === message.expertId)?.avatar ?? 'default-avatar.png'
    : 'default-avatar.png';

  if (message.role === 'user') {
    return (
      <div className="animate-fade-up pl-10 text-right text-sm leading-[22px] text-ink sm:pl-20">
        {message.content}
      </div>
    );
  }

  return (
    <article className="flex animate-fade-up items-start gap-3 sm:gap-5">
      <img
        src={`${ASSET_ROOT}/images/${avatar}`}
        alt="AI Avatar"
        className="h-10 w-10 shrink-0 rounded-full object-cover"
      />
      <div className="min-w-0 flex-1 rounded-xl rounded-tl-[4px] bg-[#F8F8F8] p-4 sm:p-[22px]">
        <p className="whitespace-pre-line break-words text-sm leading-[22px] text-ink">{message.content}</p>
      </div>
    </article>
  );
}

function TypingMessage({ expertAvatar }) {
  const avatar = expertAvatar ?? 'default-avatar.png';
  return (
    <div className="flex animate-fade-up items-start gap-3 sm:gap-5" aria-label="AI 正在生成回复">
      <img
        src={`${ASSET_ROOT}/images/${avatar}`}
        alt=""
        className="h-10 w-10 rounded-full"
      />
      <div className="flex h-[58px] items-center gap-1.5 rounded-xl rounded-tl-[4px] bg-[#F8F8F8] px-[22px]">
        {[0, 1, 2].map((dot) => (
          <span key={dot} className="h-1.5 w-1.5 animate-blink rounded-full bg-primary" style={{ animationDelay: `${dot * 140}ms` }} />
        ))}
      </div>
    </div>
  );
}

function ChatComposer({
  input,
  setInput,
  attachment,
  setAttachment,
  blueprintEnabled,
  setBlueprintEnabled,
  isTyping,
  onSend,
  onStop,
  showToast,
  prompts = [],
  selectedExpert,
  onSelectedExpertChange,
  onExpertSelect,
}) {
  const textareaRef = useRef(null);
  const fileRef = useRef(null);
  const composerRef = useRef(null);
  const promptsRef = useRef(null);
  const marqueeRef = useRef(null);
  const marqueeDirRef = useRef(1);
  const [slashOpen, setSlashOpen] = useState(false);
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [expertSubOpen, setExpertSubOpen] = useState(false);
  const [knowledgeMenuOpen, setKnowledgeMenuOpen] = useState(false);
  const [selectedKnowledge, setSelectedKnowledge] = useState([]);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [selectedModel, setSelectedModel] = useState('标准');
  const [skillSubOpen, setSkillSubOpen] = useState(false);

  // 引导词溢出时，hover 自动来回滚动（不显示滚动条）
  const startMarquee = () => {
    const el = promptsRef.current;
    if (!el || el.scrollWidth - el.clientWidth <= 0) return;
    window.cancelAnimationFrame(marqueeRef.current);
    const step = () => {
      const node = promptsRef.current;
      if (!node) return;
      const limit = node.scrollWidth - node.clientWidth;
      if (limit <= 0) {
        marqueeRef.current = null;
        return;
      }
      node.scrollLeft += marqueeDirRef.current * 0.6;
      if (node.scrollLeft >= limit) marqueeDirRef.current = -1;
      else if (node.scrollLeft <= 0) marqueeDirRef.current = 1;
      marqueeRef.current = window.requestAnimationFrame(step);
    };
    marqueeRef.current = window.requestAnimationFrame(step);
  };

  const stopMarquee = () => {
    window.cancelAnimationFrame(marqueeRef.current);
    marqueeRef.current = null;
    marqueeDirRef.current = 1;
    // 移开鼠标后快速滑回最左侧
    const el = promptsRef.current;
    if (el && el.scrollLeft > 0) el.scrollTo({ left: 0, behavior: 'smooth' });
  };

  useEffect(() => () => window.cancelAnimationFrame(marqueeRef.current), []);

  const knowledgeOptions = [
    { id: 'hr', label: 'HR知识库' },
    { id: 'social', label: '社保公积金知识库' },
  ];

  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 112)}px`;
  };

  useEffect(resizeTextarea, [input]);

  // 点击外部关闭弹出菜单
  useEffect(() => {
    if (!attachmentMenuOpen && !knowledgeMenuOpen && !modelMenuOpen) return;
    const handleClickOutside = (event) => {
      if (composerRef.current && !composerRef.current.contains(event.target)) {
        setAttachmentMenuOpen(false);
        setExpertSubOpen(false);
        setSkillSubOpen(false);
        setKnowledgeMenuOpen(false);
        setModelMenuOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        setAttachmentMenuOpen(false);
        setExpertSubOpen(false);
        setSkillSubOpen(false);
        setKnowledgeMenuOpen(false);
        setModelMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [attachmentMenuOpen, knowledgeMenuOpen, modelMenuOpen]);

  const applyPrompt = (prompt) => {
    setInput(prompt);
    setSlashOpen(false);
    textareaRef.current?.focus();
  };

  const handleInput = (event) => {
    const value = event.target.value;
    setInput(value);
    setSlashOpen(value.startsWith('/') && !value.includes('\n'));
  };

  const submit = (event) => {
    event?.preventDefault();
    if ((!input.trim() && !attachment) || isTyping) return;
    onSend(input.trim());
    setSlashOpen(false);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  return (
    <div ref={composerRef} className="relative mx-auto w-full max-w-[1200px] rounded-xl border border-primary/20 bg-white p-3 shadow-composer">
      <div className="mb-3 flex items-center gap-2">
        <span className="shrink-0 text-xs leading-[18px] text-black/[0.88]">本空间引导词：</span>
        <div
          className="relative min-w-0 flex-1 overflow-hidden"
          onMouseEnter={startMarquee}
          onMouseLeave={stopMarquee}
        >
          <div ref={promptsRef} className="no-scrollbar flex items-center gap-2 overflow-x-auto">
            {prompts.map((prompt, index) => (
              <button
                key={`${prompt}-${index}`}
                type="button"
                onClick={() => applyPrompt(prompt)}
                className="shrink-0 rounded bg-black/[0.02] px-2 py-px text-xs leading-[18px] text-primary transition-colors hover:bg-primary/[0.08]"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {slashOpen && (
        <div className="absolute bottom-[76px] left-3 right-3 z-30 animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-2 shadow-panel">
          <p className="px-3 pb-2 pt-1 text-xs text-muted">创建和收藏指令</p>
          {commandData.map((item) => (
            <button
              key={item.command}
              type="button"
              onClick={() => applyPrompt(`${item.command} `)}
              className="flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-[#F0F5FF]"
            >
              <span className="text-sm font-medium text-primary">{item.command}</span>
              <span className="mt-0.5 text-xs text-muted">{item.description}</span>
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submit}>
        <label htmlFor="chat-input" className="sr-only">向算薪专家提问</label>
        <textarea
          id="chat-input"
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={handleInput}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="使用“/”创建和收藏指令"
          className="soft-scrollbar block max-h-28 min-h-[48px] w-full resize-none bg-transparent px-2 py-1 text-sm leading-[21px] text-ink placeholder:text-[#999] focus:outline-none sm:px-4"
        />
        {attachment && (
          <div className="mx-2 mb-2 flex w-fit max-w-full items-center gap-2 rounded-lg bg-[#F0F5FF] px-2.5 py-1.5 text-xs text-primary sm:mx-4">
            <Paperclip className="h-3.5 w-3.5 shrink-0" />
            <span className="max-w-[220px] truncate">{attachment}</span>
            <button type="button" aria-label="移除附件" onClick={() => setAttachment(null)} className="rounded-full p-0.5 hover:bg-primary/10">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              className="hidden"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  setAttachment(file.name);
                  showToast(`已添加附件：${file.name}`);
                }
                event.target.value = '';
              }}
            />
            <div className="relative">
              <button
                type="button"
                aria-label="添加附件"
                aria-expanded={attachmentMenuOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  setAttachmentMenuOpen((open) => !open);
                }}
                className={`flex h-6 w-6 items-center justify-center rounded-xl p-1 transition-colors ${
                  attachmentMenuOpen ? 'bg-primary/10' : 'bg-[#F8F8F8] hover:bg-[#E9EDF7]'
                }`}
              >
                <DesignIcon name="svg_86bad662.svg" className="h-4 w-4" />
              </button>
              {attachmentMenuOpen && (
                <div
                  onClick={(event) => event.stopPropagation()}
                  className="absolute bottom-[calc(100%+8px)] left-0 z-40 w-max min-w-[200px] animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-1.5 shadow-panel"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentMenuOpen(false);
                      setExpertSubOpen(false);
                      fileRef.current?.click();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink whitespace-nowrap hover:bg-[#F0F5FF]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Upload className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex flex-col whitespace-nowrap">
                      <span className="font-medium leading-[18px]">上传文件</span>
                      <span className="text-[11px] leading-[16px] text-muted">PDF / Word / Excel / CSV</span>
                    </span>
                  </button>
                  <div
                    className="relative"
                    onMouseEnter={() => setExpertSubOpen(true)}
                    onMouseLeave={() => setExpertSubOpen(false)}
                  >
                    <button
                      type="button"
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink whitespace-nowrap transition-colors ${expertSubOpen ? 'bg-[#F0F5FF]' : 'hover:bg-[#F0F5FF]'}`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Bot className="h-3.5 w-3.5" />
                      </span>
                      <span className="flex flex-col whitespace-nowrap flex-1">
                        <span className="font-medium leading-[18px]">专家</span>
                        <span className="text-[11px] leading-[16px] text-muted">调用空间内 AI 专家</span>
                      </span>
                      <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${expertSubOpen ? 'translate-x-0.5 text-primary' : ''}`} />
                    </button>
                    {expertSubOpen && (
                      <div className="absolute left-[calc(100%+6px)] top-0 z-50 w-max min-w-[220px] animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-1.5 shadow-panel">
                        <p className="px-3 pb-1 pt-1 text-[11px] leading-[16px] text-muted/70 whitespace-nowrap">当前空间可用专家</p>
                        {expertData.map((expert) => (
                          <button
                            key={expert.id}
                            type="button"
                            onClick={() => {
                              onExpertSelect?.(expert);
                              setAttachmentMenuOpen(false);
                              setExpertSubOpen(false);
                              showToast(`已选择专家：${expert.name}`);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-ink whitespace-nowrap hover:bg-[#F0F5FF]"
                          >
                            <img
                              src={`${ASSET_ROOT}/images/${expert.avatar}`}
                              alt=""
                              className="h-7 w-7 shrink-0 rounded-full object-cover"
                            />
                            <span className="flex min-w-0 flex-col whitespace-nowrap flex-1">
                              <span className="font-medium leading-[18px]">{expert.name}</span>
                              <span className="text-[11px] leading-[16px] text-muted">{expert.description}</span>
                            </span>
                            <span className="shrink-0 rounded-[39px] bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium leading-3 text-primary whitespace-nowrap">
                              {expert.badge}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div
                    className="relative"
                    onMouseEnter={() => setSkillSubOpen(true)}
                    onMouseLeave={() => setSkillSubOpen(false)}
                  >
                    <button
                      type="button"
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink whitespace-nowrap transition-colors ${skillSubOpen ? 'bg-[#F0F5FF]' : 'hover:bg-[#F0F5FF]'}`}
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Lightbulb className="h-3.5 w-3.5" />
                      </span>
                      <span className="flex flex-col whitespace-nowrap flex-1">
                        <span className="font-medium leading-[18px]">技能</span>
                        <span className="text-[11px] leading-[16px] text-muted">触发预设工作流</span>
                      </span>
                      <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform ${skillSubOpen ? 'translate-x-0.5 text-primary' : ''}`} />
                    </button>
                    {skillSubOpen && (
                      <div className="absolute left-[calc(100%+6px)] top-0 z-50 w-max min-w-[180px] animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-1.5 shadow-panel">
                        <p className="px-3 pb-1 pt-1 text-[11px] leading-[16px] text-muted/70 whitespace-nowrap">选择技能</p>
                        {['查算薪规则', '查公司政策'].map((skillName) => (
                          <button
                            key={skillName}
                            type="button"
                            onClick={() => {
                              setInput((prev) => (prev.trim() ? `${prev.trim()} @${skillName}` : `@${skillName}`));
                              setAttachmentMenuOpen(false);
                              setExpertSubOpen(false);
                              setSkillSubOpen(false);
                              textareaRef.current?.focus();
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink whitespace-nowrap hover:bg-[#F0F5FF]"
                          >
                            <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">@</span>
                            <span className="font-medium leading-[18px]">{skillName}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            {selectedExpert && (
              <div className="flex items-center gap-1.5 rounded-full bg-[#F0F5FF] py-0.5 pl-0.5 pr-2 animate-fade-up">
                <img
                  src={`${ASSET_ROOT}/images/${selectedExpert.avatar}`}
                  alt=""
                  className="h-5 w-5 shrink-0 rounded-full object-cover"
                />
                <span className="text-xs font-medium leading-[18px] text-primary whitespace-nowrap">{selectedExpert.name}</span>
                <button
                  type="button"
                  aria-label={`移除专家 ${selectedExpert.name}`}
                  onClick={() => onSelectedExpertChange?.(null)}
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-primary/60 transition-colors hover:bg-primary/10 hover:text-primary"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            )}
            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={knowledgeMenuOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  setKnowledgeMenuOpen((open) => !open);
                  setAttachmentMenuOpen(false);
                }}
                className={`flex h-6 items-center gap-1 rounded px-2 text-xs leading-[18px] transition-colors ${
                  selectedKnowledge.length > 0 ? 'bg-[#F0F5FF] text-primary' : 'bg-[#F8F8F8] text-muted'
                } ${knowledgeMenuOpen ? 'ring-1 ring-primary/30' : ''}`}
              >
                <span className="whitespace-nowrap">
                  {selectedKnowledge.length === 0
                    ? '选择知识库'
                    : selectedKnowledge.length === 1
                      ? knowledgeOptions.find((k) => k.id === selectedKnowledge[0])?.label
                      : `已选 ${selectedKnowledge.length} 个知识库`}
                </span>
                <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${knowledgeMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              {knowledgeMenuOpen && (
                <div
                  onClick={(event) => event.stopPropagation()}
                  className="absolute bottom-[calc(100%+8px)] left-0 z-40 w-max min-w-[200px] animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-1.5 shadow-panel"
                >
                  <p className="px-3 pb-1 pt-1 text-[11px] leading-[16px] text-muted/70 whitespace-nowrap">选择知识库（可多选）</p>
                  {knowledgeOptions.map((option) => {
                    const checked = selectedKnowledge.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => {
                          setSelectedKnowledge((prev) =>
                            prev.includes(option.id) ? prev.filter((id) => id !== option.id) : [...prev, option.id],
                          );
                          if (selectedKnowledge.length === 1 && checked) {
                            // 取消选中最后一项时提示
                            showToast('已取消全部知识库选择');
                          } else if (!checked) {
                            showToast(`已添加：${option.label}`);
                          }
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left whitespace-nowrap transition-colors ${
                          checked ? 'bg-[#F0F5FF]' : 'hover:bg-[#F0F5FF]'
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked ? 'border-primary bg-primary text-white' : 'border-[#D0D5DD] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span className={`text-sm leading-[18px] ${checked ? 'text-primary font-medium' : 'text-ink'}`}>
                          {option.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <div className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={modelMenuOpen}
                onClick={(event) => {
                  event.stopPropagation();
                  setModelMenuOpen((open) => !open);
                  setAttachmentMenuOpen(false);
                  setKnowledgeMenuOpen(false);
                }}
                className={`flex h-6 items-center gap-1 rounded px-2 text-xs leading-[18px] transition-colors ${
                  selectedModel !== '标准' ? 'bg-[#F0F5FF] text-primary' : 'bg-[#F8F8F8] text-muted'
                } ${modelMenuOpen ? 'ring-1 ring-primary/30' : ''}`}
              >
                <span className="whitespace-nowrap">{selectedModel}</span>
                <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${modelMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              {modelMenuOpen && (
                <div
                  onClick={(event) => event.stopPropagation()}
                  className="absolute bottom-[calc(100%+8px)] left-0 z-40 w-max min-w-[140px] animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-1.5 shadow-panel"
                >
                  <p className="px-3 pb-1 pt-1 text-[11px] leading-[16px] text-muted/70 whitespace-nowrap">选择模型</p>
                  {['标准', '推理', '私有'].map((option) => {
                    const active = selectedModel === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setSelectedModel(option);
                          setModelMenuOpen(false);
                          showToast(`模型：${option}`);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left whitespace-nowrap transition-colors ${
                          active ? 'bg-[#F0F5FF]' : 'hover:bg-[#F0F5FF]'
                        }`}
                      >
                        <span className={`text-sm leading-[18px] ${active ? 'text-primary font-medium' : 'text-ink'}`}>
                          {option}
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          <button
            type={isTyping ? 'button' : 'submit'}
            aria-label={isTyping ? '停止生成' : '发送消息'}
            onClick={isTyping ? onStop : undefined}
            disabled={!isTyping && (!input.trim() && !attachment)}
            className={`relative flex h-8 w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[1000px] bg-primary px-5 transition-all hover:bg-[#123FB5] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 ${
              !isTyping && (input.trim() || attachment) ? 'send-ready' : ''
            }`}
          >
            {isTyping ? (
              // 停止图标（白色方块，14×14，与纸飞机图标同尺寸）
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14" fill="white" aria-hidden="true">
                <rect x="0" y="0" width="14" height="14" rx="2.5" />
              </svg>
            ) : (
              <img
                src="/asset/icons/svg_loaction2.svg"
                alt=""
                draggable="false"
                className={`h-[14px] w-[14px] ${(!input.trim() && !attachment) || isTyping ? '' : 'send-icon-fly'}`}
              />
            )}
            {((input.trim() || attachment) && !isTyping) && <span aria-hidden="true" className="send-star" />}
          </button>
        </div>
      </form>
    </div>
  );
}

function WorkflowSteps({ selectedStep, onSelect, showToast }) {
  // 每个产出物版本展开状态 { outputId: true }
  const [expanded, setExpanded] = useState({});
  // 每个产出物用于对比的选中版本 { outputId: [versionId1, versionId2] }
  const [compareMap, setCompareMap] = useState({});
  // 对比视图状态
  const [viewMode, setViewMode] = useState('list'); // 'list' | 'compare'
  const [compareData, setCompareData] = useState(null); // { output, versions }

  // 辅助函数 —— 声明在所有 return 之前避免 TDZ
  const fileIcon = (type) => {
    if (type === 'sheet') return <FileSpreadsheet className="h-4 w-4" />;
    return <FileText className="h-4 w-4" />;
  };

  const fileIconBg = (type) => {
    if (type === 'sheet') return 'bg-emerald-50 text-emerald-600';
    if (type === 'pdf') return 'bg-red-50 text-red-500';
    return 'bg-blue-50 text-blue-500';
  };

  const toggleCompare = (outputId, versionId) => {
    setCompareMap((prev) => {
      const curr = prev[outputId] || [];
      if (curr.includes(versionId)) {
        return { ...prev, [outputId]: curr.filter((v) => v !== versionId) };
      }
      if (curr.length >= 2) {
        // 已选 2 个，不再增加
        showToast('对比最多选择 2 个版本');
        return prev;
      }
      return { ...prev, [outputId]: [...curr, versionId] };
    });
  };

  const doCompare = (output, versionIds) => {
    const versions = versionIds
      .map((id) => output.versions.find((v) => v.id === id))
      .filter(Boolean);
    setCompareData({ output, versions });
    setViewMode('compare');
    // 清空 compareMap 中这个 output 的选择
    setCompareMap((prev) => ({ ...prev, [output.id]: [] }));
  };

  const backToWorkflow = () => {
    setViewMode('list');
    setCompareData(null);
  };

  const toggleVersion = (outputId) =>
    setExpanded((prev) => ({ ...prev, [outputId]: !prev[outputId] }));

  // ============ 对比页 ============
  if (viewMode === 'compare' && compareData) {
    const { output, versions } = compareData;
    return (
      <div className="flex min-h-0 h-full flex-col animate-fade-up" aria-label="版本对比">
        {/* 返回按钮 + 标题 */}
        <div className="mb-4 flex items-center gap-2">
          <button
            type="button"
            onClick={backToWorkflow}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#718096] transition-colors hover:bg-black/[0.06] hover:text-primary"
            aria-label="返回工作流程"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex min-w-0 flex-col">
            <h3 className="truncate text-sm font-semibold text-ink">版本对比</h3>
            <p className="truncate text-[11px] text-[#718096]">{output.name}</p>
          </div>
        </div>

        {/* 双栏对比 */}
        <div className="flex min-h-0 flex-1 gap-3">
          {versions.map((v, idx) => (
            <div
              key={v.id}
              className={`flex min-h-0 flex-1 flex-col rounded-lg border p-3 ${
                idx === 0 ? 'border-primary/20 bg-primary/[0.03]' : 'border-[#E9EDF7] bg-white/70'
              }`}
            >
              {/* 版本头 */}
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1B2559]">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {v.label}
                  {v.current && (
                    <span className="rounded-full bg-primary/10 px-1.5 py-px text-[9px] font-medium text-primary">
                      当前
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-[#718096]">
                  {v.time} · {v.size}
                </span>
              </div>

              {/* 占位内容区 — 实际接文档/表格预览 */}
              <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[#E9EDF7] bg-white/60 p-6 text-center">
                {fileIcon(output.type)}
                <span className="text-[11px] text-[#718096]">预览区域</span>
                <span className="text-[10px] text-[#718096]/60">对接文档/表格预览接口</span>
              </div>

              {/* 下载 */}
              <button
                type="button"
                onClick={() => showToast(`下载：${output.name}（${v.label}）`)}
                className="mt-3 flex items-center justify-center gap-1.5 rounded-md bg-[#F8F8F8] py-1.5 text-[11px] text-[#41475E] transition-colors hover:bg-primary hover:text-white"
              >
                <Download className="h-3 w-3" />
                下载此版本
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const statusDotStyle = (status) => {
    if (status === 'finished')
      return 'bg-primary text-white ring-4 ring-primary/10';
    if (status === 'progress')
      return 'bg-primary text-white ring-4 ring-primary/10 animate-pulse';
    return 'bg-black/[0.06] text-[#41475E]/50';
  };

  const statusLineStyle = (status) => {
    if (status === 'finished') return 'bg-primary';
    if (status === 'progress') return 'bg-primary/60';
    return 'bg-black/[0.06]';
  };

  const OwnerAvatar = ({ owner, ownerInitial, status }) => {
    const isWaiting = status === 'waiting';
    return (
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-medium ${
          isWaiting
            ? 'bg-black/[0.04] text-[#41475E]/40'
            : 'bg-primary/10 text-primary'
        }`}
      >
        {isWaiting ? <User className="h-3 w-3" /> : ownerInitial}
      </span>
    );
  };

  return (
    <div className="flex flex-col animate-fade-up" aria-label="算薪工作流程">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-ink">算薪工作流程</h3>
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
          {workflowData.filter((s) => s.status !== 'waiting').length}/{workflowData.length} 已完成
        </span>
      </div>
      <div className="space-y-4">
      {workflowData.map((step, index) => {
        const isSelected = selectedStep === step.id;
        const isWaiting = step.status === 'waiting';
        const hasOutputs = step.outputs && step.outputs.length > 0;
        const isAllVersionsExpanded = step.outputs?.every((o) => expanded[o.id]);

        return (
          <div key={step.id} className="relative flex items-start gap-3">
            {/* 左侧节点 + 连线 */}
            <div className="absolute left-0 top-0 flex h-full w-8 shrink-0 flex-col items-center">
              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-all ${statusDotStyle(step.status)}`}
              >
                {step.status === 'finished' ? (
                  <Check className="h-4 w-4" />
                ) : step.status === 'progress' ? (
                  <span className="flex h-2 w-2 rounded-full bg-white" />
                ) : (
                  step.id
                )}
              </span>
              {index < workflowData.length - 1 && (
                <span className={`mt-1 w-[2px] flex-1 rounded-full ${statusLineStyle(step.status)}`} />
              )}
            </div>

            {/* 右侧内容 —— 左 padding 避开节点列 */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelect(step.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelect(step.id);
                }
              }}
              className={`group relative flex min-w-0 flex-1 cursor-pointer flex-col gap-2 rounded-lg pl-10 pr-2 pt-[6px] pb-[6px] text-left transition-colors`}
            >
              {/* 标题 + 状态标签 */}
              <div className="flex items-center gap-2">
                <span
                  className={`text-[15px] font-semibold leading-[22px] ${
                    isWaiting ? 'text-[#41475E]/50' : 'text-[#1B2559]'
                  }`}
                >
                  {step.title}
                </span>
                {step.status === 'finished' && (
                  <span className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-600">
                    已完成
                  </span>
                )}
                {step.status === 'progress' && (
                  <span className="rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-medium text-primary">
                    进行中
                  </span>
                )}
              </div>

              {/* 描述 */}
              <p className={`text-xs leading-[18px] ${isWaiting ? 'text-[#41475E]/40' : 'text-[#718096]'}`}>
                {step.description}
              </p>

              {/* 负责人 + 时间 */}
              <div className="flex items-center gap-3 text-[11px] text-[#718096]">
                <span className="flex items-center gap-1.5">
                  <OwnerAvatar owner={step.owner} ownerInitial={step.ownerInitial} status={step.status} />
                  <span>{step.owner}</span>
                </span>
                <span className="h-3 w-px bg-black/[0.08]" />
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {step.timeRange}
                </span>
              </div>

              {/* 产出物 */}
              {hasOutputs && (
                <div className="mt-1 flex flex-col gap-1.5">
                  {step.outputs.map((output) => {
                    const isExpanded = !!expanded[output.id];
                    const latestVersion = output.versions.find((v) => v.current) || output.versions[0];
                    const isSingle = output.versions.length === 1;
                    return (
                      <div key={output.id} className="flex flex-col rounded-lg border border-[#E9EDF7]/60 bg-white/60">
                        {/* 产出物主行 */}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            if (isSingle) {
                              showToast(`下载：${output.name}`);
                            } else {
                              toggleVersion(output.id);
                            }
                          }}
                          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white"
                        >
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${fileIconBg(output.type)}`}>
                            {fileIcon(output.type)}
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-xs font-medium text-[#1B2559]">
                              {output.name}
                            </span>
                            <span className="truncate text-[10px] text-[#718096]">
                              {latestVersion.time} · {latestVersion.size}
                            </span>
                          </span>
                          {!isSingle && (
                            <span className="rounded-full bg-black/[0.04] px-1.5 py-px text-[10px] text-[#718096]">
                              {output.versions.length} 版
                            </span>
                          )}
                          {isSingle ? (
                            <Download className="h-3.5 w-3.5 shrink-0 text-[#718096]/60 transition-colors hover:text-primary" />
                          ) : (
                            <ChevronDown
                              className={`h-3 w-3 shrink-0 text-[#718096] transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            />
                          )}
                        </button>

                        {/* 版本列表 */}
                        {isExpanded && output.versions.length > 1 && (
                          <div className="flex flex-col gap-0.5 border-t border-[#E9EDF7]/60 bg-[#FAFBFC] px-2 py-1.5">
                            {output.versions.map((v, vi) => {
                              const selectedIds = compareMap[output.id] || [];
                              const isSelected = selectedIds.includes(v.id);
                              const isDisabled = !isSelected && selectedIds.length >= 2;
                              return (
                                <button
                                  key={v.id}
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    showToast(`下载：${output.name}（${v.label}）`);
                                  }}
                                  className={`group flex items-center gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                                    isSelected ? 'bg-primary/[0.06]' : 'hover:bg-white'
                                  } ${isDisabled ? 'opacity-50' : ''}`}
                                >
                                  {/* 对比勾选 */}
                                  <span
                                    role="checkbox"
                                    aria-checked={isSelected}
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      toggleCompare(output.id, v.id);
                                    }}
                                    className={`flex h-3.5 w-3.5 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
                                      isSelected
                                        ? 'border-primary bg-primary text-white'
                                        : 'border-black/[0.2] bg-white hover:border-primary/60'
                                    } ${isDisabled ? 'pointer-events-none' : ''}`}
                                    title="勾选用于对比（最多 2 个）"
                                  >
                                    {isSelected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                                  </span>

                                  <span
                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                      vi === 0 ? 'bg-primary' : 'bg-black/[0.15]'
                                    }`}
                                  />
                                  <span
                                    className={`text-[11px] leading-[16px] ${
                                      v.current ? 'font-medium text-[#1B2559]' : 'text-[#718096]'
                                    }`}
                                  >
                                    {v.label}
                                  </span>
                                  {v.current && (
                                    <span className="rounded-full bg-primary/10 px-1.5 py-px text-[9px] font-medium text-primary">
                                      当前
                                    </span>
                                  )}
                                  <span className="ml-auto shrink-0 text-[10px] text-[#718096]/80">
                                    {v.time} · {v.size}
                                  </span>
                                  <Download className="h-3 w-3 shrink-0 text-[#718096]/40 transition-colors group-hover:text-primary" />
                                </button>
                              );
                            })}

                            {/* 对比按钮 */}
                            {(compareMap[output.id] || []).length === 2 && (
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  doCompare(output, compareMap[output.id]);
                                }}
                                className="mt-1 flex items-center justify-center gap-1.5 rounded-md bg-primary px-2 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#123FB5]"
                              >
                                <GitBranch className="h-3 w-3" />
                                对比 {output.versions.find((v) => v.id === compareMap[output.id][0])?.label}{' '}
                                vs {output.versions.find((v) => v.id === compareMap[output.id][1])?.label}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {step.outputs.length > 1 && step.outputs.some((o) => o.versions.length > 1) && !isAllVersionsExpanded && (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        const allOpen = {};
                        step.outputs.forEach((o) => (allOpen[o.id] = true));
                        setExpanded((prev) => ({ ...prev, ...allOpen }));
                      }}
                      className="self-start rounded-md px-2 py-0.5 text-[10px] text-primary transition-colors hover:bg-primary/5"
                    >
                      展开全部版本
                    </button>
                  )}
                </div>
              )}

              {/* 等待中占位 */}
              {!hasOutputs && !isWaiting && (
                <span className="text-[11px] text-[#718096]/50">暂无产出物</span>
              )}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

function ArtifactList({ onDownload, showToast }) {
  // 聚合所有步骤的产物
  const allArtifacts = workflowData.flatMap((step) =>
    (step.outputs || []).map((o) => ({ ...o, stepId: step.id, stepTitle: step.title, stepStatus: step.status }))
  );
  const [query, setQuery] = useState('');
  const [filterStep, setFilterStep] = useState('all'); // all | stepId
  const [filterType, setFilterType] = useState('all'); // all | sheet | pdf | doc

  const filtered = allArtifacts.filter((a) => {
    if (query && !a.name.toLowerCase().includes(query.toLowerCase())) return false;
    if (filterStep !== 'all' && a.stepId !== Number(filterStep)) return false;
    if (filterType !== 'all' && a.type !== filterType) return false;
    return true;
  });

  const typeIcon = (t) => {
    if (t === 'sheet') return <FileSpreadsheet className="h-5 w-5" />;
    if (t === 'pdf') return <FileText className="h-5 w-5" />;
    return <FileText className="h-5 w-5" />;
  };
  const typeBg = (t) => {
    if (t === 'sheet') return 'bg-emerald-50 text-emerald-600';
    if (t === 'pdf') return 'bg-red-50 text-red-500';
    return 'bg-blue-50 text-blue-500';
  };

  // 版本展开 / 对比
  const [expanded, setExpanded] = useState({});
  const [compareMap, setCompareMap] = useState({}); // { artifactId: [v1, v2] }
  const [viewMode, setViewMode] = useState('list');
  const [compareData, setCompareData] = useState(null);

  const toggleExpand = (id) => setExpanded((p) => ({ ...p, [id]: !p[id] }));
  const toggleCompare = (artifactId, versionId) => {
    setCompareMap((prev) => {
      const curr = prev[artifactId] || [];
      if (curr.includes(versionId)) return { ...prev, [artifactId]: curr.filter((v) => v !== versionId) };
      if (curr.length >= 2) {
        showToast('对比最多选择 2 个版本');
        return prev;
      }
      return { ...prev, [artifactId]: [...curr, versionId] };
    });
  };
  const doCompare = (artifact, versionIds) => {
    const versions = versionIds.map((id) => artifact.versions.find((v) => v.id === id)).filter(Boolean);
    setCompareData({ artifact, versions });
    setViewMode('compare');
    setCompareMap((p) => ({ ...p, [artifact.id]: [] }));
  };

  // ============ 对比页 ============
  if (viewMode === 'compare' && compareData) {
    const { artifact, versions } = compareData;
    return (
      <div className="flex min-h-0 h-full flex-col animate-fade-up">
        <div className="mb-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setViewMode('list');
              setCompareData(null);
            }}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#718096] transition-colors hover:bg-black/[0.06] hover:text-primary"
            aria-label="返回产物列表"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex min-w-0 flex-col">
            <h3 className="truncate text-sm font-semibold text-ink">版本对比</h3>
            <p className="truncate text-[11px] text-[#718096]">{artifact.name}</p>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 gap-3">
          {versions.map((v, idx) => (
            <div
              key={v.id}
              className={`flex min-h-0 flex-1 flex-col rounded-lg border p-3 ${
                idx === 0 ? 'border-primary/20 bg-primary/[0.03]' : 'border-[#E9EDF7] bg-white/70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1B2559]">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  {v.label}
                  {v.current && (
                    <span className="rounded-full bg-primary/10 px-1.5 py-px text-[9px] font-medium text-primary">当前</span>
                  )}
                </span>
                <span className="text-[10px] text-[#718096]">{v.time} · {v.size}</span>
              </div>
              <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed border-[#E9EDF7] bg-white/60 p-6 text-center">
                {typeIcon(artifact.type)}
                <span className="text-[11px] text-[#718096]">预览区域</span>
                <span className="text-[10px] text-[#718096]/60">对接文档/表格预览接口</span>
              </div>
              <button
                type="button"
                onClick={() => showToast(`下载：${artifact.name}（${v.label}）`)}
                className="mt-3 flex items-center justify-center gap-1.5 rounded-md bg-[#F8F8F8] py-1.5 text-[11px] text-[#41475E] transition-colors hover:bg-primary hover:text-white"
              >
                <Download className="h-3 w-3" />
                下载此版本
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ============ 列表页 ============
  const stepOptions = [
    { id: 'all', title: '全部步骤' },
    ...workflowData.filter((s) => (s.outputs?.length || 0) > 0).map((s) => ({ id: String(s.id), title: s.title })),
  ];
  const typeOptions = [
    { id: 'all', label: '全部类型' },
    { id: 'sheet', label: '表格' },
    { id: 'pdf', label: 'PDF' },
    { id: 'doc', label: '文档' },
  ];

  return (
    <div className="flex min-h-0 flex-col gap-3 animate-fade-up">
      {/* 搜索 + 筛选 */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#718096]/50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索产物"
            className="w-full rounded-md border border-[#E9EDF7] bg-white py-1.5 pl-7 pr-2 text-[11px] text-ink placeholder:text-[#718096]/50 focus:border-primary/60 focus:outline-none"
          />
        </div>
        <select
          value={filterStep}
          onChange={(e) => setFilterStep(e.target.value)}
          className="shrink-0 rounded-md border border-[#E9EDF7] bg-white px-2 py-1.5 text-[11px] text-ink focus:border-primary/60 focus:outline-none"
        >
          {stepOptions.map((o) => (
            <option key={o.id} value={o.id}>{o.title}</option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="shrink-0 rounded-md border border-[#E9EDF7] bg-white px-2 py-1.5 text-[11px] text-ink focus:border-primary/60 focus:outline-none"
        >
          {typeOptions.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* 统计 */}
      <div className="flex shrink-0 items-center gap-3 text-[11px] text-[#718096]">
        <span>共 {filtered.length} 个产物</span>
        <span>·</span>
        <span>多版本 {filtered.filter((a) => a.versions.length > 1).length}</span>
      </div>

      {/* 列表 */}
      <div className="soft-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#E9EDF7] text-center text-[11px] text-[#718096]/70">
            <FileText className="h-5 w-5 text-[#718096]/40" />
            没有匹配的产物
          </div>
        ) : (
          filtered.map((artifact) => {
            const isExpanded = expanded[artifact.id];
            const compareSel = compareMap[artifact.id] || [];
            const latest = artifact.versions[0];
            return (
              <div key={artifact.id} className="group rounded-lg bg-[#FAFBFD] transition-colors hover:shadow-sm">
                {/* 主行 */}
                <div className="flex items-center gap-3 p-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${typeBg(artifact.type)}`}>
                    {typeIcon(artifact.type)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-xs font-medium text-ink">{artifact.name}</p>
                      {artifact.versions.length > 1 && (
                        <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-px text-[9px] font-medium text-primary">
                          {artifact.versions.length} 版
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] text-[#718096]/70">
                      <span className="rounded bg-black/[0.03] px-1.5 py-px">{artifact.stepTitle}</span>
                      <span>·</span>
                      <span>{latest?.time}</span>
                      <span>·</span>
                      <span>{latest?.size}</span>
                    </div>
                  </div>
                  {artifact.versions.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => toggleExpand(artifact.id)}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#718096] transition-colors hover:bg-black/[0.06] hover:text-primary"
                      aria-label={isExpanded ? '收起版本' : '展开版本'}
                    >
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => showToast(`下载：${artifact.name}`)}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#718096] transition-colors hover:bg-primary/5 hover:text-primary"
                      aria-label={`下载${artifact.name}`}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* 版本列表 */}
                {isExpanded && artifact.versions.length > 1 && (
                  <div className="border-t border-[#E9EDF7]/60 bg-[#FAFBFC] px-3 py-1.5">
                    {artifact.versions.map((v, vi) => {
                      const isSel = compareSel.includes(v.id);
                      const isDisabled = !isSel && compareSel.length >= 2;
                      return (
                        <div
                          key={v.id}
                          className={`flex items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors ${
                            isSel ? 'bg-primary/[0.06]' : 'hover:bg-white'
                          } ${isDisabled ? 'opacity-50' : ''}`}
                        >
                          {/* checkbox */}
                          <span
                            role="checkbox"
                            aria-checked={isSel}
                            onClick={() => toggleCompare(artifact.id, v.id)}
                            className={`flex h-3.5 w-3.5 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
                              isSel
                                ? 'border-primary bg-primary text-white'
                                : 'border-black/[0.2] bg-white hover:border-primary/60'
                            } ${isDisabled ? 'pointer-events-none' : ''}`}
                            title="勾选用于对比（最多 2 个）"
                          >
                            {isSel && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                          </span>
                          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${vi === 0 ? 'bg-primary' : 'bg-black/[0.15]'}`} />
                          <span className={`text-[11px] ${v.current ? 'font-medium text-[#1B2559]' : 'text-[#718096]'}`}>
                            {v.label}
                          </span>
                          {v.current && (
                            <span className="rounded-full bg-primary/10 px-1.5 py-px text-[9px] font-medium text-primary">当前</span>
                          )}
                          <span className="ml-auto shrink-0 text-[10px] text-[#718096]/80">{v.time} · {v.size}</span>
                          <button
                            type="button"
                            onClick={() => showToast(`下载：${artifact.name}（${v.label}）`)}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#718096]/40 transition-colors hover:text-primary"
                          >
                            <Download className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                    {compareSel.length === 2 && (
                      <button
                        type="button"
                        onClick={() => doCompare(artifact, compareSel)}
                        className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-2 py-1.5 text-[11px] font-medium text-white transition-colors hover:bg-[#123FB5]"
                      >
                        <GitBranch className="h-3 w-3" />
                        对比 {artifact.versions.find((v) => v.id === compareSel[0])?.label}{' '}
                        vs {artifact.versions.find((v) => v.id === compareSel[1])?.label}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// iframe 方案移到 PMO 内部（需访问 setRightOpen / setSecondRightOpen 及 refs）

function RightPanel({
  open = true,
  animating = false,
  rightTab,
  setRightTab,
  rightTabs,
  closeRightTab,
  addRightTab,
  openTab,
  selectedStep,
  setSelectedStep,
  onClose,
  showToast,
  style,
  splitEnabled = false,
  onSplitClick,
  panelId,
  panelMode = false,
  dragClass = '',
  headerClass = '',
  headerDraggable = false,
  onHeaderDragStart,
  onHeaderDragEnd,
  onHeaderMouseMove,
  onHeaderMouseLeave,
  showCollapseNav = false,
  leftNavOpen = true,
  onCollapseNav,
  onOpenInNewWindow,
  ...restProps
}) {
  const [panelExpanded, setPanelExpanded] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [addMenuAlign, setAddMenuAlign] = useState('left');
  const addBtnRef = useRef(null);
  const tabsScrollRef = useRef(null);
  const [tabsScroll, setTabsScroll] = useState({ canLeft: false, canRight: false });
  const [closingTab, setClosingTab] = useState(null);
  const [tabIndicator, setTabIndicator] = useState(null);

  // 测量当前激活标签的位置，驱动滑动指示器
  useEffect(() => {
    const container = tabsScrollRef.current;
    const el = container?.querySelector('[data-tab-active="true"]');
    if (!el) {
      setTabIndicator(null);
      return;
    }
    setTabIndicator({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight });
  }, [rightTab, rightTabs, closingTab, panelExpanded]);

  // 关闭标签时先播离场动画，再真正移除
  const handleCloseTab = (tabId) => {
    if (closingTab) return;
    setClosingTab(tabId);
    window.setTimeout(() => {
      closeRightTab(tabId);
      setClosingTab(null);
    }, 160);
  };

  const toggleAddMenu = () => {
    if (!addMenuOpen && addBtnRef.current) {
      const rect = addBtnRef.current.getBoundingClientRect();
      // 右侧空间不足时改为右对齐展开，避免菜单超出面板被裁剪
      setAddMenuAlign(rect.left + 188 > window.innerWidth - 12 ? 'right' : 'left');
    }
    setAddMenuOpen(!addMenuOpen);
  };

  const updateTabsScroll = () => {
    const el = tabsScrollRef.current;
    if (!el) return;
    // 只用标签本身计算横向溢出量：滑动指示块是绝对定位元素，
    // 关闭标签的瞬间它会短暂停留在旧位置并把 scrollWidth 撑大，导致误显示左右滚动按钮
    let contentRight = 0;
    el.querySelectorAll('[data-tab-item]').forEach((node) => {
      contentRight = Math.max(contentRight, node.offsetLeft + node.offsetWidth);
    });
    const maxScroll = Math.max(0, contentRight - el.clientWidth);
    const scrollLeft = Math.max(0, el.scrollLeft);
    setTabsScroll({
      canLeft: scrollLeft > 2,
      canRight: scrollLeft < maxScroll - 2,
    });
  };

  const scrollTabsBy = (dir) => {
    const el = tabsScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(100, el.clientWidth * 0.6), behavior: 'smooth' });
  };

  // 每次 tabs 变化、容器尺寸变化时重新检测滚动能力
  useEffect(() => {
    updateTabsScroll();
    const el = tabsScrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => updateTabsScroll());
    ro.observe(el);
    return () => ro.disconnect();
  }, [rightTabs.length, panelExpanded, style?.flex]);
  return (
    <aside
      className={[
        'panel flex flex-col gap-4 !text-[12px]',
        panelMode ? '' : 'transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
        panelMode
          ? 'fixed inset-0 z-auto w-full h-full p-3 bg-white shadow-none rounded-none'
          : panelExpanded
            ? 'fixed inset-0 z-[80] w-full h-full p-6 animate-fade-up bg-canvas/98 backdrop-blur-xl'
            : [
                'fixed bottom-2 right-2 top-2 z-50 h-auto w-[min(440px,calc(100vw-16px))] bg-white p-4 shadow-none sm:bottom-3 sm:right-3 sm:top-3 xl:static xl:inset-auto xl:bottom-auto xl:right-auto xl:top-auto xl:left-auto xl:z-auto xl:h-full xl:w-auto xl:self-stretch xl:min-w-0 xl:animate-none xl:shadow-none xl:rounded-2xl',
                open
                  ? 'animate-slide-in'
                  : 'pointer-events-none translate-x-6 opacity-0 xl:translate-x-0 xl:p-0 xl:gap-0',
              ].join(' '),
        !panelMode && (!open || animating) ? 'overflow-hidden' : '',
        dragClass,
      ].join(' ')}
      style={panelMode ? undefined : style}
      aria-label="工作流程与产物"
      aria-hidden={!panelMode && !open}
      {...restProps}
    >
      {rightTabs.length > 0 && (
        <>
          <div
            className={[
              'flex min-h-[38px] shrink-0 items-center gap-3',
              headerClass,
            ].join(' ')}
            draggable={headerDraggable}
            onDragStart={onHeaderDragStart ? (e) => onHeaderDragStart(e) : undefined}
            onDragEnd={onHeaderDragEnd}
            onMouseMove={onHeaderMouseMove}
            onMouseLeave={onHeaderMouseLeave}
          >
            {showCollapseNav && !panelExpanded && (
              <IconButton
                label={leftNavOpen ? '收起导航' : '展开导航'}
                icon={<DesignIcon name="svg_c6313bc0.svg" className={`h-[18px] w-[18px] transition-transform ${leftNavOpen ? 'rotate-180' : ''}`} />}
                onClick={onCollapseNav}
              />
            )}
            {tabsScroll.canLeft && (
              <button
                type="button"
                onClick={() => scrollTabsBy(-1)}
                aria-label="向左滚动"
                className="flex h-[31px] w-[31px] shrink-0 items-center justify-center rounded-lg bg-[#F8F8F8] text-muted transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
            <div className="relative min-w-0">
              <div
                ref={tabsScrollRef}
                onScroll={updateTabsScroll}
                className="tabs-scroll no-scrollbar relative flex min-w-0 gap-2 overflow-x-auto"
              >
                {tabIndicator && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 rounded-lg bg-primary transition-[transform,width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transform: `translate(${tabIndicator.x}px, ${tabIndicator.y}px)`,
                      width: tabIndicator.w,
                      height: tabIndicator.h,
                    }}
                  />
                )}
                {rightTabs.map((tabId) => {
                  const tab = allRightTabsMap[tabId];
                  if (!tab) return null;
                  const active = rightTab === tabId;
                  const closing = closingTab === tabId;
                  return (
                    <div
                      key={tabId}
                      data-tab-item="true"
                      data-tab-active={active || undefined}
                      className={`relative z-10 flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 transition-colors duration-200 sm:gap-3 sm:px-4 ${
                        closing ? 'tab-leave' : 'tab-enter'
                      } ${
                        active
                          ? 'text-white'
                          : 'bg-[#F8F8F8] text-muted hover:bg-[#F0F5FF] hover:text-primary'
                      }`}
                    >
                      <button type="button" onClick={() => setRightTab(tabId)} className="whitespace-nowrap text-sm font-medium leading-5 tracking-[-0.28px]">
                        {tab.label}
                      </button>
                      <button
                        type="button"
                        aria-label={`关闭${tab.label}`}
                        onClick={() => handleCloseTab(tabId)}
                        className="rounded p-0.5 hover:bg-black/5"
                      >
                        <DesignIcon name={active ? 'svg_e5f0eeaa.svg' : 'svg_8eff81c6.svg'} className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
              {tabsScroll.canLeft && (
                <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-r from-white to-transparent" />
              )}
              {tabsScroll.canRight && (
                <div className="pointer-events-none absolute inset-y-0 right-0 w-1 bg-gradient-to-l from-white to-transparent" />
              )}
            </div>
            {tabsScroll.canRight && (
              <button
                type="button"
                onClick={() => scrollTabsBy(1)}
                aria-label="向右滚动"
                className="flex h-[31px] w-[31px] shrink-0 items-center justify-center rounded-lg bg-[#F8F8F8] text-muted transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <div className="relative shrink-0">
              <button
                ref={addBtnRef}
                type="button"
                onClick={toggleAddMenu}
                aria-label="添加新标签"
                aria-expanded={addMenuOpen}
                className={`flex h-[31px] w-[31px] shrink-0 items-center justify-center rounded-lg transition-colors ${addMenuOpen ? 'bg-primary/10 text-primary' : 'bg-[#F8F8F8] text-muted hover:bg-primary/10 hover:text-primary'}`}
              >
                <Plus className="h-4 w-4" />
              </button>
              {addMenuOpen && (
                <>
                  <div className="fixed inset-0 z-[70]" onClick={() => setAddMenuOpen(false)} />
                  <div className={`absolute top-full z-[90] mt-1.5 w-[180px] rounded-xl border border-[#E9EDF7] bg-white p-1 shadow-panel animate-fade-up ${addMenuAlign === 'right' ? 'right-0' : 'left-0'}`}>
                    {[
                      { id: 'workflow', icon: 'svg_da03343c.svg', label: '工作流程', desc: '任务执行进度、产物汇总' },
                      { id: 'chat', icon: 'svg_2fbce20c.svg', label: '对话', desc: '独立对话，不打断当前任务' },
                      { id: 'artifact', icon: 'svg_3f13e32d.svg', label: '产物', desc: '浏览和预览任务文件' },
                      { id: 'browser', icon: <Globe className="h-3.5 w-3.5" />, label: '浏览器', desc: '浏览及调试网页' },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setAddMenuOpen(false); openTab(item.id); }}
                        className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#F8F8F8]"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          {typeof item.icon === 'string' ? <DesignIcon name={item.icon} className="h-3.5 w-3.5" /> : item.icon}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-medium leading-[18px] text-[#1B2559]">{item.label}</p>
                          <p className="truncate text-[10px] text-[#718096]">{item.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
              {!panelMode && splitEnabled && !panelExpanded && (
                <IconButton label="分栏" icon={<img src="/asset/icons/svg_fenlan.svg" className="h-[16px] w-[16px]" alt="" draggable="false" />} onClick={onSplitClick} />
              )}
              {!panelMode && (
                <IconButton
                  label={panelExpanded ? '还原面板' : '展开面板'}
                  icon={panelExpanded ? <Minimize2 className="h-[15px] w-[15px]" /> : <Maximize2 className="h-[15px] w-[15px]" />}
                  onClick={() => setPanelExpanded((v) => !v)}
                />
              )}
              {!panelMode && !panelExpanded && (
                <IconButton
                  label="新窗口打开"
                  icon={<img src="/asset/icons/svg_openwindow.svg" className="h-[15px] w-[15px]" alt="" draggable="false" />}
                  onClick={() => onOpenInNewWindow?.(panelId, rightTab)}
                />
              )}
              {panelMode
                ? <IconButton label="关闭" icon="svg_a5f003be.svg" onClick={() => window.parent.postMessage('CLOSE_PANEL_WINDOW', '*')} />
                : (!panelExpanded && <IconButton label="关闭" icon="svg_a5f003be.svg" onClick={onClose} />)
              }
            </div>
          </div>
          <div className="shrink-0 border-b border-[#E9EDF7]" />
        </>
      )}
      {rightTabs.length === 0 && (
        <div
          className={[
            'flex h-10 shrink-0 items-center justify-between gap-2',
            headerClass,
          ].join(' ')}
          draggable={headerDraggable}
          onDragStart={onHeaderDragStart ? (e) => onHeaderDragStart(e) : undefined}
          onDragEnd={onHeaderDragEnd}
          onMouseMove={onHeaderMouseMove}
          onMouseLeave={onHeaderMouseLeave}
        >
          <div className="flex min-w-0 items-center gap-2">
            {showCollapseNav && !panelExpanded && (
              <IconButton
                label={leftNavOpen ? '收起导航' : '展开导航'}
                icon={<DesignIcon name="svg_c6313bc0.svg" className={`h-[18px] w-[18px] transition-transform ${leftNavOpen ? 'rotate-180' : ''}`} />}
                onClick={onCollapseNav}
              />
            )}
            <div className="relative">
            <button
              ref={addBtnRef}
              type="button"
              onClick={toggleAddMenu}
              aria-label="添加新标签"
              aria-expanded={addMenuOpen}
              className={`flex h-[31px] w-[31px] shrink-0 items-center justify-center rounded-lg transition-colors ${addMenuOpen ? 'bg-primary/10 text-primary' : 'bg-[#F8F8F8] text-muted hover:bg-primary/10 hover:text-primary'}`}
            >
              <Plus className="h-4 w-4" />
            </button>
            {addMenuOpen && (
              <>
                <div className="fixed inset-0 z-[70]" onClick={() => setAddMenuOpen(false)} />
                <div className={`absolute top-full z-[90] mt-1.5 w-[180px] rounded-xl border border-[#E9EDF7] bg-white p-1 shadow-panel animate-fade-up ${addMenuAlign === 'right' ? 'right-0' : 'left-0'}`}>
                  {[
                    { id: 'workflow', icon: 'svg_da03343c.svg', label: '工作流程', desc: '任务执行进度、产物汇总' },
                    { id: 'chat', icon: 'svg_2fbce20c.svg', label: '对话', desc: '独立对话，不打断当前任务' },
                    { id: 'artifact', icon: 'svg_3f13e32d.svg', label: '产物', desc: '浏览和预览任务文件' },
                    { id: 'browser', icon: <Globe className="h-3.5 w-3.5" />, label: '浏览器', desc: '浏览及调试网页' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => { setAddMenuOpen(false); openTab(item.id); }}
                      className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-[#F8F8F8]"
                    >
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        {typeof item.icon === 'string' ? <DesignIcon name={item.icon} className="h-3.5 w-3.5" /> : item.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium leading-[18px] text-[#1B2559]">{item.label}</p>
                        <p className="truncate text-[10px] text-[#718096]">{item.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
            </div>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {!panelMode && splitEnabled && !panelExpanded && (
              <IconButton label="分栏" icon={<img src="/asset/icons/svg_fenlan.svg" className="h-[16px] w-[16px]" alt="" draggable="false" />} onClick={onSplitClick} />
            )}
            {!panelMode && (
              <IconButton
                label={panelExpanded ? '还原面板' : '展开面板'}
                icon={panelExpanded ? <Minimize2 className="h-[15px] w-[15px]" /> : <Maximize2 className="h-[15px] w-[15px]" />}
                onClick={() => setPanelExpanded((v) => !v)}
              />
            )}
            {!panelMode && !panelExpanded && (
              <IconButton
                label="新窗口打开"
                icon={<img src="/asset/icons/svg_openwindow.svg" className="h-[15px] w-[15px]" alt="" draggable="false" />}
                onClick={() => onOpenInNewWindow?.(panelId, rightTab)}
              />
            )}
            {panelMode
              ? <IconButton label="关闭" icon="svg_a5f003be.svg" onClick={() => window.parent.postMessage('CLOSE_PANEL_WINDOW', '*')} />
              : (!panelExpanded && <IconButton label="关闭" icon="svg_a5f003be.svg" onClick={onClose} />)
            }
          </div>
        </div>
      )}
      <div key={rightTab ?? 'empty'} className="soft-scrollbar min-h-0 flex-1 animate-fade-up overflow-y-auto">
        {rightTabs.length === 0 ? (
          // 空状态 —— 从这里开始
          <div className="flex h-full flex-col">
            <h2 className="mb-6 px-3 pt-4 text-[15px] font-semibold leading-[22px] text-[#1B2559]">从这里开始</h2>
            <div className="space-y-1">
              {[
                { id: 'workflow', icon: 'svg_da03343c.svg', title: '工作流程', desc: '任务执行进度、产物汇总及关联信息' },
                { id: 'chat', icon: 'svg_2fbce20c.svg', title: '对话', desc: '基于当前上下文开启独立对话，不打断当前任务' },
                { id: 'artifact', icon: 'svg_3f13e32d.svg', title: '产物', desc: '浏览和预览任务文件' },
                { id: 'browser', icon: <Globe className="h-4 w-4" />, title: '浏览器', desc: '浏览及调试网页' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openTab(item.id)}
                  className="group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[#F8F8F8]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    {typeof item.icon === 'string' ? <DesignIcon name={item.icon} className="h-4 w-4" /> : item.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium text-[#1B2559]">{item.title}</p>
                    <p className="truncate text-[11px] text-[#718096]">{item.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : rightTab === 'workflow' ? (
          <WorkflowSteps
            selectedStep={selectedStep}
            showToast={showToast}
            onSelect={(id) => {
              setSelectedStep(id);
              const step = workflowData.find((item) => item.id === id);
              showToast(`已查看：${step.title}`);
            }}
          />
        ) : rightTab === 'artifact' ? (
          <ArtifactList onDownload={(artifact) => showToast(`开始下载：${artifact.name}`)} showToast={showToast} />
        ) : rightTab === 'browser' ? (
          <div className="flex h-full w-full flex-col gap-3 p-0">
            <div className="flex w-full items-center gap-2 rounded-lg bg-[#F8F8F8] px-3 py-2">
              <Globe className="h-4 w-4 shrink-0 text-primary" />
              <input
                type="text"
                placeholder="输入 URL 或搜索..."
                className="min-w-0 flex-1 bg-transparent text-xs text-ink placeholder:text-muted/60 focus:outline-none"
              />
            </div>
            <div className="flex min-h-0 w-full flex-1 items-center justify-center rounded-lg border border-dashed border-[#E9EDF7] bg-white/60">
              <div className="flex flex-col items-center gap-2 text-center">
                <Globe className="h-8 w-8 text-muted/40" />
                <p className="text-[11px] text-muted">浏览器 — 浏览及调试网页</p>
                <p className="text-[10px] text-muted/60">输入 URL 开始浏览</p>
              </div>
            </div>
          </div>
        ) : rightTab === 'chat' ? (
          <div className="space-y-2 p-3">
            {[
              { title: 'Tim wang 12月月度工资', time: '刚刚', active: true },
              { title: '基于蓝图整理配置要点', time: '5 分钟前' },
              { title: '异常定位：社保基数差异', time: '1 小时前' },
              { title: '实发工资 vs 应发差异', time: '昨天' },
            ].map((item) => (
              <button key={item.title} type="button" className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors ${item.active ? 'bg-primary/[0.04]' : 'hover:bg-[#F8F8F8]'}`}>
                <MessageSquare className="h-4 w-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">{item.title}</p>
                  <p className="truncate text-xs text-muted/70">{item.time}</p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-2 p-3">
            {[
              { label: '创建分支', desc: '基于当前对话创建新分支', icon: <GitBranch className="h-4 w-4" /> },
              { label: '分享对话', desc: '生成链接或邀请成员', icon: <ArrowUpRight className="h-4 w-4" /> },
              { label: '导出对话', desc: 'PDF / Word / Markdown', icon: <Download className="h-4 w-4" /> },
              { label: '工作空间设置', desc: '偏好、快捷键、主题', icon: <MoreHorizontal className="h-4 w-4" /> },
            ].map((item) => (
              <button key={item.label} type="button" onClick={() => showToast(item.label)} className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-[#F8F8F8]">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">{item.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{item.label}</p>
                  <p className="truncate text-xs text-muted/70">{item.desc}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
      {rightTab === 'workflow' && (
        <div className="flex shrink-0 items-center gap-2 rounded-lg bg-[#F8F8F8] px-3 py-2 text-xs text-muted">
          <CheckCircle2 className="h-4 w-4 text-primary" />
          流程进度已同步 · 共 5 个环节
        </div>
      )}
    </aside>
  );
}

function getMockResponse(question, expertId) {
  if (question.includes('知识源')) {
    return '当前空间可查询 3 类知识源：\n1. 启元零售实施蓝图与共享配置文档\n2. 12 月算薪规则、社保及个税政策库\n3. 历史工单与项目上线验收记录\n\n你可以继续指定知识源，我会说明取数范围与更新时间。';
  }
  if (question.includes('病假')) {
    return '试用期间可以依法请病假。建议先核对员工劳动合同、公司考勤制度及工作地医疗期规则。\n\n如需要，我可以继续帮你整理病假工资的计算口径与所需材料。';
  }
  if (question.includes('工资') || question.includes('个税') || question.includes('算薪')) {
    return '已完成 Tim wang 12 月月度算薪结果核对：\n\n应发工资：¥28,000.00\n社保及公积金个人部分：¥3,214.00\n本期减除费用：¥5,000.00\n应纳税所得额：¥19,786.00\n个人所得税：¥1,558.60\n实发工资：¥23,227.40\n\n以上结果为 mock 演示数据。点击右侧「产物」可查看算薪结果与个税明细。';
  }
  return `我已收到你的问题：“${question || '附件分析'}”。\n\n我会基于当前${expertId === 'payroll' ? '算薪' : '知识沉淀'}空间的实施蓝图、共享知识与流程上下文进行分析。当前为 mock 演示模式，你可以继续询问算薪结果、规则来源或异常定位。`;
}

export default function PMO() {
  // iframe 单面板模式：URL ?panel=first 或 ?panel=second
  const panelMode = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('panel')
    : null;
  const isPanelOnly = panelMode === 'first' || panelMode === 'second';

  const [activeNav, setActiveNav] = useState('workspace');
  const [activeExpert, setActiveExpert] = useState('payroll');
  // selectedExpert 用于 composer 里显示带 avatar 的 chip，与 activeExpert 同步但类型不同（object vs id string）
  const [selectedExpert, setSelectedExpert] = useState(expertData.find((e) => e.id === 'payroll'));
  const [activeHistory, setActiveHistory] = useState(null);
  const [workspace, setWorkspace] = useState('启元集团');
  const [project, setProject] = useState('12月度算薪');
  const [leftOpen, setLeftOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 768);
  const [rightOpen, setRightOpen] = useState(false);
  const [rightTab, setRightTab] = useState(null);
  const [rightTabs, setRightTabs] = useState([]);
  const [secondRightOpen, setSecondRightOpen] = useState(false);
  const [secondRightTab, setSecondRightTab] = useState(null);
  const [secondRightTabs, setSecondRightTabs] = useState([]);
  const [dynamicTabCount, setDynamicTabCount] = useState(0);
  const [selectedStep, setSelectedStep] = useState(2);
  const [openMenu, setOpenMenu] = useState(null);
  const [messages, setMessages] = useState(createInitialMessages);
  const [conversations, setConversations] = useState([]); // 历史对话快照
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [blueprintEnabled, setBlueprintEnabled] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [toast, setToast] = useState(null);
  const INITIAL_PANEL_ORDER = ['section', 'first'];
  const initialGrows = computeDefaultGrows(INITIAL_PANEL_ORDER);

  const [sectionGrow, setSectionGrow] = useState(initialGrows.sectionGrow);
  const [secondRightGrow, setSecondRightGrow] = useState(initialGrows.secondRightGrow);
  const [isDraggingSplit, setIsDraggingSplit] = useState(null); // null | 'section' | 'right'
  const draggingRef = useRef(null);
  const [panelOrder, setPanelOrder] = useState(['section', 'first']); // 面板左右顺序
  const draggedPanelRef = useRef(null); // DnD 中被拖的面板 id
  // 用户是否手动拖拽过分隔条调整面板宽度。true → 面板互换位置时保留 grow；false → 重置默认
  const userTunedGrowRef = useRef(false);
  const prevPanelLenRef = useRef(2); // 上一次 panelOrder 长度，用于判断栏数变化

  // 同步 panelOrder 与打开/关闭状态
  useEffect(() => {
    setPanelOrder((prev) => {
      let next = prev.filter((id) => {
        if (id === 'first') return rightOpen;
        if (id === 'second') return secondRightOpen;
        return true; // section 始终存在
      });
      if (rightOpen && !next.includes('first')) next.push('first');
      if (secondRightOpen && !next.includes('second')) {
        // second 默认插在 first 后面
        const firstIdx = next.indexOf('first');
        next.splice(firstIdx >= 0 ? firstIdx + 1 : next.length, 0, 'second');
      }
      return next;
    });
  }, [rightOpen, secondRightOpen]);

  // panelOrder 每次变化（打开/关闭面板、面板互换位置）后：
  // - 栏数变化 → 始终重置为按位置分配的默认值
  // - 栏数不变且用户拖拽过分隔条（userTunedGrowRef=true）→ 保留用户手动调整的 grow
  // - 栏数不变且未调过 → 重置默认
  useEffect(() => {
    const lenChanged = prevPanelLenRef.current !== panelOrder.length;
    prevPanelLenRef.current = panelOrder.length;
    if (userTunedGrowRef.current && !lenChanged) return; // 调过且只是位置互换 → 不动
    userTunedGrowRef.current = false; // 重置默认后，下次就又是"未调过"状态
    const { sectionGrow: s, secondRightGrow: d } = computeDefaultGrows(panelOrder);
    setSectionGrow(s);
    setSecondRightGrow(d);
  }, [panelOrder]);

  // 预生成透明 drag image（只用一次即可）
  const blankDragImageRef = useRef(null);
  const getBlankDragImage = () => {
    if (blankDragImageRef.current) return blankDragImageRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    blankDragImageRef.current = canvas;
    return canvas;
  };

  // === 新窗口面板：主窗口侧 refs ===
  // 当前哪个面板在"新窗口模式"打开，等待新窗口关闭后恢复
  const pendingPanelIdRef = useRef(null);
  // 保存 window.open 返回的 Window 引用，用于轮询 closed
  const openedWindowRef = useRef(null);
  // 新窗口关闭后的清理函数引用（移除 message listener / 清定时器）
  const panelWindowCleanupRef = useRef(null);

  // 关闭新窗口后：清监听 → 重新打开面板 → 入场动画由 RightPanel 的 animate-slide-in 自动触发
  const restorePanelAfterNewWindow = useCallback((panelId) => {
    pendingPanelIdRef.current = null;
    openedWindowRef.current = null;
    if (panelId === 'first') setRightOpen(true);
    else if (panelId === 'second') setSecondRightOpen(true);
  }, []);

  // 新窗口面板：主窗口侧完整流程
  // 离场动画（fly-out）→ 关面板 → 开新窗口 → 监听新窗口关闭（postMessage + 轮询双保险）
  const openPanelInNewWindow = useCallback((panelId, activeTab) => {
    // 防重入：同一面板已在新窗口中打开时不重复触发
    if (pendingPanelIdRef.current === panelId) return;

    // ① 给面板元素加离场动画 class
    const panelEl = document.querySelector(`[data-panel="${panelId}"]`);
    panelEl?.classList.add('animate-fly-out');

    const cleanupAfter = () => {
      panelEl?.classList.remove('animate-fly-out');
    };

    // ② 等离场动画播完（320ms）再真正关面板 + 开新窗口
    window.setTimeout(() => {
      // 先关面板（同时清掉离场动画 class，以免重开时残留）
      cleanupAfter();
      if (panelId === 'first') setRightOpen(false);
      else if (panelId === 'second') setSecondRightOpen(false);

      // ③ 开新窗口（URL 带 panel + tab）
      const params = new URLSearchParams({ panel: panelId });
      if (activeTab && allRightTabsMap[activeTab]) params.set('tab', activeTab);
      const url = `${window.location.pathname}?${params.toString()}`;
      const w = window.open(url, '_blank', `width=${window.screen.availWidth},height=${window.screen.availHeight}`);

      if (!w) {
        // 浏览器拦截 / 打开失败 → 面板重开
        if (panelId === 'first') setRightOpen(true);
        else if (panelId === 'second') setSecondRightOpen(true);
        return;
      }

      // ④ 保存引用，开始监听新窗口关闭
      pendingPanelIdRef.current = panelId;
      openedWindowRef.current = w;

      let restored = false; // 幂等守卫：postMessage 和轮询可能同时触发，只恢复一次
      const markRestored = () => {
        if (restored) return false;
        restored = true;
        return true;
      };

      const restore = () => {
        if (!markRestored()) return;
        restorePanelAfterNewWindow(panelId);
      };

      // 4a. postMessage 监听（新窗口在 beforeunload 时主动发 PANEL_WINDOW_CLOSED）
      const onMessage = (e) => {
        if (e.data === 'PANEL_WINDOW_CLOSED' && pendingPanelIdRef.current === panelId) {
          window.removeEventListener('message', onMessage);
          clearInterval(pollTimer);
          restore();
        }
      };
      window.addEventListener('message', onMessage);

      // 4b. 轮询兜底（有些浏览器 beforeunload 不触发，或 opener 引用失效）
      const pollTimer = setInterval(() => {
        try {
          if (w.closed) {
            clearInterval(pollTimer);
            window.removeEventListener('message', onMessage);
            restore();
          }
        } catch {
          // 跨窗口访问被拦截时也认为已关闭
          clearInterval(pollTimer);
          window.removeEventListener('message', onMessage);
          restore();
        }
      }, 300);

      // 组件卸载时清理（用户关主标签等极端场景）
      panelWindowCleanupRef.current = () => {
        clearInterval(pollTimer);
        window.removeEventListener('message', onMessage);
        cleanupAfter();
      };
    }, 340); // 320ms 动画 + 20ms 余量
  }, [restorePanelAfterNewWindow]);

  // 组件卸载时清理新窗口相关监听 / 定时器
  useEffect(() => {
    return () => {
      panelWindowCleanupRef.current?.();
    };
  }, []);

  // === section 顶栏按钮组溢出检测：空间不足时收进三点菜单 ===
  // 核心思路：右侧容器 clientWidth 永远等于自身内容宽度（被内部按钮撑着），
  // 所以不能用它来判断 header 总宽度是否变化。
  // 改用：header.clientWidth - 左侧内容总宽度 - 按钮/gap = 右侧理论可用宽度
  // 再和隐藏模板的三个按钮自然宽度比较。
  const sectionBtnBarRef = useRef(null);
  const [sectionBtnOverflow, setSectionBtnOverflow] = useState(false);
  const [sectionMenuOpen, setSectionMenuOpen] = useState(false);
  const sectionMenuAnchorRef = useRef(null);
  useEffect(() => {
    const check = () => {
      const tmpl = sectionBtnBarRef.current?.firstElementChild;
      const header = sectionBtnBarRef.current?.closest('header') || document.querySelector('header');
      if (!tmpl || !header) return;

      // 三个按钮自然总宽度（隐藏模板永远渲染，稳定不跳变）
      const naturalW = tmpl.scrollWidth;

      // 左侧内容：h1 + 项目下拉 + 收起导航按钮（如果有）+ gaps
      const h1 = header.querySelector('h1');
      const projectBtn = header.querySelector('button[aria-expanded]');
      const collapseBtn = header.querySelector('button[aria-label*="收起"], button[aria-label*="展开"]');

      const h1W = h1?.getBoundingClientRect().width || 0;
      const projW = projectBtn?.getBoundingClientRect().width || 0;
      const collW = collapseBtn?.getBoundingClientRect().width || 0;

      // header gap：gap-2 sm:gap-3 → 小屏 8px，中屏 12px
      const GAP = window.innerWidth >= 640 ? 12 : 8;

      // 左侧组内 gap：gap-2 sm:gap-4 → 小屏 8px，中屏 16px
      const INNER_GAP = window.innerWidth >= 640 ? 16 : 8;

      // 左侧组总宽度 = h1 + innerGap + projectBtn（收起导航独立在外）
      const leftGroupW = h1W + INNER_GAP + projW;

      // header 总可用宽度 - 左侧全部 - gaps - 收起导航 = 右侧可用宽度
      const headerW = header.clientWidth;
      const availableW = headerW - collW - GAP - leftGroupW - GAP - GAP;

      setSectionBtnOverflow(naturalW > availableW + 2);
    };

    // 观察隐藏模板（sm 断点变化 → scrollWidth 跳变）
    const roTmpl = new ResizeObserver(check);
    if (sectionBtnBarRef.current) roTmpl.observe(sectionBtnBarRef.current);

    // 观察整个 header（窗口 resize / 分栏 flex 变化）
    const headerEl = sectionBtnBarRef.current?.closest('header') || document.querySelector('header');
    if (headerEl) {
      const roHeader = new ResizeObserver(check);
      roHeader.observe(headerEl);
      // 同时观察 header 的父子（section flex grow 变化会影响 header 宽度）
      const section = headerEl.closest('section, aside');
      if (section) roHeader.observe(section);
    }

    // sm 断点切换 → 对话按钮 hidden sm:flex 生效
    const mq = window.matchMedia('(min-width: 640px)');
    const onSmChange = () => setTimeout(check, 0);
    mq.addEventListener('change', onSmChange);

    // 面板开合 → 右侧空间变化
    const checkTimer = setInterval(check, 500); // 兜底

    check();
    return () => {
      roTmpl.disconnect();
      mq.removeEventListener('change', onSmChange);
      clearInterval(checkTimer);
    };
  }, []);
  // 点击三点菜单外部关闭
  useEffect(() => {
    if (!sectionMenuOpen) return;
    const onClickOutside = (e) => {
      if (sectionMenuAnchorRef.current && !sectionMenuAnchorRef.current.contains(e.target)) {
        setSectionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [sectionMenuOpen]);

  // 面板拖拽互换位置
  const [draggingPanel, setDraggingPanel] = useState(null); // 当前被拖的面板 id
  const [dragOverPanel, setDragOverPanel] = useState(null);  // 当前悬停的目标面板 id
  const [hoveredHeaderPanel, setHoveredHeaderPanel] = useState(null); // 鼠标进入顶部栏的面板 id
  const [dropBouncePanel, setDropBouncePanel] = useState(null); // 刚接收到 drop 的面板，触发 280ms 落定动画
  const handlePanelDragStart = (panelId, e) => {
    draggedPanelRef.current = panelId;
    setDraggingPanel(panelId);
    setHoveredHeaderPanel(null); // 进入拖拽态立即清掉 header 预备态，避免叠层渲染
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', panelId); } catch {}
    // 换 1x1 透明 canvas 作为 ghost — 浏览器不再绘制源 DOM 副本，
    // 源面板的 opacity 完全由我们自己的 className 控制，消除"源+ghost"双重闪烁
    try { e.dataTransfer.setDragImage(getBlankDragImage(), 0, 0); } catch {}
  };
  const handlePanelDragEnter = (panelId, e) => {
    e.preventDefault();
    if (!draggedPanelRef.current || draggedPanelRef.current === panelId) return;
    setDragOverPanel((prev) => (prev === panelId ? prev : panelId));
  };
  const handlePanelDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };
  const handlePanelDragLeave = (panelId, e) => {
    // dragleave 会把子元素的离开事件冒泡上来 —— 用 relatedTarget 判断鼠标是否真的离开面板。
    // 如果 relatedTarget 仍在当前 panel 元素内，说明只是在面板内部换了个子元素，不清空 over。
    const related = e.relatedTarget;
    if (related && typeof related.closest === 'function') {
      const stillInPanel = related.closest('section[aria-label="专家对话"], aside[aria-label="工作流程与产物"]');
      if (stillInPanel && stillInPanel === e.currentTarget) return;
    }
    setDragOverPanel((prev) => (prev === panelId ? null : prev));
  };
  const handlePanelDrop = (targetId, e) => {
    e.preventDefault();
    const sourceId = draggedPanelRef.current;
    draggedPanelRef.current = null;
    // 一次性清空所有拖拽态 —— 避免分批渲染产生中间闪烁帧
    setDraggingPanel(null);
    setDragOverPanel(null);
    setHoveredHeaderPanel(null);
    if (!sourceId || sourceId === targetId) return;
    setPanelOrder((prev) => {
      const next = [...prev];
      const srcIdx = next.indexOf(sourceId);
      const tgtIdx = next.indexOf(targetId);
      if (srcIdx === -1 || tgtIdx === -1) return prev;
      next.splice(srcIdx, 1);
      next.splice(tgtIdx, 0, sourceId);
      return next;
    });
    // 目标面板落定反馈 —— 短暂弹一下
    setDropBouncePanel(targetId);
    window.setTimeout(() => setDropBouncePanel((prev) => (prev === targetId ? null : prev)), 360);
  };
  const handlePanelDragEnd = () => {
    draggedPanelRef.current = null;
    // 同样批量清空，避免 esc / 拖到浏览器外等取消场景闪烁
    setDraggingPanel(null);
    setDragOverPanel(null);
    setHoveredHeaderPanel(null);
  };

  // 顶栏里只有「非交互区域」才唤起面板边框；悬停在按钮/输入等交互元素上时不唤起
  const HEADER_INTERACTIVE_SELECTOR = 'button, a, input, textarea, select, [role="button"], [role="menuitem"], [contenteditable="true"]';
  const handleHeaderHoverMove = (panelId, event) => {
    // 拖拽过程中彻底关闭 header 预备态更新 —— 拖起后鼠标在 header 区域移动，
    // mousemove 还会持续触发 setState → 整面板 className 抖动
    if (draggedPanelRef.current) return;
    const hitInteractive = event.target?.closest?.(HEADER_INTERACTIVE_SELECTOR);
    const next = hitInteractive ? null : panelId;
    setHoveredHeaderPanel((prev) => (prev === next ? prev : next));
  };

  // iframe 单面板模式：自动打开对应面板 + 隐藏导航 + 处理关闭 postMessage + 关闭前通知 opener
  useEffect(() => {
    if (!isPanelOnly) return;
    setLeftOpen(false);
    setSectionGrow(0);
    setSecondRightGrow(0);
    // 新窗口只还原主窗口里当前聚焦的那个页面（tab）
    const initialTab = new URLSearchParams(window.location.search).get('tab');
    const validTab = initialTab && allRightTabsMap[initialTab] ? initialTab : null;
    if (panelMode === 'first') {
      setRightOpen(true);
      setSecondRightOpen(false);
      setSecondRightGrow(0);
      if (validTab) {
        setRightTabs([validTab]);
        setRightTab(validTab);
      }
    } else if (panelMode === 'second') {
      setRightOpen(false);
      setSecondRightOpen(true);
      if (validTab) {
        setSecondRightTabs([validTab]);
        setSecondRightTab(validTab);
      }
    }
    // postMessage 监听：父窗口请求关闭
    const parentCloseHandler = (e) => {
      if (e.data === 'CLOSE_PANEL_WINDOW') window.close();
    };
    window.addEventListener('message', parentCloseHandler);

    // 新窗口关闭前（用户点 X / Ctrl+W / beforeunload）主动通知 opener：
    // 主窗口收到后会把面板丝滑恢复。同时监听 pagehide 作为 Safari / 移动端等补充。
    const notifyParentClose = () => {
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage('PANEL_WINDOW_CLOSED', '*');
        }
      } catch {
        // 跨窗口安全限制下忽略
      }
    };
    window.addEventListener('beforeunload', notifyParentClose);
    window.addEventListener('pagehide', notifyParentClose);

    return () => {
      window.removeEventListener('message', parentCloseHandler);
      window.removeEventListener('beforeunload', notifyParentClose);
      window.removeEventListener('pagehide', notifyParentClose);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // 左/右栏开合动画期间临时裁剪溢出，避免内容先于宽度变化溢出
  const [leftAnimating, setLeftAnimating] = useState(false);
  const [rightAnimating, setRightAnimating] = useState(false);
  useEffect(() => {
    setLeftAnimating(true);
    const timer = setTimeout(() => setLeftAnimating(false), 360);
    return () => clearTimeout(timer);
  }, [leftOpen]);
  useEffect(() => {
    setRightAnimating(true);
    const timer = setTimeout(() => setRightAnimating(false), 360);
    return () => clearTimeout(timer);
  }, [rightOpen]);
  const messageEndRef = useRef(null);
  const replyTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const chatScrollRef = useRef(null);
  const [chatScroll, setChatScroll] = useState({ canUp: false, canDown: false });
  const spotRef = useRef(null);

  // 左侧卡片内的跟随光标径向光斑，直接写 CSS 变量避免高频 setState
  const handleSpotMove = (event) => {
    const el = spotRef.current;
    if (!el) return;
    const rect = event.currentTarget.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    el.style.setProperty('--spot-o', '1');
  };

  const handleSpotLeave = () => {
    spotRef.current?.style.setProperty('--spot-o', '0');
  };

  const updateChatScroll = () => {
    const el = chatScrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    setChatScroll({
      canUp: scrollTop > 2,
      canDown: scrollTop < scrollHeight - clientHeight - 2,
    });
  };

  // 内容或容器高度变化时重新判断消息区是否可上下滚动
  useEffect(() => {
    updateChatScroll();
    const el = chatScrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => updateChatScroll());
    ro.observe(el);
    return () => ro.disconnect();
  }, [messages.length, isTyping, sectionGrow, rightOpen, leftOpen]);

  const showToast = (message) => {
    window.clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  };

  useEffect(() => {
    const sidebarQuery = window.matchMedia('(min-width: 768px)');
    const handleSidebar = (event) => setLeftOpen(event.matches);
    sidebarQuery.addEventListener('change', handleSidebar);
    return () => {
      sidebarQuery.removeEventListener('change', handleSidebar);
      window.clearTimeout(replyTimerRef.current);
      window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isTyping]);

  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key !== 'Escape') return;
      setOpenMenu(null);
      if (window.innerWidth < 1280) setRightOpen(false);
      if (window.innerWidth < 768) setLeftOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

  // 分隔条通用拖拽处理 —— 纯 clientX 计算 + 禁用 transition，根治抖动
  useEffect(() => {
    if (!isDraggingSplit) return;

    const dragInfo = draggingRef.current;
    if (!dragInfo) return;
    const { pointerId, startX, pxPerGrow, primary, secondary, sign,
            startPrimary, startS, startD, secondOpen, minPrimary, maxPrimary } = dragInfo;

    const mainEl = document.querySelector('main');
    mainEl?.classList.add('no-transition');

    // 预取元素引用，拖拽中纯 DOM 操作
    const sectionEl = document.querySelector('section[aria-label="专家对话"]');
    const aside1El = document.querySelector('aside[aria-label="工作流程与产物"][data-panel="first"]');
    const aside2El = document.querySelector('aside[aria-label="工作流程与产物"][data-panel="second"]');
    const totalGrow = GROW.total;

    let rafId = null;
    let latestClientX = startX;
    let finalS = startS;
    let finalD = startD;

    const commit = () => {
      rafId = null;
      const deltaX = (latestClientX - startX) * sign;
      let nextPrimary = startPrimary + deltaX / pxPerGrow;
      nextPrimary = Math.max(minPrimary, Math.min(maxPrimary, nextPrimary));
      // 分隔条两侧互相让步：主面板变化的量，由次面板反向吃掉
      const shift = nextPrimary - startPrimary;
      const nextS = primary === 'section'
        ? nextPrimary
        : (secondary === 'section' ? startS - shift : startS);
      const nextD = primary === 'second'
        ? nextPrimary
        : (secondary === 'second' ? startD - shift : startD);
      finalS = nextS;
      finalD = nextD;

      // 三个面板按 grow 身份更新，与视觉顺序无关。
      // aside1 的 grow 必须与 React 渲染口径完全一致：second 未打开时不参与分配，
      // 否则三栏 grow 之和会偏离 10，导致面板宽度与鼠标位移不成正比（拖起来「不跟手」）。
      if (sectionEl) sectionEl.style.flex = `${nextS} 1 0%`;
      if (aside2El) aside2El.style.flex = `${nextD} 1 0%`;
      if (aside1El) aside1El.style.flex = `${totalGrow - nextS - (secondOpen ? nextD : 0)} 1 0%`;
    };

    const onMove = (event) => {
      latestClientX = event.clientX;
      if (rafId === null) rafId = requestAnimationFrame(commit);
    };
    const onUp = (event) => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      mainEl?.classList.remove('no-transition');
      // 一次性提交最终值
      setSectionGrow((prev) => (finalS === prev ? prev : finalS));
      setSecondRightGrow((prev) => (finalD === prev ? prev : finalD));
      userTunedGrowRef.current = true; // 用户手动调过 grow，面板互换时保留
      setIsDraggingSplit(null);
      draggingRef.current = null;
      try { event.currentTarget?.releasePointerCapture?.(pointerId); } catch {}
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.body.style.webkitUserSelect = 'none';

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      document.body.style.webkitUserSelect = '';
      if (rafId !== null) cancelAnimationFrame(rafId);
      mainEl?.classList.remove('no-transition');
    };
  }, [isDraggingSplit]);

  const toggleLeft = () => {
    setLeftOpen((open) => !open);
    if (window.innerWidth < 768) setRightOpen(false);
  };

  const toggleRight = (tab) => {
    if (tab) {
      // 带 tab 参数：确保 tab 在已打开列表里 → 激活它 → 打开右栏
      setRightTabs((tabs) => (tabs.includes(tab) ? tabs : [...tabs, tab]));
      setRightTab(tab);
      setRightOpen(true);
    } else {
      setRightOpen((open) => !open);
      if (window.innerWidth < 1280) setLeftOpen(false);
    }
  };

  const closeRightTab = (tabId) => {
    setRightTabs((tabs) => {
      const idx = tabs.indexOf(tabId);
      const next = tabs.filter((t) => t !== tabId);
      if (rightTab === tabId) {
        if (next.length === 0) {
          setRightTab(null);
        } else {
          const switchTo = next[Math.max(0, idx - 1)];
          setRightTab(switchTo);
        }
      }
      return next;
    });
  };

  const addRightTab = () => {
    setDynamicTabCount((c) => {
      const nextCount = c + 1;
      const newId = `custom-${nextCount}`;
      const newTab = { id: newId, label: `自定义 ${nextCount}` };
      // 注入到 map 里
      allRightTabsMap[newId] = newTab;
      setRightTabs((tabs) => [...tabs, newId]);
      setRightTab(newId);
      setRightOpen(true);
      return nextCount;
    });
  };

  const toggleSecondRight = (tab) => {
    if (tab) {
      setSecondRightTabs((tabs) => (tabs.includes(tab) ? tabs : [...tabs, tab]));
      setSecondRightTab(tab);
      setSecondRightOpen(true);
    } else {
      setSecondRightOpen((open) => !open);
    }
  };

  const openEmptySecondRight = () => {
    setSecondRightTabs([]);
    setSecondRightTab(null);
    setSecondRightOpen(true);
  };

  const openEmptyFirstRight = () => {
    setRightTabs([]);
    setRightTab(null);
    setRightOpen(true);
  };

  const closeSecondRightTab = (tabId) => {
    setSecondRightTabs((tabs) => {
      const idx = tabs.indexOf(tabId);
      const next = tabs.filter((t) => t !== tabId);
      if (secondRightTab === tabId) {
        if (next.length === 0) {
          setSecondRightTab(null);
        } else {
          const switchTo = next[Math.max(0, idx - 1)];
          setSecondRightTab(switchTo);
        }
      }
      return next;
    });
  };

  const addSecondRightTab = () => {
    setDynamicTabCount((c) => {
      const nextCount = c + 1;
      const newId = `custom-${nextCount}`;
      const newTab = { id: newId, label: `自定义 ${nextCount}` };
      allRightTabsMap[newId] = newTab;
      setSecondRightTabs((tabs) => [...tabs, newId]);
      setSecondRightTab(newId);
      setSecondRightOpen(true);
      return nextCount;
    });
  };

  const handleExpertChange = (expert) => {
    setActiveExpert(expert.id);
    setSelectedExpert(expert);
    setActiveHistory(null);
    // 追加该专家的欢迎语，保留之前所有对话
    setMessages((prev) => [
      ...prev,
      { id: `welcome-${expert.id}-${Date.now()}`, role: 'assistant', content: getExpertWelcome(expert.id), expertId: expert.id },
    ]);
    if (window.innerWidth < 768) setLeftOpen(false);
  };

  const handleHistoryChange = (item) => {
    setActiveHistory(item.id);
    setMessages([
      { id: `history-${item.id}`, role: 'user', content: item.title, expertId: activeExpert },
      { id: `history-answer-${item.id}`, role: 'assistant', content: getMockResponse(item.title, activeExpert), expertId: activeExpert },
    ]);
    if (window.innerWidth < 768) setLeftOpen(false);
  };

  const handleNewTask = () => {
    // 把当前对话存到历史快照（如果有真实用户消息）
    const hasRealMessages = messages.some((m) => m.id.startsWith('user-') || m.id.startsWith('history-'));
    if (hasRealMessages) {
      const snapshotId = `conv-${Date.now()}`;
      const firstUser = messages.find((m) => m.role === 'user');
      setConversations((prev) => [
        {
          id: snapshotId,
          title: firstUser ? firstUser.content.slice(0, 20) : '历史任务',
          messages: [...messages],
          createdAt: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev,
      ]);
    }
    // 新任务：完全空白，composer 配置也重置（包括专家 chip）
    setMessages(createNewConversation());
    setInput('');
    setAttachment(null);
    setIsTyping(false);
    setSelectedExpert(null);
    showToast('已创建新任务');
  };

  const handleSend = (question) => {
    const content = question || `请分析附件：${attachment}`;
    const expertId = selectedExpert?.id ?? null;
    const userMessage = { id: `user-${Date.now()}`, role: 'user', content, expertId };
    setMessages((current) => [...current, userMessage]);
    setInput('');
    setAttachment(null);
    setIsTyping(true);
    replyTimerRef.current = window.setTimeout(() => {
      setMessages((current) => [...current, {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: getMockResponse(content, activeExpert),
        expertId,
      }]);
      setIsTyping(false);
    }, 1000);
  };

  const handleStop = () => {
    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current);
      replyTimerRef.current = null;
    }
    setIsTyping(false);
    showToast('已停止生成');
  };

  const renderDivider = (leftId, rightId) => {
    if (isPanelOnly) return null;

    // 分隔条两侧的面板互相让步：把一侧拖宽的同时，另一侧等量变窄。
    // 'first' 的 grow 由另外两个推导，不能直接改，因此：
    // - 一侧是 first → 只调整另一侧（first 自动反向变化）
    // - 两侧都不是 first → 同时调整两侧（一个增、一个减，first 保持不变）
    const leftIsFirst = leftId === 'first';
    const rightIsFirst = rightId === 'first';
    let primary, secondary, sign;
    if (leftIsFirst) {
      primary = rightId;
      secondary = null;
      sign = -1; // first 在左侧：向右拖是 first 变宽、右侧面板变窄
    } else if (rightIsFirst) {
      primary = leftId;
      secondary = null;
      sign = 1; // first 在右侧：向右拖是左侧面板变宽
    } else {
      primary = leftId;
      secondary = rightId;
      sign = 1; // 两侧都不是 first：左侧变宽、右侧变窄
    }
    if (primary !== 'section' && primary !== 'second') return null;
    if (secondary && secondary !== 'section' && secondary !== 'second') return null;

    const dividerKey = `${leftId}-${rightId}`;
    const dividerOrder = Math.min(panelOrder.indexOf(leftId), panelOrder.indexOf(rightId));
    const isDragging = isDraggingSplit === dividerKey;

    const TOTAL_GROW = GROW.total;
    const MIN_GROW = GROW.min;

    return (
      <div
        key={`divider-${leftId}-${rightId}`}
        role="separator"
        aria-orientation="vertical"
        aria-label="拖拽调整面板宽度"
        style={{ order: dividerOrder }}
        onPointerDown={(event) => {
          const startS = sectionGrow;
          const startD = secondRightGrow;
          const startPrimary = primary === 'section' ? startS : startD;
          const primaryEl = document.querySelector(
            primary === 'section' ? 'section[aria-label="专家对话"]' : 'aside[data-panel="second"]'
          );
          const primaryWidth = primaryEl?.getBoundingClientRect().width ?? (primary === 'section' ? 400 : 300);
          const pxPerGrow = Math.max(20, primaryWidth / Math.max(1, startPrimary));

          let minPrimary = MIN_GROW;
          let maxPrimary;
          if (!secondary) {
            // 只调一个面板，另一个不动，剩余空间由 first 吸收
            maxPrimary = primary === 'section'
              ? (secondRightOpen ? TOTAL_GROW - startD : TOTAL_GROW) - MIN_GROW
              : TOTAL_GROW - startS - MIN_GROW;
          } else {
            // 两个面板此消彼长，grow 之和保持不变，各自都要留出最小宽度
            const sum = startS + startD;
            maxPrimary = Math.min(sum, TOTAL_GROW - MIN_GROW) - MIN_GROW;
          }
          // 起始值一定落在可拖范围内，避免按下后第一帧被 clamp 硬拽造成跳变
          minPrimary = Math.min(minPrimary, startPrimary);
          maxPrimary = Math.max(maxPrimary, startPrimary);

          draggingRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            pxPerGrow,
            primary,
            secondary,
            sign,
            startPrimary,
            startS,
            startD,
            secondOpen: secondRightOpen,
            minPrimary,
            maxPrimary,
          };
          try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
          setIsDraggingSplit(dividerKey);
        }}
        className={`group relative hidden h-full shrink-0 cursor-col-resize -mx-[3px] transition-[width,margin,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] xl:flex items-center w-0 ${
          isDragging ? 'opacity-100' : 'opacity-0 hover:opacity-100'
        }`}
      >
        <div className="absolute inset-y-2 left-1/2 w-px -translate-x-1/2 bg-transparent group-hover:bg-primary/30 transition-colors" />
        <div className={`absolute left-1/2 top-1/2 h-10 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary transition-opacity ${isDragging ? 'opacity-100 scale-110' : 'opacity-0 group-hover:opacity-100'}`} />
        {isDragging && <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[6px] bg-primary/5 rounded-full" />}
      </div>
    );
  };

  const panelElements = [];
  // 只有一个面板时没有可互换的对象，关闭所有拖拽换位相关的交互与视觉
  const swapEnabled = !isPanelOnly && panelOrder.length > 1;

  // 面板拖拽视觉状态的统一判定：
  // - panel-source  → 被拖的源面板（下沉、缩小、大阴影、蓝色光圈）
  // - panel-target  → 悬停目标（微放大、蓝色高亮、内部指示条）
  // - panel-dim     → 非源非目标的其他面板主动降低存在感
  // - panel-drop-bounce → 刚接收到 drop 的面板的落定弹跳反馈
  // 未开启拖拽时，只响应 header 预备态（轻微背景提示"可以抓"）
  const getPanelDragClasses = (panelId, extra = []) => {
    const dragging = draggingPanel !== null;
    const isDragging = draggingPanel === panelId;
    const isOver = dragOverPanel === panelId;
    const isOtherDragging = dragging && !isDragging && !isOver;
    const isDropBounce = dropBouncePanel === panelId;
    const isHeaderHover = swapEnabled && hoveredHeaderPanel === panelId;
    return [
      // transition 控制：拖拽中/结束帧禁用，避免 box-shadow/scale 与拖动手势打架
      dragging || isOver ? 'transition-none' : 'transition-[box-shadow,transform] duration-160',
      isDragging ? 'panel-source' : '',
      isOver ? 'panel-target' : '',
      !isDragging && !isOver && isOtherDragging ? 'panel-dim' : '',
      isDropBounce ? 'panel-drop-bounce' : '',
      ...extra,
    ].filter(Boolean).join(' ');
  };

  // Header（拖拽抓手）的预备态：鼠标 hover 在 header 时，给个微弱底色+光标
  const getHeaderDragClasses = (panelId, extra = []) => {
    const isHeaderHover = swapEnabled && hoveredHeaderPanel === panelId;
    return [
      swapEnabled ? 'cursor-move select-none' : '',
      isHeaderHover ? 'header-drag-ready' : '',
      ...extra,
    ].filter(Boolean).join(' ');
  };
  for (let i = 0; i < panelOrder.length; i++) {
    const id = panelOrder[i];
    if (id === 'section') {
      if (isPanelOnly) continue;
      panelElements.push(
        <section
          key="section"
          className={getPanelDragClasses('section', [
            'panel relative flex min-w-0 flex-col gap-4 rounded-2xl p-3 sm:p-4',
          ])}
          style={{ flex: sectionGrow ? `${sectionGrow} 1 0%` : '1 1 auto', minWidth: 0, order: i }}
          aria-label="专家对话"
          onDragEnter={swapEnabled ? (e) => handlePanelDragEnter('section', e) : undefined}
          onDragOver={swapEnabled ? handlePanelDragOver : undefined}
          onDragLeave={swapEnabled ? (e) => handlePanelDragLeave('section', e) : undefined}
          onDrop={swapEnabled ? (e) => handlePanelDrop('section', e) : undefined}
        >
          <header
            className={getHeaderDragClasses('section', [
              'relative z-30 flex min-h-10 shrink-0 items-center gap-2 sm:gap-3',
            ])}
            draggable={swapEnabled}
            onDragStart={swapEnabled ? (e) => handlePanelDragStart('section', e) : undefined}
            onDragEnd={swapEnabled ? handlePanelDragEnd : undefined}
            onMouseMove={swapEnabled ? (e) => handleHeaderHoverMove('section', e) : undefined}
            onMouseLeave={swapEnabled ? () => setHoveredHeaderPanel(null) : undefined}
          >
            {i === 0 && (
              <IconButton
                label={leftOpen ? '收起导航' : '展开导航'}
                icon={<DesignIcon name="svg_c6313bc0.svg" className={`h-[18px] w-[18px] transition-transform ${leftOpen ? 'rotate-180' : ''}`} />}
                onClick={toggleLeft}
              />
            )}
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-4">
              <h1 className="shrink-0 text-base font-bold leading-6 text-[#333]">{workspace}</h1>
              <div className="relative hidden min-[420px]:block">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setOpenMenu((menu) => menu === 'project' ? null : 'project');
                  }}
                  className="flex max-w-[190px] items-center gap-2 rounded-[80px] bg-primary/10 px-3 py-2 text-primary sm:px-4"
                  aria-expanded={openMenu === 'project'}
                >
                  <span className="truncate text-sm leading-[22px]">{project}</span>
                  <DesignIcon name="svg_79f34d28.svg" className={`h-[9px] w-[9px] shrink-0 transition-transform ${openMenu === 'project' ? 'rotate-90' : ''}`} />
                </button>
                {openMenu === 'project' && (
                  <div className="absolute left-0 top-full z-[80] mt-2 w-56 animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-2 shadow-panel">
                    {projectData.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setProject(item);
                          setOpenMenu(null);
                          showToast(`已切换至${item}`);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm text-ink hover:bg-[#F0F5FF]"
                      >
                        {item}
                        {project === item && <Check className="h-4 w-4 text-primary" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* 真实显示：纯条件渲染 —— overflow=true 只显示三点菜单，overflow=false 只显示三个按钮。
                两者互斥，不重叠不挤压。*/}
            <div className="ml-auto flex min-w-0 items-center gap-0.5 sm:gap-2">
              {sectionBtnOverflow ? (
                // 空间不足 → 三点菜单
                <div ref={sectionMenuAnchorRef} className="relative">
                  <IconButton
                    label="更多"
                    icon={<MoreHorizontal className="h-[18px] w-[18px]" />}
                    onClick={() => setSectionMenuOpen((v) => !v)}
                    onMouseEnter={() => setSectionMenuOpen(true)}
                    className={sectionMenuOpen ? 'bg-primary/10 text-primary' : ''}
                  />
                  {sectionMenuOpen && (
                    <div className="absolute right-0 top-full z-[90] mt-1.5 w-[160px] animate-fade-up rounded-xl border border-[#E9EDF7] bg-white p-1 shadow-panel">
                      <button type="button" onClick={() => { toggleRight('workflow'); setSectionMenuOpen(false); }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-[#41475E] transition-colors hover:bg-[#F4F6FB]">
                        <img src="/asset/icons/svg_da03343c.svg" className="h-4 w-4" alt="" />流程
                      </button>
                      <button type="button" onClick={() => { toggleRight('chat'); setSectionMenuOpen(false); }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-[#41475E] transition-colors hover:bg-[#F4F6FB]">
                        <img src="/asset/icons/svg_2fbce20c.svg" className="h-4 w-4" alt="" />对话
                      </button>
                      <button type="button" onClick={() => { toggleRight('artifact'); setSectionMenuOpen(false); }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] text-[#41475E] transition-colors hover:bg-[#F4F6FB]">
                        <img src="/asset/icons/svg_3f13e32d.svg" className="h-4 w-4" alt="" />产物
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                // 空间充足 → 三个按钮
                <div className="flex items-center gap-0.5 rounded-[80px] px-1 backdrop-blur-[10px] sm:gap-2 sm:px-2">
                  <IconButton label="流程" icon="svg_da03343c.svg" onClick={() => toggleRight('workflow')} />
                  <IconButton label="对话" icon="svg_2fbce20c.svg" onClick={() => toggleRight('chat')} className="hidden sm:flex" />
                  <IconButton label="产物" icon="svg_3f13e32d.svg" onClick={() => toggleRight('artifact')} />
                </div>
              )}
            </div>
            {/* 展开右栏按钮独立在外层容器之外，不参与溢出检测 */}
            {!rightOpen && !secondRightOpen && (
              <IconButton label="展开右栏" icon="svg_4be71c22.svg" onClick={() => toggleRight()} />
            )}
            {/* ========== 隐藏测量模板 ==========
                永远渲染三个按钮的"纯尺寸副本"，position:fixed 移出视口。
                它唯一的用途是提供稳定的 scrollWidth 值，让 ResizeObserver
                能比较"三个按钮自然宽度"vs"header 可用宽度"。
                真实显示部分（上面那个 div）用条件渲染，两套完全解耦。*/}
            <div ref={sectionBtnBarRef} className="pointer-events-none fixed -left-[9999px] top-0">
              <div className="flex shrink-0 items-center gap-0.5 rounded-[80px] px-1 sm:gap-2 sm:px-2">
                <IconButton label="流程" icon="svg_da03343c.svg" onClick={() => {}} />
                <IconButton label="对话" icon="svg_2fbce20c.svg" onClick={() => {}} className="hidden sm:flex" />
                <IconButton label="产物" icon="svg_3f13e32d.svg" onClick={() => {}} />
              </div>
            </div>
          </header>
          <div className="mx-auto w-full max-w-[1200px] min-h-0 flex-1 flex-col flex">
            <div className="relative min-h-0 flex-1">
              <div
                ref={chatScrollRef}
                onScroll={updateChatScroll}
                className="soft-scrollbar h-full overflow-y-auto px-0 py-4 sm:px-[30px]"
              >
                <div className="relative mb-8 h-[22px] shrink-0">
                  <div className="absolute inset-x-0 top-1/2 border-t border-[#E9EDF7]" />
                  <div className="absolute left-0 top-0 max-w-[calc(100%-16px)] rounded bg-white px-2 sm:left-4 sm:px-4">
                    <p className="truncate text-xs leading-[22px] text-[#41475E]/50 sm:text-sm">
                      {workspace} · {project} · 业务场景共 {workflowData.length} 个环节 · 当前{' '}
                      {workflowData.find((step) => step.id === selectedStep)?.title}
                    </p>
                  </div>
                </div>
                <div className="space-y-8">
                  {messages.map((message) => <ChatMessage key={message.id} message={message} />)}
                  {isTyping && <TypingMessage expertAvatar={selectedExpert?.avatar} />}
                  <div ref={messageEndRef} />
                </div>
              </div>
              {chatScroll.canUp && (
                <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-3 bg-gradient-to-b from-white to-transparent" />
              )}
              {chatScroll.canDown && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-3 bg-gradient-to-t from-white to-transparent" />
              )}
            </div>
            <ChatComposer
              input={input}
              setInput={setInput}
              attachment={attachment}
              setAttachment={setAttachment}
              blueprintEnabled={blueprintEnabled}
              setBlueprintEnabled={setBlueprintEnabled}
              isTyping={isTyping}
              onSend={handleSend}
              onStop={handleStop}
              showToast={showToast}
              prompts={promptByWorkspace[workspace] ?? promptData}
              selectedExpert={selectedExpert}
              onSelectedExpertChange={setSelectedExpert}
              onExpertSelect={handleExpertChange}
            />
          </div>
        </section>
      );
    } else if (id === 'first') {
      if (!rightOpen) continue;
      panelElements.push(
        <RightPanel
          key="first"
          data-panel="first"
          panelId="first"
          open={true}
          animating={!secondRightOpen && rightAnimating}
          rightTab={rightTab}
          setRightTab={setRightTab}
          rightTabs={rightTabs}
          closeRightTab={closeRightTab}
          addRightTab={addRightTab}
          openTab={toggleRight}
          selectedStep={selectedStep}
          setSelectedStep={setSelectedStep}
          onClose={() => setRightOpen(false)}
          showToast={showToast}
          style={{ flex: isPanelOnly ? '1 1 0%' : `${GROW.total - sectionGrow - (secondRightOpen ? secondRightGrow : 0)} 1 0%`, minWidth: 0, borderRadius: isPanelOnly ? 0 : undefined, order: i }}
          splitEnabled={!secondRightOpen}
          onSplitClick={openEmptySecondRight}
          panelMode={isPanelOnly}
          dragClass={getPanelDragClasses('first')}
          headerClass={getHeaderDragClasses('first')}
          headerDraggable={swapEnabled}
          onHeaderDragStart={swapEnabled ? (e) => handlePanelDragStart('first', e) : undefined}
          onHeaderDragEnd={swapEnabled ? handlePanelDragEnd : undefined}
          onHeaderMouseMove={swapEnabled ? (e) => handleHeaderHoverMove('first', e) : undefined}
          onHeaderMouseLeave={swapEnabled ? () => setHoveredHeaderPanel(null) : undefined}
          onDragEnter={swapEnabled ? (e) => handlePanelDragEnter('first', e) : undefined}
          onDragOver={swapEnabled ? handlePanelDragOver : undefined}
          onDragLeave={swapEnabled ? (e) => handlePanelDragLeave('first', e) : undefined}
          onDrop={swapEnabled ? (e) => handlePanelDrop('first', e) : undefined}
          showCollapseNav={!isPanelOnly && i === 0}
          leftNavOpen={leftOpen}
          onCollapseNav={toggleLeft}
          onOpenInNewWindow={openPanelInNewWindow}
        />
      );
    } else if (id === 'second') {
      if (!secondRightOpen) continue;
      panelElements.push(
        <RightPanel
          key="second"
          data-panel="second"
          panelId="second"
          open={true}
          animating={false}
          rightTab={secondRightTab}
          setRightTab={setSecondRightTab}
          rightTabs={secondRightTabs}
          closeRightTab={closeSecondRightTab}
          addRightTab={addSecondRightTab}
          openTab={toggleSecondRight}
          selectedStep={selectedStep}
          setSelectedStep={setSelectedStep}
          onClose={() => setSecondRightOpen(false)}
          showToast={showToast}
          style={{ flex: isPanelOnly ? '1 1 0%' : `${secondRightGrow} 1 0%`, minWidth: 0, borderRadius: isPanelOnly ? 0 : undefined, order: i }}
          splitEnabled={!rightOpen}
          onSplitClick={openEmptyFirstRight}
          panelMode={isPanelOnly}
          dragClass={getPanelDragClasses('second')}
          headerClass={getHeaderDragClasses('second')}
          headerDraggable={swapEnabled}
          onHeaderDragStart={swapEnabled ? (e) => handlePanelDragStart('second', e) : undefined}
          onHeaderDragEnd={swapEnabled ? handlePanelDragEnd : undefined}
          onHeaderMouseMove={swapEnabled ? (e) => handleHeaderHoverMove('second', e) : undefined}
          onHeaderMouseLeave={swapEnabled ? () => setHoveredHeaderPanel(null) : undefined}
          onDragEnter={swapEnabled ? (e) => handlePanelDragEnter('second', e) : undefined}
          onDragOver={swapEnabled ? handlePanelDragOver : undefined}
          onDragLeave={swapEnabled ? (e) => handlePanelDragLeave('second', e) : undefined}
          onDrop={swapEnabled ? (e) => handlePanelDrop('second', e) : undefined}
          showCollapseNav={!isPanelOnly && i === 0}
          leftNavOpen={leftOpen}
          onCollapseNav={toggleLeft}
          onOpenInNewWindow={openPanelInNewWindow}
        />
      );
    }
    if (i < panelOrder.length - 1) {
      const divider = renderDivider(id, panelOrder[i + 1]);
      if (divider) panelElements.push(divider);
    }
  }

  return (
    <main
      className={[
        'flex h-[100dvh] min-h-[620px] w-full overflow-hidden bg-canvas bg-cover bg-center bg-no-repeat text-ink',
        isPanelOnly ? 'gap-0 p-0' : 'gap-[6px] p-3',
      ].join(' ')}
      style={{ backgroundImage: isPanelOnly ? 'none' : 'url(/asset/images/bg-space.png)' }}
      onClick={() => setOpenMenu(null)}
    >
      {!isPanelOnly && (
      <div
        className={[
          'relative flex min-h-0 shrink-0 items-start transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          leftOpen ? 'w-16 opacity-100 sm:w-20 md:w-[340px]' : 'pointer-events-none -mr-[6px] w-0 opacity-0',
          leftAnimating ? 'overflow-hidden' : 'overflow-visible',
        ].join(' ')}
        onMouseMove={handleSpotMove}
        onMouseLeave={handleSpotLeave}
      >
          <div
            ref={spotRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[60] rounded-xl opacity-[var(--spot-o,0)] transition-opacity duration-300"
            style={{
              background:
                'radial-gradient(200px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(0, 47, 167, 0.07), rgba(0, 47, 167, 0.02) 45%, transparent 70%)',
            }}
          />
          <PrimaryNavigation
            activeNav={activeNav}
            onChange={(item) => {
              setActiveNav(item.id);
              if (item.id !== 'workspace') showToast(`已切换至${item.label}（演示）`);
            }}
            onAvatarClick={() => showToast('个人中心（演示）')}
          />
          <SecondarySidebar
            activeExpert={activeExpert}
            activeHistory={activeHistory}
            workspace={workspace}
            openMenu={openMenu}
            onWorkspaceToggle={(event) => {
              event.stopPropagation();
              setOpenMenu((menu) => menu === 'workspace' ? null : 'workspace');
            }}
            onWorkspaceChange={(item) => {
              setWorkspace(item);
              setOpenMenu(null);
              showToast(`已切换至${item}`);
            }}
            onExpertChange={handleExpertChange}
            onHistoryChange={handleHistoryChange}
            onNewTask={handleNewTask}
            showToast={showToast}
          />
      </div>
      )}

      {!isPanelOnly && leftOpen && (
        <button type="button" aria-label="关闭导航" onClick={() => setLeftOpen(false)} className="fixed inset-0 z-40 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-300 md:hidden" />
      )}

      {!isPanelOnly && (rightOpen || secondRightOpen) && (
        <button type="button" aria-label="关闭右栏" onClick={() => { setRightOpen(false); setSecondRightOpen(false); }} className="fixed inset-0 z-40 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-300 xl:hidden" />
      )}

      {panelElements}

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-[100] flex max-w-[calc(100vw-32px)] -translate-x-1/2 animate-fade-up items-center gap-2 rounded-full bg-[#1B2559] px-4 py-2.5 text-sm text-white shadow-panel">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8FB2FF]" />
          <span className="truncate">{toast}</span>
        </div>
      )}
    </main>
  );
}
