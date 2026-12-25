import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  Bot,
  Brain,
  Boxes,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  GitBranch,
  Lightbulb,
  Loader2,
  Info,
  Inbox,
  LayoutGrid,
  Link2,
  List,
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
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';

const ASSET_ROOT = '/asset';

const primaryNavData = [
  { id: 'home', label: '首页', icon: 'svg_780d5d89.svg' },
  { id: 'workspace', label: '工作空间', icon: 'svg_ae39c5fa.svg' },
  { id: 'business-brain', label: '业务大脑', icon: 'business-brain.png' },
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

// 各一级菜单对应的二级菜单列表
const navSecondaryItemsMap = {
  workspace: actionItems,
  home: actionItems,
  tasks: actionItems,
  'business-brain': [
    { id: 'brain-ontology', label: '本体空间', description: '业务模型与实体定义', variant: 'default' },
    { id: 'brain-knowledge', label: '知识库', description: '结构化知识与文档管理', variant: 'default' },
    { id: 'brain-rule', label: '规则库', description: '业务规则与策略配置', variant: 'default' },
  ],
};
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
            {typeof item.icon === 'string' ? (
              <DesignIcon
                name={item.icon}
                className="h-8 w-8 transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.08]"
              />
            ) : (
              <span className="inline-flex h-8 w-8 items-center justify-center text-[#333] transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.08]">
                {item.icon}
              </span>
            )}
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
  activeNav,
  activeBrainTab,
  onBrainTabChange,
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
    'brain-ontology': Boxes,
    'brain-knowledge': Database,
    'brain-rule': ShieldCheck,
  };

  return (
    <aside
      aria-label="二级菜单"
      className="fixed bottom-2 left-[76px] top-2 z-50 flex h-full w-[min(260px,calc(100vw-92px))] min-h-0 animate-slide-in flex-col gap-0 overflow-visible rounded-r-[20px] bg-canvas/95 shadow-panel md:static md:z-auto md:w-[260px] md:shrink-0 md:animate-none md:bg-transparent md:shadow-none"
    >
      {/* [Section 0] 顶部标题栏：联动一级菜单 */}
      {(() => {
        const navItem = primaryNavData.find((n) => n.id === activeNav) ?? primaryNavData[1];
        return (
          <div className="flex h-[70px] shrink-0 items-center gap-2 px-[13px]">
            {typeof navItem.icon === 'string' ? (
              <DesignIcon name={navItem.icon} className="h-5 w-5 shrink-0" />
            ) : (
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-[#333]">
                {navItem.icon}
              </span>
            )}
            <span className="text-sm font-bold leading-[22px] text-[#1B2559]">{navItem.label}</span>
          </div>
        );
      })()}

      {/* [Section 1] 分隔线 */}
      <div className="mx-5 h-px shrink-0 bg-[#E9EDF7]" />

      {/* [Section 2] 功能入口（按一级菜单动态切换） */}
      {activeNav === 'business-brain' ? (
        // 业务大脑模式：优化样式和布局（更大行高、图标容器、描述文字、选中渐变）
        <div className="relative flex shrink-0 flex-col gap-[6px] px-2 py-2">
          {navSecondaryItemsMap['business-brain'].map((item, index) => {
            const Icon = actionIcon[item.id] ?? Lightbulb;
            const isActive = activeBrainTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onBrainTabChange(item.id)}
                className={`group relative z-10 flex h-[52px] w-full items-center gap-3 rounded-xl px-3 text-left transition-all duration-200 ${
                  isActive ? '' : 'hover:bg-white/60'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ${
                    isActive ? 'bg-white/20' : 'bg-[#002FA7]/10 group-hover:bg-[#002FA7]/15'
                  }`}
                >
                  <Icon className={`h-[16px] w-[16px] ${isActive ? 'text-white' : 'text-[#002FA7]'}`} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={`truncate text-sm font-normal leading-[20px] ${isActive ? 'text-white' : 'text-[#1B2559]'}`}>
                    {item.label}
                  </span>
                  <span className={`truncate text-[11px] leading-[16px] ${isActive ? 'text-white/70' : 'text-[#718096]'}`}>
                    {item.description}
                  </span>
                </span>
              </button>
            );
          })}
          {/* 滑动指示器：跟随选中项上下移动 */}
          {activeBrainTab && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-2 right-2 rounded-xl bg-[#002FA7] transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                top: 8 + navSecondaryItemsMap['business-brain'].findIndex((i) => i.id === activeBrainTab) * 58,
                height: 52,
              }}
            />
          )}
        </div>
      ) : (
        <div className="flex shrink-0 flex-col gap-2 px-2 py-3">
          {(navSecondaryItemsMap[activeNav] ?? actionItems).map((item) => {
            const Icon = actionIcon[item.id] ?? Lightbulb;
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
      )}

      {/* [Section 3 + 4] 工作空间列表 + 历史对话（业务大脑模式下隐藏） */}
      {activeNav !== 'business-brain' && (
        <>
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
        </>
      )}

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
            ? 'fixed inset-0 z-[80] w-full h-full p-6 animate-fade-up !bg-white'
            : [
                'fixed bottom-2 right-2 top-2 z-50 h-auto w-[min(440px,calc(100vw-16px))] !bg-white p-4 shadow-none sm:bottom-3 sm:right-3 sm:top-3 xl:relative xl:inset-auto xl:bottom-auto xl:right-auto xl:top-auto xl:left-auto xl:z-1 xl:h-full xl:w-auto xl:self-stretch xl:min-w-0 xl:animate-none xl:shadow-none xl:rounded-2xl',
                open
                  ? 'animate-slide-in'
                  : 'pointer-events-none translate-x-6 opacity-0 xl:translate-x-0 xl:p-0 xl:gap-0',
              ].join(' '),
        !panelMode && (!open || animating) ? 'overflow-hidden' : '',
        dragClass,
      ].join(' ')}
      style={panelMode ? undefined : { ...style, backgroundColor: '#ffffff' }}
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

const kbDepartments = [
  {
    id: 'hr',
    name: '人力资源部',
    employees: [
      { name: 'Frank Hu', account: 'CDP-hr-jia', title: 'HRBP' },
      { name: '李静', account: 'CDP-hr-lij', title: '人力资源经理' },
      { name: '王工', account: 'CDP-hr-wangg', title: '招聘专员' },
      { name: '张磊', account: 'CDP-hr-zhanglei', title: '薪酬绩效主管' },
      { name: '陈晨', account: 'CDP-hr-chenc', title: '人事专员' },
    ],
  },
  {
    id: 'payroll',
    name: '薪酬福利部',
    employees: [
      { name: '赵敏', account: 'CDP-pay-zhaom', title: '薪酬经理' },
      { name: '孙悦', account: 'CDP-pay-suny', title: '薪酬专员' },
      { name: '周航', account: 'CDP-pay-zhouh', title: '福利专员' },
    ],
  },
  {
    id: 'finance',
    name: '财务部',
    employees: [
      { name: '刘洋', account: 'CDP-fin-liuy', title: '财务经理' },
      { name: '吴桐', account: 'CDP-fin-wut', title: '会计' },
    ],
  },
  {
    id: 'it',
    name: '信息技术部',
    employees: [
      { name: '徐磊', account: 'CDP-it-xul', title: '技术经理' },
      { name: '何雨', account: 'CDP-it-hey', title: '前端工程师' },
    ],
  },
  {
    id: 'cs',
    name: '客户成功部',
    employees: [
      { name: '林晓', account: 'CDP-cs-linx', title: '客户成功经理' },
      { name: '郑凯', account: 'CDP-cs-zhengk', title: '实施顾问' },
    ],
  },
];
const kbAllEmployees = kbDepartments.flatMap((dept) =>
  dept.employees.map((employee) => ({ ...employee, deptId: dept.id, deptName: dept.name }))
);

function Stepper({ steps, current, onChange, disabled = false }) {
  return (
    <ol className="mb-3 flex w-full items-center gap-x-3 rounded-xl bg-white px-5 py-4">
      {steps.map((step, index) => {
        const active = current === step.n;
        const done = current > step.n;
        return (
          <li key={step.n} className="flex min-w-0 flex-1 items-center gap-3 last:flex-none">
            <button
              type="button"
              disabled={!done || disabled}
              aria-current={active ? 'step' : undefined}
              onClick={() => {
                if (done && !disabled) onChange?.(step.n);
              }}
              className={`flex items-center gap-2 whitespace-nowrap text-sm transition-colors ${
                active
                  ? 'font-medium text-[#1B2559]'
                  : done
                    ? 'text-[#41475E] hover:text-[#002FA7]'
                    : 'cursor-default text-[#718096]'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#002FA7] text-white'
                    : done
                      ? 'bg-[#E4EDFF] text-[#002FA7]'
                      : 'bg-[#F0F2F7] text-[#718096]'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : step.n}
              </span>
              {step.label}
            </button>
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`h-px min-w-4 flex-1 transition-colors ${done ? 'bg-[#002FA7]/30' : 'bg-[#E9EDF7]'}`}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function useFocusTrap(active) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (!active) return undefined;
    const container = containerRef.current;
    if (!container) return undefined;
    const previous = document.activeElement;
    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const timer = window.setTimeout(() => {
      const preferred = container.querySelector('[data-autofocus]');
      const nodes = container.querySelectorAll(focusableSelector);
      (preferred ?? nodes[0] ?? container).focus({ preventScroll: true });
    }, 0);
    const onKeyDown = (event) => {
      if (event.key !== 'Tab') return;
      const nodes = Array.from(container.querySelectorAll(focusableSelector)).filter(
        (el) => el.offsetParent !== null
      );
      if (!nodes.length) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    container.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      container.removeEventListener('keydown', onKeyDown);
      if (previous instanceof HTMLElement && document.contains(previous)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [active]);
  return containerRef;
}

function useCloseFallback(closing, finish) {
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    if (!closing) return undefined;
    const timer = window.setTimeout(() => finishRef.current?.(), 320);
    return () => window.clearTimeout(timer);
  }, [closing]);
}

function handleMenuKeyDown(event, onClose, triggerRef) {
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    onClose?.();
    triggerRef?.current?.focus?.();
    return;
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll('button:not([disabled])'));
    if (!items.length) return;
    const index = items.indexOf(document.activeElement);
    const nextIndex =
      event.key === 'ArrowDown' ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[nextIndex]?.focus();
  }
}

function handleMenuTriggerKeyDown(event, open, onClose) {
  if (!open) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    onClose?.();
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    event.currentTarget.parentElement
      ?.querySelector('[role="menu"] button:not([disabled])')
      ?.focus();
  }
}

function RuleHeaderFilter({ label, value, options, onChange, menuId, openMenu, setOpenMenu }) {
  const menuRef = useRef(null);
  const buttonRef = useRef(null);
  const [position, setPosition] = useState(null);
  const open = openMenu === menuId;
  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpenMenu(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open, setOpenMenu]);
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={(event) => {
          event.stopPropagation();
          if (open) {
            setOpenMenu(null);
            return;
          }
          const rect = buttonRef.current.getBoundingClientRect();
          setPosition({ top: rect.bottom + 4, left: rect.left });
          setOpenMenu(menuId);
        }}
        onKeyDown={(event) => {
          if (!open) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setOpenMenu(null);
            return;
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            menuRef.current?.querySelector('button:not([disabled])')?.focus();
          }
        }}
        className={`-ml-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-[#E9EDF7] ${
          value !== '全部' ? 'bg-[#E9EDF7] font-medium text-[#002FA7]' : ''
        }`}
      >
        {label}
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && position && createPortal(
        <div
          ref={menuRef}
          role="menu"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => handleMenuKeyDown(event, () => setOpenMenu(null), buttonRef)}
          style={{ position: 'fixed', top: position.top, left: position.left }}
          className="z-[80] w-40 animate-fade-up rounded-xl bg-white p-1 text-xs text-[#41475E] shadow-panel"
        >
          {options.map((option) => {
            const selected = value === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChange(option);
                  setOpenMenu(null);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors hover:bg-[#F5F7FF] ${
                  selected ? 'bg-[#E4EDFF] font-medium text-[#002FA7]' : ''
                }`}
              >
                {option}
                {selected && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>,
        document.body
      )}
    </>
  );
}

function BusinessBrainPage({ activeBrainTab, leftOpen, onCollapseNav, showToast }) {
  const [selectedOntology, setSelectedOntology] = useState(null);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [sourceFilter, setSourceFilter] = useState(null);
  const [sourceMenuOpen, setSourceMenuOpen] = useState(false);
  const [kbSearch, setKbSearch] = useState('');
  const [kbPage, setKbPage] = useState(1);
  const [selectedKb, setSelectedKb] = useState(null);
  const [kbDrawerClosing, setKbDrawerClosing] = useState(false);
  const [kbDrawerTab, setKbDrawerTab] = useState('knowledge');
  const [kbKnowledgeView, setKbKnowledgeView] = useState('list');
  const [kbOntologyFilter, setKbOntologyFilter] = useState('all');
  const [kbStatusFilter, setKbStatusFilter] = useState('全部');
  const [kbFileDir, setKbFileDir] = useState('all');
  const [kbIngestFilter, setKbIngestFilter] = useState('全部');
  const [kbTaskStatusFilter, setKbTaskStatusFilter] = useState('全部');
  const [kbFileSort, setKbFileSort] = useState(null);
  const [selectedKbItem, setSelectedKbItem] = useState(null);
  const [kbItemDrawerClosing, setKbItemDrawerClosing] = useState(false);
  const [selectedKbFile, setSelectedKbFile] = useState(null);
  const [kbFileDrawerClosing, setKbFileDrawerClosing] = useState(false);
  const [kbOwnerChip, setKbOwnerChip] = useState({ name: 'Frank Hu', account: 'CDP-hr-jia' });
  const [kbReviewers, setKbReviewers] = useState([{ name: 'Frank Hu', account: 'CDP-hr-jia' }]);
  const [kbPickerMode, setKbPickerMode] = useState(null);
  const [kbPickerClosing, setKbPickerClosing] = useState(false);
  const [kbPickerDept, setKbPickerDept] = useState('hr');
  const [kbPickerSearch, setKbPickerSearch] = useState('');
  const [kbPickerSelected, setKbPickerSelected] = useState([]);
  const [kbWorkspaceId, setKbWorkspaceId] = useState('');
  const [kbBoundWorkspace, setKbBoundWorkspace] = useState('ws-pay-assistant');
  const [kbKnowledgeSearch, setKbKnowledgeSearch] = useState('');
  const [kbOwnerSaved, setKbOwnerSaved] = useState({ name: 'Frank Hu', account: 'CDP-hr-jia' });
  const [kbReviewersSaved, setKbReviewersSaved] = useState([{ name: 'Frank Hu', account: 'CDP-hr-jia' }]);
  const [kbUnbindConfirm, setKbUnbindConfirm] = useState(false);
  const [kbBindConfirm, setKbBindConfirm] = useState(null);
  const [kbPickerActiveIndex, setKbPickerActiveIndex] = useState(0);
  const [kbPickerKeyNav, setKbPickerKeyNav] = useState(false);
  const [kbCreateOpen, setKbCreateOpen] = useState(false);
  const [kbCreateClosing, setKbCreateClosing] = useState(false);
  const [kbCreateName, setKbCreateName] = useState('');
  const [kbCreateDesc, setKbCreateDesc] = useState('');
  const [kbCreateTags, setKbCreateTags] = useState([]);
  const [kbCreateOwner, setKbCreateOwner] = useState({ name: 'Frank Hu', account: 'CDP-hr-jia' });
  const [kbCreateTouched, setKbCreateTouched] = useState(false);
  const [kbCreateDiscardConfirm, setKbCreateDiscardConfirm] = useState(false);
  const [kbCustomBases, setKbCustomBases] = useState([]);
  const [kbHighlightId, setKbHighlightId] = useState(null);
  const kbHighlightTimerRef = useRef(null);
  const [kbMetaMap, setKbMetaMap] = useState({});
  const [kbSettingsDiscardAction, setKbSettingsDiscardAction] = useState(null);
  const ontologyDrawerRef = useFocusTrap(Boolean(selectedOntology));
  const kbDrawerRef = useFocusTrap(Boolean(selectedKb));
  const kbCreateDrawerRef = useFocusTrap(Boolean(kbCreateOpen));
  const kbSettingsDirty =
    (kbOwnerChip?.account ?? '') !== (kbOwnerSaved?.account ?? '') ||
    kbReviewers.map((item) => item.account).join(',') !== kbReviewersSaved.map((item) => item.account).join(',');
  const kbOwnerReviewersValid = Boolean(kbOwnerChip) && kbReviewers.length > 0;
  const kbCreateDirty = Boolean(
    kbCreateName.trim() ||
      kbCreateDesc.trim() ||
      kbCreateTags.length ||
      (kbCreateOwner?.account ?? '') !== 'CDP-hr-jia'
  );
  const updateKbMeta = (kbId, patch) => {
    if (!kbId) return;
    setKbMetaMap((prev) => ({ ...prev, [kbId]: { ...(prev[kbId] ?? {}), ...patch } }));
  };
  const kbItemDrawerRef = useFocusTrap(Boolean(selectedKbItem));
  const kbFileDrawerRef = useFocusTrap(Boolean(selectedKbFile));
  const kbPickerDrawerRef = useFocusTrap(Boolean(kbPickerMode));
  const openKbCreateDrawer = () => {
    setKbCreateName('');
    setKbCreateDesc('');
    setKbCreateTags([]);
    setKbCreateOwner({ name: 'Frank Hu', account: 'CDP-hr-jia' });
    setKbCreateTouched(false);
    setKbCreateDiscardConfirm(false);
    setKbCreateClosing(false);
    setKbCreateOpen(true);
  };
  const closeKbCreateDrawer = () => {
    if (kbCreateDirty && !kbCreateDiscardConfirm) {
      setKbCreateDiscardConfirm(true);
      return;
    }
    setKbCreateDiscardConfirm(false);
    setKbCreateClosing(true);
  };
  const submitKbCreate = () => {
    setKbCreateTouched(true);
    const name = kbCreateName.trim();
    const desc = kbCreateDesc.trim();
    const owner = kbCreateOwner?.account ?? '';
    const duplicate = knowledgeBases.some((kb) => kb.name === name);
    if (!name || name.length > 30 || duplicate || desc.length > 60 || !owner) return;
    const newId = `kb-custom-${Date.now()}`;
    setKbCustomBases((prev) => [
      ...prev,
      {
        id: newId,
        name,
        subName: name,
        ontology: kbCreateTags.length ? kbCreateTags.join('、') : '—',
        owner,
        docCount: 0,
        pendingCount: 0,
        roles: '负责人',
        files: [],
        pending: [],
      },
    ]);
    setKbMetaMap((prev) => ({
      ...prev,
      [newId]: { ownerChip: kbCreateOwner, reviewers: [kbCreateOwner], boundWorkspace: '' },
    }));
    setKbCreateDiscardConfirm(false);
    setKbCreateClosing(true);
    setKbSearch('');
    setKbPage(1);
    setKbHighlightId(newId);
    if (kbHighlightTimerRef.current) window.clearTimeout(kbHighlightTimerRef.current);
    kbHighlightTimerRef.current = window.setTimeout(() => setKbHighlightId(null), 2400);
    showToast?.(`已创建知识库「${name}」`, 'success');
  };
  const ruleImportRuleParseSteps = ['读取文件内容', '切分文档段落', '识别规则条目', '生成草稿预览'];
  const ruleImportRuleItems = [
    {
      id: 'ri-1',
      title: '加班费计算基数',
      source: '考勤与加班规则.docx · 第 3 段',
      mode: '程序读出',
      desc: '加班费计算基数 = 基本工资 + 岗位工资，不含补贴与奖金。',
    },
    {
      id: 'ri-2',
      title: '试用期社保缴纳',
      source: '社保缴纳说明.pdf · 第 2 段',
      mode: 'AI 读出',
      desc: '试用期员工自入职当月起按规定缴纳社会保险。',
    },
    {
      id: 'ri-3',
      title: '年终奖个税计税方式',
      source: '个税口径.xlsx · Sheet1!B4',
      mode: '程序读出',
      desc: '年终奖可选择单独计税，一个纳税年度内仅可使用一次。',
    },
  ];
  const knowledgeImportParseSteps = ['读取文件内容', '切分文档段落', '识别知识条目', '生成入库预览'];
  const knowledgeImportItems = [
    {
      id: 'ki-1',
      title: '组织管理—信息管理',
      source: 'wester基础操作介绍.docx · 第 2 段',
      mode: '程序读出',
      desc: '组织信息管理、组织结构图、汇报关系图。',
    },
    {
      id: 'ki-2',
      title: '薪资管理 PY1 / PY2',
      source: 'wester基础操作介绍.docx · 第 4 段',
      mode: 'AI 读出',
      desc: 'PY1 算薪核算覆盖数据汇总检查、薪资计算、薪资锁定、支付与发薪；PY2 覆盖薪资输入与核算结果。',
    },
    {
      id: 'ki-3',
      title: 'Wester 版本使用说明',
      source: 'wester基础操作介绍.docx · 第 5 段',
      mode: '程序读出',
      desc: '2019 年下半年起新项目统一使用 Wester-PY2 版本。',
    },
  ];
  const ruleImportTimersRef = useRef([]);
  const clearRuleImportTimers = () => {
    ruleImportTimersRef.current.forEach((timer) => clearTimeout(timer));
    ruleImportTimersRef.current = [];
  };
  const openRuleImportDrawer = (target = 'rule', kbId = 'cdp-product-kb') => {
    clearRuleImportTimers();
    setRuleImportTarget(target);
    setRuleImportKbId(kbId ?? 'cdp-product-kb');
    setRuleImportStep(1);
    setRuleImportCustomer('康师傅');
    setRuleImportFile(null);
    setRuleImportConfirmed([]);
    setRuleImportDragging(false);
    setRuleImportClosing(false);
    setRuleImportParsing(false);
    setRuleImportParsePhase(0);
    setRuleImportDiscardConfirm(false);
    setRuleImportOpen(true);
  };
  const closeRuleImportDrawer = () => {
    if (ruleImportDirty && !ruleImportDiscardConfirm) {
      setRuleImportDiscardConfirm(true);
      return;
    }
    setRuleImportDiscardConfirm(false);
    clearRuleImportTimers();
    setRuleImportClosing(true);
  };
  const RULE_IMPORT_MAX_SIZE = 50 * 1024 * 1024;
  const pickRuleImportFile = (file) => {
    if (!file) return;
    if (file.size > RULE_IMPORT_MAX_SIZE) {
      showToast?.('单个文件不能超过 50 MB', 'warning');
      return;
    }
    setRuleImportFile({ name: file.name, size: file.size });
  };
  const startRuleImportParse = () => {
    if (!ruleImportFile) {
      showToast?.('请先选择规则文件', 'warning');
      return;
    }
    clearRuleImportTimers();
    setRuleImportConfirmed([]);
    setRuleImportParsing(true);
    setRuleImportParsePhase(0);
    setRuleImportStep(2);
    ruleImportTimersRef.current = ruleImportParseSteps.map((_, index) =>
      setTimeout(() => {
        setRuleImportParsePhase(index + 1);
        if (index === ruleImportParseSteps.length - 1) setRuleImportParsing(false);
      }, (index + 1) * 500)
    );
  };
  const cancelRuleImportParse = () => {
    clearRuleImportTimers();
    setRuleImportParsing(false);
    setRuleImportParsePhase(0);
    setRuleImportStep(1);
  };
  const formatRuleFileSize = (size) =>
    size >= 1024 * 1024 ? `${(size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(size / 1024))} KB`;
  const [ruleCategory, setRuleCategory] = useState('全部');
  const [ruleOntology, setRuleOntology] = useState('全部');
  const [ruleLayer, setRuleLayer] = useState('全部');
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleTab, setRuleTab] = useState('全部');
  const [ruleDomain, setRuleDomain] = useState('全部');
  const [ruleRegion, setRuleRegion] = useState('全部');
  const [ruleCustomer, setRuleCustomer] = useState('全部');
  const [ruleMenuOpen, setRuleMenuOpen] = useState(null);
  const [ruleCreateMenuOpen, setRuleCreateMenuOpen] = useState(false);
  const ruleCreateMenuRef = useRef(null);
  const [ruleImportOpen, setRuleImportOpen] = useState(false);
  const [ruleImportClosing, setRuleImportClosing] = useState(false);
  const [ruleImportTarget, setRuleImportTarget] = useState('rule');
  const [ruleImportKbId, setRuleImportKbId] = useState('cdp-product-kb');
  const [ruleImportStep, setRuleImportStep] = useState(1);
  const [ruleImportCustomer, setRuleImportCustomer] = useState('康师傅');
  const [ruleImportFile, setRuleImportFile] = useState(null);
  const [ruleImportConfirmed, setRuleImportConfirmed] = useState([]);
  const [ruleImportDragging, setRuleImportDragging] = useState(false);
  const [ruleImportParsing, setRuleImportParsing] = useState(false);
  const [ruleImportParsePhase, setRuleImportParsePhase] = useState(0);
  const [ruleImportDiscardConfirm, setRuleImportDiscardConfirm] = useState(false);
  const [kbImportedByKb, setKbImportedByKb] = useState({});
  const ruleImportParseSteps =
    ruleImportTarget === 'knowledge' ? knowledgeImportParseSteps : ruleImportRuleParseSteps;
  const ruleImportItems = ruleImportTarget === 'knowledge' ? knowledgeImportItems : ruleImportRuleItems;
  const ruleImportDirty = ruleImportStep === 2 && ruleImportConfirmed.length > 0;
  const ruleImportInputRef = useRef(null);
  const ruleImportDrawerRef = useFocusTrap(Boolean(ruleImportOpen));
  const ruleDraftEntries = [
    {
      id: 'e1',
      title: 'wester基础操作介绍 · 培训目录',
      summary: '组织管理—汇报关系图',
      content:
        '13三 CDP 组织结构图 下载该组织结构图 简体中文 duke.soap 该界面默认显示当前生效的最新的组织结构图首页(2019-08-20)初始化 2加载历史的组织结构图企业组织管理总部组织结构图 组织结构图时间轴部门主管:[未设置主管]汇报关系图部门人数: 0总: 1:可对其组织的“组织树”选中组织反显点隐藏总部直属组织管理下属组织进行隐藏 显示层级 [全部显示] 可对其组织进行隐藏职位管理上海 北京成本中心 载入 载入标准视图 载入个人视图 取消部门主管:[未设置主管]部门主管:[未设置主管]预算管理部门人数:0总: 1部门人数:0总: 0人事管理可对当前显示的组织结构图调整管理人事务码场进行进行存部门主管:[未设置主管]部门主管:[未设置主管]管理部门人数: 1总: 1部门人数: 0总: 0报表中心高级报表中心研发部销售部基本设置 部门主管:[未设置主管]部门主管:[未设置主管]部门人数:0总:0部门人数:0总: 0',
    },
    {
      id: 'e2',
      title: '培训目录',
      summary: '组织管理',
      content: '组织管理：员工的入离职管理、员工的信息查看和修改、人事报表。',
    },
    {
      id: 'e3',
      title: '人事管理',
      summary: '员工的入离职管理',
      content: '员工的入离职管理、员工的信息查看和修改、人事报表。',
    },
  ];
  const ruleDraftTimerRef = useRef(null);
  const [ruleDraftOpen, setRuleDraftOpen] = useState(false);
  const [ruleDraftClosing, setRuleDraftClosing] = useState(false);
  const [ruleDraftKb, setRuleDraftKb] = useState('CDP 产品知识库');
  const [ruleDraftQuery, setRuleDraftQuery] = useState('');
  const [ruleDraftEntryId, setRuleDraftEntryId] = useState('e1');
  const [ruleDraftContent, setRuleDraftContent] = useState(ruleDraftEntries[0].content);
  const [ruleDraftCustomer, setRuleDraftCustomer] = useState('ksf · 康师傅');
  const [ruleDraftStatus, setRuleDraftStatus] = useState('idle');
  const [ruleDraftInfoDismissed, setRuleDraftInfoDismissed] = useState(false);
  const ruleDraftDrawerRef = useFocusTrap(Boolean(ruleDraftOpen));
  useCloseFallback(drawerClosing, () => {
    setSelectedOntology(null);
    setDrawerClosing(false);
  });
  useCloseFallback(kbDrawerClosing, () => {
    setSelectedKb(null);
    setKbDrawerClosing(false);
  });
  useCloseFallback(kbItemDrawerClosing, () => {
    setSelectedKbItem(null);
    setKbItemDrawerClosing(false);
  });
  useCloseFallback(kbFileDrawerClosing, () => {
    setSelectedKbFile(null);
    setKbFileDrawerClosing(false);
  });
  useCloseFallback(kbPickerClosing, () => {
    setKbPickerMode(null);
    setKbPickerClosing(false);
  });
  useCloseFallback(kbCreateClosing, () => {
    setKbCreateOpen(false);
    setKbCreateClosing(false);
  });
  useCloseFallback(ruleDraftClosing, () => {
    setRuleDraftOpen(false);
    setRuleDraftClosing(false);
  });
  useCloseFallback(ruleImportClosing, () => {
    setRuleImportOpen(false);
    setRuleImportClosing(false);
  });
  useEffect(
    () => () => {
      ruleImportTimersRef.current.forEach((timer) => clearTimeout(timer));
      ruleImportTimersRef.current = [];
      if (ruleDraftTimerRef.current) clearTimeout(ruleDraftTimerRef.current);
      if (kbHighlightTimerRef.current) clearTimeout(kbHighlightTimerRef.current);
    },
    []
  );
  const ruleDraftKeyword = ruleDraftQuery.trim().toLowerCase();
  const ruleDraftFilteredEntries = ruleDraftEntries.filter(
    (entry) =>
      !ruleDraftKeyword ||
      entry.title.toLowerCase().includes(ruleDraftKeyword) ||
      entry.content.toLowerCase().includes(ruleDraftKeyword)
  );
  const ruleDraftEntry = ruleDraftEntries.find((entry) => entry.id === ruleDraftEntryId);
  const openRuleDraftDrawer = () => {
    if (ruleDraftTimerRef.current) clearTimeout(ruleDraftTimerRef.current);
    setRuleDraftClosing(false);
    setRuleDraftKb('CDP 产品知识库');
    setRuleDraftQuery('');
    setRuleDraftEntryId('e1');
    setRuleDraftContent(ruleDraftEntries[0].content);
    setRuleDraftCustomer('ksf · 康师傅');
    setRuleDraftStatus('idle');
    setRuleDraftInfoDismissed(false);
    setRuleDraftOpen(true);
  };
  const closeRuleDraftDrawer = () => {
    if (ruleDraftTimerRef.current) clearTimeout(ruleDraftTimerRef.current);
    setRuleDraftClosing(true);
  };
  const startRuleDraft = () => {
    if (!ruleDraftEntry || !ruleDraftContent.trim()) {
      showToast?.('请先选择知识条目', 'warning');
      return;
    }
    if (ruleDraftTimerRef.current) clearTimeout(ruleDraftTimerRef.current);
    setRuleDraftStatus('drafting');
    ruleDraftTimerRef.current = setTimeout(() => setRuleDraftStatus('failed'), 1200);
  };
  const applyRuleDraftQuery = (value) => {
    setRuleDraftQuery(value);
    const keyword = value.trim().toLowerCase();
    const nextEntries = ruleDraftEntries.filter(
      (entry) =>
        !keyword ||
        entry.title.toLowerCase().includes(keyword) ||
        entry.content.toLowerCase().includes(keyword)
    );
    if (!nextEntries.some((entry) => entry.id === ruleDraftEntryId)) {
      const first = nextEntries[0] ?? null;
      setRuleDraftEntryId(first ? first.id : '');
      setRuleDraftContent(first ? first.content : '');
      setRuleDraftStatus('idle');
    }
  };
  const [ontologyView, setOntologyView] = useState('table');
  const [ontologySearch, setOntologySearch] = useState('');
  const openOntologyDrawer = (item) => {
    setDrawerClosing(false);
    setSelectedOntology(item);
  };
  const closeOntologyDrawer = () => setDrawerClosing(true);
  const openKbDrawer = (item) => {
    const meta = kbMetaMap[item.id] ?? {};
    const ownerChip = meta.ownerChip ?? { name: 'Frank Hu', account: 'CDP-hr-jia' };
    const reviewers = meta.reviewers ?? [{ name: 'Frank Hu', account: 'CDP-hr-jia' }];
    const boundWorkspace = meta.boundWorkspace ?? 'ws-pay-assistant';
    setKbDrawerClosing(false);
    setKbDrawerTab('knowledge');
    setKbKnowledgeView('list');
    setKbOntologyFilter('all');
    setKbStatusFilter('全部');
    setKbFileDir('all');
    setKbIngestFilter('全部');
    setKbTaskStatusFilter('全部');
    setKbFileSort(null);
    setSelectedKbItem(null);
    setKbItemDrawerClosing(false);
    setSelectedKbFile(null);
    setKbFileDrawerClosing(false);
    setKbOwnerChip(ownerChip);
    setKbReviewers(reviewers);
    setKbOwnerSaved(ownerChip);
    setKbReviewersSaved(reviewers);
    setKbKnowledgeSearch('');
    setKbUnbindConfirm(false);
    setKbBindConfirm(null);
    setKbPickerMode(null);
    setKbPickerClosing(false);
    setKbPickerDept('hr');
    setKbPickerSearch('');
    setKbPickerSelected([]);
    setKbPickerActiveIndex(0);
    setKbWorkspaceId('');
    setKbBoundWorkspace(boundWorkspace);
    setKbSettingsDiscardAction(null);
    setSelectedKb(item);
  };
  const closeKbDrawer = () => {
    if (kbDrawerTab === 'settings' && kbSettingsDirty) {
      setKbSettingsDiscardAction('close');
      return;
    }
    setKbSettingsDiscardAction(null);
    setKbDrawerClosing(true);
  };
  const switchKbDrawerTab = (key) => {
    if (key === kbDrawerTab) return;
    if (kbDrawerTab === 'settings' && kbSettingsDirty) {
      setKbSettingsDiscardAction(key);
      return;
    }
    setKbSettingsDiscardAction(null);
    setKbDrawerTab(key);
  };
  const discardKbSettingsAndRun = () => {
    const action = kbSettingsDiscardAction;
    setKbOwnerChip(kbOwnerSaved);
    setKbReviewers(kbReviewersSaved);
    setKbSettingsDiscardAction(null);
    if (action === 'close') setKbDrawerClosing(true);
    else if (action) setKbDrawerTab(action);
  };
  const saveKbOwnerReviewers = () => {
    if (!kbOwnerChip) {
      showToast?.('请选择负责人', 'warning');
      return;
    }
    if (!kbReviewers.length) {
      showToast?.('请至少选择一名审核人', 'warning');
      return;
    }
    setKbOwnerSaved(kbOwnerChip);
    setKbReviewersSaved(kbReviewers);
    setKbSettingsDiscardAction(null);
    updateKbMeta(selectedKb?.id, { ownerChip: kbOwnerChip, reviewers: kbReviewers });
    showToast?.('负责人与审核人已保存', 'success');
  };
  const applyKbBindWorkspace = (value) => {
    setKbBoundWorkspace(value);
    updateKbMeta(selectedKb?.id, { boundWorkspace: value });
    setKbWorkspaceId('');
    setKbBindConfirm(null);
    showToast?.(`已绑定工作空间 ${value}`, 'success');
  };
  const submitKbBindWorkspace = () => {
    const next = kbWorkspaceId.trim();
    if (!next || next === kbBoundWorkspace) return;
    if (kbBoundWorkspace) {
      setKbBindConfirm(next);
      return;
    }
    applyKbBindWorkspace(next);
  };
  const openKbItemDrawer = (item) => {
    setKbItemDrawerClosing(false);
    setSelectedKbItem(item);
  };
  const closeKbItemDrawer = () => setKbItemDrawerClosing(true);
  const openKbFileDrawer = (file) => {
    setKbFileDrawerClosing(false);
    setSelectedKbFile(file);
  };
  const closeKbFileDrawer = () => setKbFileDrawerClosing(true);
  const openKbPicker = (mode) => {
    const initial =
      mode === 'owner'
        ? (kbOwnerChip ? [kbOwnerChip] : [])
        : mode === 'createOwner'
          ? (kbCreateOwner ? [kbCreateOwner] : [])
          : [...kbReviewers];
    const currentDept = initial
      .map((item) => kbAllEmployees.find((employee) => employee.account === item.account)?.deptId)
      .find(Boolean);
    setKbPickerClosing(false);
    setKbPickerMode(mode);
    setKbPickerDept(currentDept ?? 'hr');
    setKbPickerSearch('');
    setKbPickerSelected(initial);
    setKbPickerActiveIndex(0);
    setKbPickerKeyNav(false);
  };
  const closeKbPicker = () => setKbPickerClosing(true);
  const toggleKbPickerEmployee = (employee) => {
    setKbPickerSelected((prev) => {
      if (kbPickerMode === 'owner' || kbPickerMode === 'createOwner') return [employee];
      return prev.some((item) => item.account === employee.account)
        ? prev.filter((item) => item.account !== employee.account)
        : [...prev, employee];
    });
  };
  const confirmKbPicker = () => {
    if (kbPickerMode === 'owner') {
      setKbOwnerChip(kbPickerSelected[0] ?? null);
    } else if (kbPickerMode === 'createOwner') {
      setKbCreateOwner(kbPickerSelected[0] ?? null);
    } else {
      setKbReviewers(kbPickerSelected);
    }
    setKbPickerClosing(true);
  };
  useEffect(() => {
    setSelectedOntology(null);
    setDrawerClosing(false);
    setSourceFilter(null);
    setSourceMenuOpen(false);
    setKbSearch('');
    setKbPage(1);
    setSelectedKb(null);
    setKbDrawerClosing(false);
    setKbDrawerTab('knowledge');
    setKbKnowledgeView('list');
    setKbOntologyFilter('all');
    setKbStatusFilter('全部');
    setKbFileDir('all');
    setKbIngestFilter('全部');
    setKbTaskStatusFilter('全部');
    setKbFileSort(null);
    setSelectedKbItem(null);
    setKbItemDrawerClosing(false);
    setSelectedKbFile(null);
    setKbFileDrawerClosing(false);
    setKbOwnerChip({ name: 'Frank Hu', account: 'CDP-hr-jia' });
    setKbReviewers([{ name: 'Frank Hu', account: 'CDP-hr-jia' }]);
    setKbOwnerSaved({ name: 'Frank Hu', account: 'CDP-hr-jia' });
    setKbReviewersSaved([{ name: 'Frank Hu', account: 'CDP-hr-jia' }]);
    setKbKnowledgeSearch('');
    setKbUnbindConfirm(false);
    setKbBindConfirm(null);
    setKbPickerMode(null);
    setKbPickerClosing(false);
    setKbPickerDept('hr');
    setKbPickerSearch('');
    setKbPickerSelected([]);
    setKbPickerActiveIndex(0);
    setKbWorkspaceId('');
    setKbBoundWorkspace('ws-pay-assistant');
    setRuleCategory('全部');
    setRuleOntology('全部');
    setRuleLayer('全部');
    setRuleSearch('');
    setRuleTab('全部');
    setRuleDomain('全部');
    setRuleRegion('全部');
    setRuleCustomer('全部');
    setRuleMenuOpen(null);
    setRuleCreateMenuOpen(false);
    setRuleImportOpen(false);
    setRuleImportClosing(false);
    setRuleImportStep(1);
    setRuleImportFile(null);
    setRuleImportConfirmed([]);
    setRuleImportDragging(false);
    setRuleImportParsing(false);
    setRuleImportParsePhase(0);
    setRuleImportDiscardConfirm(false);
    setKbCreateDiscardConfirm(false);
    setRuleDraftOpen(false);
    setRuleDraftClosing(false);
    clearRuleImportTimers();
    setOntologyView('table');
    setOntologySearch('');
  }, [activeBrainTab]);
  useEffect(() => {
    if (!sourceMenuOpen) return undefined;
    const close = () => setSourceMenuOpen(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [sourceMenuOpen]);
  useEffect(() => {
    if (!ruleMenuOpen) return undefined;
    const close = () => setRuleMenuOpen(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [ruleMenuOpen]);
  useEffect(() => {
    if (!ruleCreateMenuOpen) return undefined;
    const close = (event) => {
      if (event.target instanceof Node && ruleCreateMenuRef.current?.contains(event.target)) return;
      setRuleCreateMenuOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setRuleCreateMenuOpen(false);
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('click', close);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [ruleCreateMenuOpen]);
  useEffect(() => {
    if (!selectedOntology && !selectedKb && !kbPickerMode && !selectedKbFile && !kbCreateOpen && !ruleImportOpen && !ruleDraftOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (ruleDraftOpen) {
        closeRuleDraftDrawer();
        return;
      }
      if (ruleImportOpen) {
        closeRuleImportDrawer();
        return;
      }
      if (kbPickerMode) {
        setKbPickerClosing(true);
        return;
      }
      if (kbCreateOpen) {
        closeKbCreateDrawer();
        return;
      }
      if (selectedKbItem) {
        setKbItemDrawerClosing(true);
        return;
      }
      if (selectedKbFile) {
        setKbFileDrawerClosing(true);
        return;
      }
      if (selectedOntology) setDrawerClosing(true);
      if (selectedKb) {
        if (kbDrawerTab === 'settings' && kbSettingsDirty) {
          setKbSettingsDiscardAction('close');
          return;
        }
        setKbDrawerClosing(true);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectedOntology, selectedKb, selectedKbItem, selectedKbFile, kbPickerMode, kbCreateOpen, ruleImportOpen, ruleDraftOpen, kbDrawerTab, kbSettingsDirty, kbCreateDirty, ruleImportDirty, kbCreateDiscardConfirm, ruleImportDiscardConfirm]);
  const tabMeta = {
    'brain-ontology': {
      label: '本体空间',
      desc: '业务模型与实体定义',
      info: '查看本客户可见的本体空间，点击「进入」可查看每个本体的对象（类型）与固定取值。',
    },
    'brain-knowledge': {
      label: '知识库',
      desc: '结构化知识与文档管理',
      info: '管理本客户可管理的知识库，点击「进入」可查看原文件、待审核与设置。',
    },
    'brain-rule': {
      label: '规则库',
      desc: '业务规则与策略配置',
      info: '管理业务规则与策略配置，查看规则的生效范围与关联本体。',
    },
  }[activeBrainTab] ?? { label: '本体空间', desc: '', info: '' };

  const sourceTagClass = {
    本客户副本: 'bg-[#EAF8EF] text-[#1E9E5A]',
    通用: 'bg-[#EAF1FF] text-[#002FA7]',
    'CDP 自有': 'bg-[#E6F7F7] text-[#0E8A8A]',
    服务客户: 'bg-[#EAF1FF] text-[#1E5EFF]',
  };
  const ontologyList = [
    {
      id: 'legal',
      name: '法律法规',
      code: 'legal_C-CDP-001',
      desc: '国家地区、行政区域、政府机构，以及法律、法规、规章、规范性文件的知识库用的领域标签',
      source: '本客户副本',
      modules: '国家地区与法律法规、CDP 的产品与客户（本客户）',
      objectCount: 10,
      fixedCount: 11,
      knowledge: '—',
      objects: ['国家地区', '行政区域', '政府机构', '法律法规', '行政法规', '部门规章', '地方性法规', '自治条例', '规范性文件', '司法案例'],
      fixedValues: ['地区编码', '行政区划级别', '生效日期', '失效日期', '法规文号', '发布机关', '法规层级', '适用地区', '政策类别', '效力状态', '版本号'],
    },
    {
      id: 'product',
      name: '产品知识',
      code: 'product_C-CDP-001',
      desc: '软件产品、子应用、功能菜单、第三方系统对接和客户企业的知识库用的领域标签。内容由组织自己导入，平台模块不带这个标签',
      source: '本客户副本',
      modules: '国家地区与法律法规、CDP 的产品与客户（本客户）',
      objectCount: 10,
      fixedCount: 11,
      knowledge: 'CDP 产品知识库',
      objects: ['软件产品', '子应用', '功能菜单', '第三方系统', '客户企业', '产品模块', '接口服务', '数据对象', '业务流程', '知识文档'],
      fixedValues: ['产品名称', '产品版本', '模块编码', '菜单路径', '系统类型', '对接方式', '客户名称', '所属行业', '启用状态', '上线日期', '文档版本'],
    },
    {
      id: 'general',
      name: '通用',
      code: '',
      desc: '最上层的本体空间：社保和公积金的法规，概念和每个城市、每个生效期的上下限，带出处。CDP Know How 和每个服务客户的算薪都只读引用它。',
      source: '通用',
      modules: '法规（社保与公积金）',
      objectCount: 1,
      fixedCount: 2,
      knowledge: '—',
      objects: ['社保公积金法规'],
      fixedValues: ['社保缴费基数上下限', '公积金缴存比例'],
    },
    {
      id: 'knowhow',
      name: 'CDP Know How',
      code: '',
      desc: 'CDP 自己的算薪知识：对象、关系、动作和规则，为每个服务客户算薪时只读引用；客户看不到。',
      source: 'CDP 自有',
      modules: '通用',
      objectCount: 15,
      fixedCount: 1,
      knowledge: '—',
      objects: ['员工', '雇佣关系', '岗位', '部门', '薪酬项目', '算薪周期', '考勤记录', '社保方案', '公积金方案', '个税规则', '薪资单', '发薪批次', '调整单', '审批流程', '报表'],
      fixedValues: ['通用算薪口径'],
    },
    {
      id: 'salary-ksf',
      name: '薪资（康师傅）',
      code: '',
      desc: 'CDP 为服务客户维护的算薪本体：对象、固定取值、相关规则和动作。',
      source: '服务客户',
      modules: '通用、CDP Know How',
      objectCount: 0,
      fixedCount: 0,
      knowledge: '—',
      objects: [],
      fixedValues: [],
    },
    {
      id: 'salary-clientb',
      name: '薪资（客户B）',
      code: '',
      desc: 'CDP 为服务客户维护的算薪本体：对象、固定取值、相关规则和动作。',
      source: '服务客户',
      modules: '通用、CDP Know How',
      objectCount: 0,
      fixedCount: 0,
      knowledge: '—',
      objects: [],
      fixedValues: [],
    },
  ];
  const sourceOptions = ['本客户副本', '通用', 'CDP 自有', '服务客户'];
  const ontologyKeyword = ontologySearch.trim().toLowerCase();
  const filteredOntologyList = ontologyList.filter((item) => {
    if (sourceFilter && item.source !== sourceFilter) return false;
    if (!ontologyKeyword) return true;
    return (
      item.name.toLowerCase().includes(ontologyKeyword) ||
      (item.code ?? '').toLowerCase().includes(ontologyKeyword) ||
      item.desc.toLowerCase().includes(ontologyKeyword)
    );
  });
  const ontologyEmptyMessage = ontologyKeyword ? '没有匹配的本体空间' : '当前来源下暂无本体空间';
  const defaultKnowledgeBases = [
    {
      id: 'cdp-product-kb',
      name: 'CDP 产品知识库',
      subName: 'CDP 产品知识库',
      ontology: 'product',
      owner: 'CDP-hr-jia',
      docCount: 1,
      pendingCount: 0,
      roles: '负责人、审核人',
      files: [
        { name: 'CDP 产品知识库使用说明.docx', meta: '128 KB · 2026-12-10', status: '在用' },
      ],
      pending: [],
    },
  ];
  const knowledgeBases = [...defaultKnowledgeBases, ...kbCustomBases];
  const kbCreateTagOptions = ontologyList.map((item) => item.name);
  const kbCreateDuplicate =
    Boolean(kbCreateName.trim()) && knowledgeBases.some((kb) => kb.name === kbCreateName.trim());
  const kbPickerKeyword = kbPickerSearch.trim().toLowerCase();
  const kbPickerEmployees = kbPickerKeyword
    ? kbAllEmployees.filter(
        (employee) =>
          employee.name.toLowerCase().includes(kbPickerKeyword) ||
          employee.account.toLowerCase().includes(kbPickerKeyword)
      )
    : kbAllEmployees.filter((employee) => employee.deptId === kbPickerDept);
  const kbFileList = [
    {
      id: 'doc-524cfd9e4b83',
      title: 'wester基础操作介绍',
      version: '1.0',
      layer: 'CDP 方法论',
      revision: 1,
      validRange: '2026-12-01 ~ 2027-04-01',
      uploader: 'CDP-hr-jia',
      chunkCount: 61,
      ingestStatus: 'done',
      dir: 'none',
      chunks: [
        {
          no: 1,
          text: 'wester基础操作介绍 Provide adoptable, reliable and scalable HCM services through integrated software platform C-II Wester基础操作介绍 日期: 2020-3-30',
          tag: '',
        },
        {
          no: 2,
          text: '培训目录 组织管理 组织信息管理、组织结构图、汇报关系图 人事管理 员工的入离职管理、员工的信息查看和修改、人事报表 薪资管理 PY1：算薪核算（数据汇总检查、数据准备、薪资计算、薪资锁定、薪资支付、完成发薪）-----薪资期结、银行报盘、历史薪资数据、薪资报表 PY2薪资输入-----薪资核算（标识收款人、薪资计算、薪资锁定、薪资支付、完成发薪、）-----薪资核算结果、薪资报表、高级报表中心 说明：Westar项目的老项目使用的是PY1版本，新项目（2019年下半年）统一使用Wester-PY2版本。 组织管理 组织管理—信息管理',
          tag: '培训目录',
        },
        {
          no: 3,
          text: '培训目录 13 CDP ★ 组织结构列表 简体中文 duke.song 首页 组织名称 显示层级 类别 上级组织 主管企业架构管理 品组织结构图 成本中心 新增组织信息 按模板整理信息后,汇报关系图 输入需要筛选的组织信息 批量上传组织信息组织结构管理 即可对其进行筛选组织管理记录数 (9) Q 组织结构树 自工作地点 选中需要删除的组织信息后可对其进行删除 组织编码 组织名称 显示层级 类别 上级组织 主管成本中心 停用日期 关联职位数 计划编制人数 在职人数 下级组织 所有在职人数 关联考勤点 法人公司 法人公司DRG0001 1 9999-12-31 0 职位管理 ORG0002 上海 2 9999-12-31 0 0 成本中心 ORG0003 北京 2 9999-12-31 0 下载组织信息，默认下载预算管理 ORG0004 人事部 可以查看该组织信息的明细信息99-12-31 1 0 所有组织信息 人事管理 ORG0005 航点 3 上海 9999-12-31 0 0 薪资管理 ORG0006 服务部 3 上海 9999-12-31 0 0 考勤管理 ORG0007 市场部 3 北京 9999-12-31 0 0 组织报表中心 ORG0009 财务部 3 北京 9999-12-31 0 0 高级报表中心每页记录100 基本设置 组织管理—信息管理—新增 14',
          tag: '培训目录',
        },
        {
          no: 4,
          text: '培训目录 14 CDP ★ 组织结构 简体中文 duke.song 首页 新增组织单元',
          tag: '培训目录',
        },
        {
          no: 5,
          text: '培训目录 品企业架构管理 组织编 组织结构图 带*字段为必填字段 显示层级 汇报关系图 组织名称* 组织结构管理',
          tag: '培训目录',
        },
        {
          no: 6,
          text: '培训目录 组织管理 上级组织 在系统中新增第一个组织---根组织 工作地点 法人公司名称 时，该上级组织不填写，新增非根 法人公司 工作地点 组织时则必须填写 职位管理 成本中心 成本中心 主管',
          tag: '培训目录',
        },
      ],
    },
  ];
  const kbIngestStatusLabel = { done: '已完成', pending: '处理中', failed: '失败' };
  const getKbIngestStatusLabel = (status) => kbIngestStatusLabel[status] ?? status;
  const kbTaskStepLabel = { done: '解析与切片完成', pending: '解析与切片中', failed: '解析失败' };
  const kbActiveFiles = selectedKb
    ? [
        ...(selectedKb.id === 'cdp-product-kb' ? kbFileList : []),
        ...(kbImportedByKb[selectedKb.id]?.files ?? []),
      ]
    : [];
  const kbFilteredFiles = kbActiveFiles.filter((file) => {
    if (kbFileDir !== 'all' && file.dir !== kbFileDir) return false;
    if (kbIngestFilter !== '全部' && getKbIngestStatusLabel(file.ingestStatus) !== kbIngestFilter) return false;
    return true;
  });
  const kbFilteredTasks = kbActiveFiles.filter(
    (file) => kbTaskStatusFilter === '全部' || getKbIngestStatusLabel(file.ingestStatus) === kbTaskStatusFilter
  );
  const kbSortedFiles = kbFileSort
    ? [...kbFilteredFiles].sort((a, b) =>
        kbFileSort === 'asc' ? a.validRange.localeCompare(b.validRange) : b.validRange.localeCompare(a.validRange)
      )
    : kbFilteredFiles;
  const kbKnowledgeItems = [
    {
      id: 'kb-k1',
      title: 'wester基础操作介绍',
      lines: [
        'Provide adoptable, reliable and scalable HCM services through integrated software platform',
        'C-II Wester基础操作介绍',
        '日期: 2020-3-30',
      ],
      scope: '2026-12-01 ~ 2027-04-01',
      source: '上传文件',
      status: '在用',
      file: 'wester基础操作介绍',
      fileMeta: '1.0 · 第1段',
      version: '1.0 (1)',
      chapter: '没有章节',
      paragraph: '第 1 段',
      ontology: 'CN',
      ontologyLabel: '没有打本体标签',
    },
    {
      id: 'kb-k2',
      title: '培训目录',
      lines: ['组织管理'],
      scope: '2026-12-01 ~ 2027-04-01',
      source: '上传文件',
      status: '在用',
      file: 'wester基础操作介绍',
      fileMeta: '1.0 · 第2段',
      version: '1.0 (1)',
      chapter: '没有章节',
      paragraph: '第 2 段',
      ontology: 'EDUCATION',
      ontologyLabel: 'EDUCATION',
    },
    {
      id: 'kb-k3',
      title: '人事管理',
      lines: ['员工的入离职管理、员工的信息查看和修改、人事报表'],
      scope: '',
      source: '',
      status: '',
      file: '',
      fileMeta: '',
      version: '',
      chapter: '',
      paragraph: '',
      ontology: 'BJ',
      ontologyLabel: 'BJ',
    },
    {
      id: 'kb-k4',
      title: '薪资管理',
      lines: [
        'PY1：算薪核算（数据汇总检查、数据准备、薪资计算、薪资锁定、薪资支付、完成发薪）-----薪资明细、银行报盘、历史薪资数据、薪资报表',
        'PY2薪资输入-----薪资核算（标识收款人、薪资计算、薪资锁定、薪资支付、完成发薪、）-----薪资核算结果、薪资报表、高级报表中心',
        '说明：Wester1项目的老项目使用的是PY1版本，新项目（2018年下半年）统一使用Wester-PY2版本。',
      ],
      scope: '',
      source: '',
      status: '',
      file: '',
      fileMeta: '',
      version: '',
      chapter: '',
      paragraph: '',
      ontology: 'REPORT',
      ontologyLabel: 'REPORT',
    },
    {
      id: 'kb-k5',
      title: '组织管理',
      lines: [],
      scope: '',
      source: '',
      status: '',
      file: '',
      fileMeta: '',
      version: '',
      chapter: '',
      paragraph: '',
      ontology: '',
      ontologyLabel: '没有打本体标签',
    },
  ];
  const kbActiveKnowledgeItems = selectedKb
    ? [
        ...(selectedKb.id === 'cdp-product-kb' ? kbKnowledgeItems : []),
        ...(kbImportedByKb[selectedKb.id]?.knowledge ?? []),
      ]
    : [];
  const kbOntologyFilters = [
    { key: 'all', label: '全部' },
    { key: 'AMENDED', label: 'AMENDED' },
    { key: 'BJ', label: 'BJ' },
    { key: 'CN', label: 'CN' },
    { key: 'EDUCATION', label: 'EDUCATION' },
    { key: 'FIELD', label: 'FIELD' },
    { key: 'INTEGRATION', label: 'INTEGRATION' },
    { key: 'REPORT', label: 'REPORT' },
    { key: 'SH', label: 'SH' },
    { key: 'TEMPLATE', label: 'TEMPLATE' },
    { key: 'untagged', label: '未打本体标签' },
  ].map((item) => ({
    ...item,
    count:
      item.key === 'all'
        ? kbActiveKnowledgeItems.length
        : item.key === 'untagged'
          ? kbActiveKnowledgeItems.filter((entry) => !entry.ontology).length
          : kbActiveKnowledgeItems.filter((entry) => entry.ontology === item.key).length,
  }));
  const kbKnowledgeKeyword = kbKnowledgeSearch.trim().toLowerCase();
  const filteredKbKnowledgeItems = kbActiveKnowledgeItems.filter((item) => {
    if (kbStatusFilter !== '全部' && item.status !== kbStatusFilter) return false;
    if (kbOntologyFilter !== 'all') {
      if (kbOntologyFilter === 'untagged') {
        if (item.ontology) return false;
      } else if (item.ontology !== kbOntologyFilter) {
        return false;
      }
    }
    if (!kbKnowledgeKeyword) return true;
    return (
      item.title.toLowerCase().includes(kbKnowledgeKeyword) ||
      item.lines.some((line) => line.toLowerCase().includes(kbKnowledgeKeyword)) ||
      (item.file ?? '').toLowerCase().includes(kbKnowledgeKeyword)
    );
  });
  const kbKeyword = kbSearch.trim().toLowerCase();
  const filteredKbs = kbKeyword
    ? knowledgeBases.filter((kb) =>
        kb.name.toLowerCase().includes(kbKeyword) || kb.subName.toLowerCase().includes(kbKeyword))
    : knowledgeBases;
  const KB_PAGE_SIZE = 10;
  const kbTotalPages = Math.max(1, Math.ceil(filteredKbs.length / KB_PAGE_SIZE));
  const currentKbPage = Math.min(kbPage, kbTotalPages);
  const pagedKbs = filteredKbs.slice((currentKbPage - 1) * KB_PAGE_SIZE, currentKbPage * KB_PAGE_SIZE);
  const ruleFilterConfigs = [
    {
      key: 'category',
      label: '种类',
      value: ruleCategory,
      setValue: setRuleCategory,
      options: ['全部', '算薪', '考勤', '社保', '个税', '校验'],
    },
    {
      key: 'ontology',
      label: '本体',
      value: ruleOntology,
      setValue: setRuleOntology,
      options: ['全部', 'person', 'employment', 'position', 'department', 'product'],
    },
    {
      key: 'layer',
      label: '层',
      value: ruleLayer,
      setValue: setRuleLayer,
      options: ['全部', '平台层', '租户层', '服务客户'],
    },
  ];
  const ruleSubFilters = [
    {
      key: 'domain',
      label: '适用法域',
      value: ruleDomain,
      setValue: setRuleDomain,
      options: ['全部', '中国大陆', '中国香港'],
    },
    {
      key: 'region',
      label: '省市',
      value: ruleRegion,
      setValue: setRuleRegion,
      options: ['全部', '上海', '北京', '广东', '江苏'],
    },
    {
      key: 'customer',
      label: '服务客户',
      value: ruleCustomer,
      setValue: setRuleCustomer,
      options: ['全部', 'ksf·康师傅'],
    },
  ];
  const ruleTabs = [
    { key: '全部', count: 0 },
    { key: '评审中', count: 0 },
    { key: '生效', count: null },
    { key: '草稿', count: null },
    { key: '停用', count: null },
  ];
  const ruleColumns = ['规则', '种类', '管哪个本体的哪个属性', '层', '适用法域', '服务客户', '结果', '版本', '状态', '规则负责人'];
  const ruleHeaderFilters = {
    种类: { menuId: 'header-category', value: ruleCategory, setValue: setRuleCategory, options: ['全部', '算薪', '考勤', '社保', '个税', '校验'] },
    层: { menuId: 'header-layer', value: ruleLayer, setValue: setRuleLayer, options: ['全部', '平台层', '租户层', '服务客户'] },
    状态: { menuId: 'header-status', value: ruleTab, setValue: setRuleTab, options: ['全部', '评审中', '生效', '草稿', '停用'] },
  };
  const ruleList = [];
  const ruleHasActiveFilter =
    ruleSearch.trim() !== '' ||
    ruleTab !== '全部' ||
    [ruleCategory, ruleOntology, ruleLayer, ruleDomain, ruleRegion, ruleCustomer].some(
      (value) => value !== '全部'
    );
  const resetRuleFilters = () => {
    setRuleCategory('全部');
    setRuleOntology('全部');
    setRuleLayer('全部');
    setRuleDomain('全部');
    setRuleRegion('全部');
    setRuleCustomer('全部');
    setRuleTab('全部');
    setRuleSearch('');
  };

  return (
    <section
      aria-label="业务大脑"
      className="panel relative flex min-w-0 flex-1 flex-col gap-4 overflow-hidden rounded-2xl bg-white p-3 sm:p-4"
    >
      <header className="relative z-30 flex min-h-10 shrink-0 items-center gap-2 sm:gap-3">
        <IconButton
          label={leftOpen ? '收起导航' : '展开导航'}
          icon={<DesignIcon name="svg_c6313bc0.svg" className={`h-[18px] w-[18px] transition-transform ${leftOpen ? 'rotate-180' : ''}`} />}
          onClick={onCollapseNav}
        />
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <h1 className="truncate text-base font-bold leading-6 text-[#333]">{tabMeta.label}</h1>
          {tabMeta.info && (
            <span className="group relative flex shrink-0 items-center">
              <button
                type="button"
                aria-label={`${tabMeta.label}说明`}
                className="flex h-5 w-5 items-center justify-center rounded-full text-[#718096] transition-colors hover:bg-[#F0F5FF] hover:text-[#002FA7]"
              >
                <Info className="h-4 w-4" />
              </button>
              <span className="pointer-events-none absolute left-0 top-full z-[90] mt-2 w-64 rounded-lg bg-black/[0.88] px-3 py-2 text-xs leading-[18px] text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                {tabMeta.info}
              </span>
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => openRuleImportDrawer(activeBrainTab === 'brain-knowledge' ? 'knowledge' : 'rule')}
          className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#002FA7] px-4 text-sm text-white transition-colors hover:bg-[#123FB5]"
        >
          <Sparkles className="h-4 w-4" />
          上传文件，AI 解析
        </button>
      </header>

      <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto pb-2">
        {activeBrainTab === 'brain-ontology' && (
          <>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex h-9 w-[240px] max-w-full items-center gap-2 rounded-lg bg-[#F8F8F8] px-3 transition-colors focus-within:bg-[#F0F5FF]">
                  <Search className="h-4 w-4 shrink-0 text-[#718096]" />
                  <input
                    type="text"
                    value={ontologySearch}
                    onChange={(event) => setOntologySearch(event.target.value)}
                    placeholder="搜索本体"
                    className="h-full w-full bg-transparent text-sm text-[#1B2559] placeholder:text-[#718096]/70 focus:outline-none"
                  />
                  {ontologySearch && (
                    <button
                      type="button"
                      aria-label="清空搜索"
                      onClick={() => setOntologySearch('')}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#718096] transition-colors hover:bg-[#EEF0F5] hover:text-[#1B2559]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
                <div className="relative flex w-[140px] shrink-0 items-center gap-1 rounded-lg bg-[#F8F8F8] p-1">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1 top-1 bottom-1 w-[64px] rounded-md bg-white shadow-[0_1px_2px_rgba(27,37,89,0.08)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ transform: ontologyView === 'card' ? 'translateX(68px)' : 'translateX(0)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setOntologyView('table')}
                    className={`relative z-10 inline-flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md py-1 text-xs font-medium transition-colors ${
                      ontologyView === 'table' ? 'text-[#002FA7]' : 'text-[#718096] hover:text-[#002FA7]'
                    }`}
                  >
                    列表
                    <List className="h-3.5 w-3.5 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOntologyView('card')}
                    className={`relative z-10 inline-flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md py-1 text-xs font-medium transition-colors ${
                      ontologyView === 'card' ? 'text-[#002FA7]' : 'text-[#718096] hover:text-[#002FA7]'
                    }`}
                  >
                    卡片
                    <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </div>
              </div>
              <div className={ontologyView === 'table' ? 'rounded-2xl bg-[#F8F9FA] p-2 sm:p-3' : ''}>
                {ontologyView === 'table' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1000px] border-separate border-spacing-y-1.5 text-left">
                    <thead>
                      <tr className="text-xs text-[#718096]">
                        <th className="px-4 py-2 font-normal">本体</th>
                        <th className="px-3 py-2 font-normal">
                          <div className="relative inline-block">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setSourceMenuOpen((v) => !v);
                              }}
                              onKeyDown={(event) =>
                                handleMenuTriggerKeyDown(event, sourceMenuOpen, () => setSourceMenuOpen(false))
                              }
                              aria-expanded={sourceMenuOpen}
                              aria-haspopup="menu"
                              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-[#E9EDF7] ${
                                sourceFilter ? 'bg-[#E9EDF7] font-medium text-[#002FA7]' : ''
                              }`}
                            >
                              来源
                              <ChevronDown className={`h-3 w-3 transition-transform ${sourceMenuOpen ? 'rotate-180' : ''}`} />
                            </button>
                            {sourceMenuOpen && (
                              <div
                                role="menu"
                                onClick={(event) => event.stopPropagation()}
                                onKeyDown={(event) =>
                                  handleMenuKeyDown(event, () => setSourceMenuOpen(false), null)
                                }
                                className="absolute left-0 top-full z-40 mt-1 w-40 animate-fade-up rounded-xl bg-white p-1 text-xs text-[#41475E] shadow-panel"
                              >
                                {['全部来源', ...sourceOptions].map((option) => {
                                  const value = option === '全部来源' ? null : option;
                                  const selected = sourceFilter === value;
                                  return (
                                    <button
                                      key={option}
                                      type="button"
                                      onClick={() => {
                                        setSourceFilter(value);
                                        setSourceMenuOpen(false);
                                      }}
                                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#F4F6FB] ${
                                        selected ? 'text-[#002FA7]' : ''
                                      }`}
                                    >
                                      {option}
                                      {selected && <Check className="h-3.5 w-3.5" />}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </th>
                        <th className="px-3 py-2 font-normal">组成模块</th>
                        <th className="px-3 py-2 text-center font-normal">对象（类型）</th>
                        <th className="px-3 py-2 text-center font-normal">固定取值</th>
                        <th className="px-3 py-2 font-normal">关联知识库</th>
                        <th className="px-4 py-2 text-right font-normal">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOntologyList.length === 0 && (
                        <tr>
                          <td colSpan={7} className="rounded-xl bg-white px-4 py-12 text-center text-sm text-[#718096]">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <span>{ontologyEmptyMessage}</span>
                              {ontologyKeyword && (
                                <button
                                  type="button"
                                  onClick={() => setOntologySearch('')}
                                  className="text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                                >
                                  清空搜索
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                      {filteredOntologyList.map((item) => (
                        <tr
                          key={item.id}
                          tabIndex={0}
                          onClick={() => openOntologyDrawer(item)}
                          onKeyDown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              openOntologyDrawer(item);
                            }
                          }}
                          className="group cursor-pointer align-middle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#002FA7]/40"
                        >
                          <td className="rounded-l-xl bg-white px-4 py-4 transition-colors group-hover:bg-[#F0F5FF]">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F0F5FF] text-[#002FA7]">
                                <Boxes className="h-3.5 w-3.5" />
                              </span>
                              <span className="text-sm font-semibold text-[#1B2559] transition-colors group-hover:text-[#002FA7]">{item.name}</span>
                              {item.code && (
                                <span className="rounded bg-[#F3F5FA] px-1.5 py-0.5 font-mono text-[11px] leading-[14px] text-[#718096]">{item.code}</span>
                              )}
                            </div>
                            <p className="mt-1 max-w-[360px] text-xs leading-[18px] text-[#718096]">{item.desc}</p>
                          </td>
                          <td className="whitespace-nowrap bg-white px-3 py-4 transition-colors group-hover:bg-[#F0F5FF]">
                            <span className={`inline-flex rounded-md px-2 py-0.5 text-xs ${sourceTagClass[item.source] ?? 'bg-[#F0F5FF] text-[#002FA7]'}`}>
                              {item.source}
                            </span>
                          </td>
                          <td className="bg-white px-3 py-4 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">{item.modules}</td>
                          <td className="bg-white px-3 py-4 text-center transition-colors group-hover:bg-[#F0F5FF]">
                            <span className={`inline-flex min-w-[30px] items-center justify-center rounded-md px-2 py-0.5 text-xs font-medium ${item.objectCount > 0 ? 'bg-[#E4EDFF] text-[#002FA7]' : 'bg-[#F0F2F7] text-[#718096]'}`}>
                              {item.objectCount}
                            </span>
                          </td>
                          <td className="bg-white px-3 py-4 text-center transition-colors group-hover:bg-[#F0F5FF]">
                            <span className={`inline-flex min-w-[30px] items-center justify-center rounded-md px-2 py-0.5 text-xs font-medium ${item.fixedCount > 0 ? 'bg-[#E4EDFF] text-[#002FA7]' : 'bg-[#F0F2F7] text-[#718096]'}`}>
                              {item.fixedCount}
                            </span>
                          </td>
                          <td className="bg-white px-3 py-4 text-sm text-[#718096] transition-colors group-hover:bg-[#F0F5FF]">
                            {item.knowledge === '—' ? (
                              <span className="text-[#718096]/60">—</span>
                            ) : (
                              <span className="text-[#1B2559]">{item.knowledge}</span>
                            )}
                          </td>
                          <td className="rounded-r-xl bg-white px-4 py-4 text-right transition-colors group-hover:bg-[#F0F5FF]">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                openOntologyDrawer(item);
                              }}
                              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                            >
                              进入
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                ) : filteredOntologyList.length === 0 ? (
                  <div className="rounded-xl bg-white px-4 py-12 text-center text-sm text-[#718096]">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <span>{ontologyEmptyMessage}</span>
                      {ontologyKeyword && (
                        <button
                          type="button"
                          onClick={() => setOntologySearch('')}
                          className="text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                        >
                          清空搜索
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {filteredOntologyList.map((item) => (
                      <div
                        key={item.id}
                        tabIndex={0}
                        onClick={() => openOntologyDrawer(item)}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openOntologyDrawer(item);
                          }
                        }}
                        className="group flex cursor-pointer flex-col rounded-xl border border-[#E9EDF7] bg-white p-4 transition-all hover:border-[#C9D6FF] hover:bg-[#F0F5FF] hover:shadow-[0_2px_8px_rgba(0,47,167,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#002FA7]/40"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F0F5FF] text-[#002FA7]">
                                <Boxes className="h-3.5 w-3.5" />
                              </span>
                              <p className="min-w-0 flex-1 truncate text-sm font-semibold text-[#1B2559] transition-colors group-hover:text-[#002FA7]" title={item.name}>{item.name}</p>
                            </div>
                            {item.code && (
                              <span className="mt-1.5 inline-block max-w-full truncate rounded bg-[#F3F5FA] px-1.5 py-0.5 font-mono text-[11px] leading-[14px] text-[#718096]">{item.code}</span>
                            )}
                          </div>
                          <span className={`inline-flex shrink-0 rounded-md px-2 py-0.5 text-xs ${sourceTagClass[item.source] ?? 'bg-[#F0F5FF] text-[#002FA7]'}`}>
                            {item.source}
                          </span>
                        </div>
                        <p className="mt-3 line-clamp-2 text-xs leading-[18px] text-[#718096]" title={item.desc}>{item.desc}</p>
                        <div className="mt-3 grid grid-cols-2 divide-x divide-[#EEF0F5] rounded-lg bg-[#F8F9FA]">
                          <div className="px-3 py-2.5">
                            <p className="text-[11px] leading-4 text-[#718096]">对象（类型）</p>
                            <p className={`mt-1 text-base font-semibold leading-6 ${item.objectCount > 0 ? 'text-[#002FA7]' : 'text-[#718096]'}`}>{item.objectCount}</p>
                          </div>
                          <div className="px-3 py-2.5">
                            <p className="text-[11px] leading-4 text-[#718096]">固定取值</p>
                            <p className={`mt-1 text-base font-semibold leading-6 ${item.fixedCount > 0 ? 'text-[#002FA7]' : 'text-[#718096]'}`}>{item.fixedCount}</p>
                          </div>
                        </div>
                        <div className="mt-3 space-y-1.5 border-t border-[#EEF0F5] pt-3 text-xs leading-[18px]">
                          <p className="flex items-start gap-2" title={item.modules}>
                            <span className="w-[60px] shrink-0 text-[#718096]/70">组成模块</span>
                            <span className="min-w-0 flex-1 truncate text-[#41475E]">{item.modules}</span>
                          </p>
                          <p className="flex items-start gap-2" title={item.knowledge}>
                            <span className="w-[60px] shrink-0 text-[#718096]/70">关联知识库</span>
                            <span className={`min-w-0 flex-1 truncate ${item.knowledge === '—' ? 'text-[#718096]/60' : 'text-[#1B2559]'}`}>{item.knowledge}</span>
                          </p>
                        </div>
                        <div className="mt-auto flex justify-end pt-4">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openOntologyDrawer(item);
                            }}
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                          >
                            进入
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {sourceFilter && (
                  <div className="mt-2 flex items-center justify-between rounded-xl bg-white px-4 py-2.5 text-xs text-[#718096]">
                    <span>已筛选来源：{sourceFilter}，共 {filteredOntologyList.length} 个</span>
                    <button
                      type="button"
                      onClick={() => setSourceFilter(null)}
                      className="text-[#002FA7] transition-colors hover:underline"
                    >
                      清除筛选
                    </button>
                  </div>
                )}
              </div>

              {selectedOntology && (
                <div className="fixed inset-0 z-[80] flex justify-end">
                  <div
                    aria-hidden="true"
                    onClick={closeOntologyDrawer}
                    className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${drawerClosing ? 'opacity-0' : 'opacity-100'}`}
                  />
                  <aside
                    ref={ontologyDrawerRef}
                    tabIndex={-1}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${selectedOntology.name} 详情`}
                    onAnimationEnd={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (drawerClosing) {
                        setSelectedOntology(null);
                        setDrawerClosing(false);
                      }
                    }}
                    className={`relative z-10 flex h-full w-full max-w-[560px] flex-col overflow-hidden rounded-l-lg bg-white shadow-panel ${
                      drawerClosing ? 'animate-drawer-out' : 'animate-drawer-in'
                    }`}
                  >
                    <header className="flex shrink-0 items-center gap-2 border-b border-[#E9EDF7] px-5 py-4">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F0F5FF] text-[#002FA7]">
                          <Boxes className="h-3.5 w-3.5" />
                        </span>
                        <h2 className="truncate text-base font-semibold text-[#1B2559]">{selectedOntology.name}</h2>
                        {selectedOntology.code && (
                          <span className="rounded bg-[#F8F8F8] px-1.5 py-0.5 font-mono text-[11px] leading-[14px] text-[#718096]">{selectedOntology.code}</span>
                        )}
                        <span className={`inline-flex rounded-md px-2 py-0.5 text-xs ${sourceTagClass[selectedOntology.source] ?? 'bg-[#F0F5FF] text-[#002FA7]'}`}>
                          {selectedOntology.source}
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="关闭"
                        onClick={closeOntologyDrawer}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </header>

                    <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto p-5">
                      <p className="text-sm leading-[22px] text-[#718096]" title={selectedOntology.desc}>{selectedOntology.desc}</p>
                      <div className="mt-4 grid grid-cols-3 gap-3">
                        <div className="rounded-lg bg-[#F8F8F8] px-4 py-3">
                          <p className="text-xs text-[#718096]">对象（类型）</p>
                          <p className="mt-1 text-lg font-semibold text-[#1B2559]">{selectedOntology.objectCount}</p>
                        </div>
                        <div className="rounded-lg bg-[#F8F8F8] px-4 py-3">
                          <p className="text-xs text-[#718096]">固定取值</p>
                          <p className="mt-1 text-lg font-semibold text-[#1B2559]">{selectedOntology.fixedCount}</p>
                        </div>
                        <div className="rounded-lg bg-[#F8F8F8] px-4 py-3">
                          <p className="text-xs text-[#718096]">关联知识库</p>
                          <p className="mt-1 truncate text-sm font-medium leading-[26px] text-[#1B2559]">{selectedOntology.knowledge}</p>
                        </div>
                      </div>
                      <p className="mt-4 text-xs text-[#718096]/80">组成模块：{selectedOntology.modules}</p>

                      <div className="mt-5 rounded-xl border border-[#E9EDF7] bg-white p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-[#1B2559]">对象（类型）</h3>
                          <span className="rounded-full bg-[#002FA7]/10 px-2 py-0.5 text-xs text-[#002FA7]">{selectedOntology.objectCount}</span>
                        </div>
                        {selectedOntology.objects.length ? (
                          <div className="flex flex-wrap gap-2">
                            {selectedOntology.objects.map((item) => (
                              <span key={item} className="rounded-lg bg-[#F8F8F8] px-3 py-1.5 text-sm text-[#333333]">
                                {item}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="py-8 text-center text-sm text-[#718096]">暂无对象</p>
                        )}
                      </div>

                      <div className="mt-4 rounded-xl border border-[#E9EDF7] bg-white p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-[#1B2559]">固定取值</h3>
                          <span className="rounded-full bg-[#002FA7]/10 px-2 py-0.5 text-xs text-[#002FA7]">{selectedOntology.fixedCount}</span>
                        </div>
                        {selectedOntology.fixedValues.length ? (
                          <div className="flex flex-col gap-1.5">
                            {selectedOntology.fixedValues.map((item) => (
                              <div key={item} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-[#333333]">
                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#002FA7]/60" />
                                {item}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="py-8 text-center text-sm text-[#718096]">暂无固定取值</p>
                        )}
                      </div>
                    </div>
                  </aside>
                </div>
              )}
            </>
        )}

        {activeBrainTab === 'brain-knowledge' && (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="flex h-9 w-[240px] max-w-full items-center gap-2 rounded-lg bg-[#F8F8F8] px-3 transition-colors focus-within:bg-[#F0F5FF]">
                <Search className="h-4 w-4 shrink-0 text-[#718096]" />
                <input
                  type="text"
                  value={kbSearch}
                  onChange={(event) => {
                    setKbSearch(event.target.value);
                    setKbPage(1);
                  }}
                  placeholder="按库名搜索"
                  className="h-full w-full bg-transparent text-sm text-[#1B2559] placeholder:text-[#718096]/70 focus:outline-none"
                />
                {kbSearch && (
                  <button
                    type="button"
                    aria-label="清空搜索"
                    onClick={() => {
                      setKbSearch('');
                      setKbPage(1);
                    }}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#718096] transition-colors hover:bg-[#EEF0F5] hover:text-[#1B2559]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={openKbCreateDrawer}
                className="ml-auto flex h-9 items-center gap-1 rounded-lg bg-[#F0F5FF] px-4 text-sm text-[#002FA7] transition-colors hover:bg-[#E4EDFF]"
              >
                <Plus className="h-4 w-4" />
                新建知识库
              </button>
            </div>

            <div className="rounded-2xl bg-[#F8F9FA] p-2 sm:p-3">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] border-separate border-spacing-y-1.5 text-left">
                  <thead>
                    <tr className="text-xs text-[#718096]">
                      <th className="px-4 py-2 font-normal">库名</th>
                      <th className="px-3 py-2 font-normal">本体空间</th>
                      <th className="px-3 py-2 font-normal">负责人</th>
                      <th className="px-3 py-2 text-center font-normal">在用文档</th>
                      <th className="px-3 py-2 text-center font-normal">待审核</th>
                      <th className="px-3 py-2 font-normal">我的角色</th>
                      <th className="px-4 py-2 text-right font-normal">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagedKbs.length === 0 && (
                      <tr>
                        <td colSpan={7} className="rounded-xl bg-white px-4 py-12 text-center text-sm text-[#718096]">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <span>{kbSearch ? '没有匹配的知识库' : '暂无知识库'}</span>
                            {kbSearch && (
                              <button
                                type="button"
                                onClick={() => {
                                  setKbSearch('');
                                  setKbPage(1);
                                }}
                                className="text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                              >
                                清空搜索
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                    {pagedKbs.map((kb) => (
                      <tr
                        key={kb.id}
                        tabIndex={0}
                        onClick={() => openKbDrawer(kb)}
                        onKeyDown={(event) => {
                          if (event.target !== event.currentTarget) return;
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            openKbDrawer(kb);
                          }
                        }}
                        className="group cursor-pointer align-middle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#002FA7]/40"
                      >
                        <td className="rounded-l-xl bg-white px-4 py-4 transition-colors group-hover:bg-[#F0F5FF]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F0F5FF] text-[#002FA7]">
                              <Database className="h-3.5 w-3.5" />
                            </span>
                            <p className="text-sm font-semibold text-[#1B2559] transition-colors group-hover:text-[#002FA7]" title={kb.name}>{kb.name}</p>
                            {kbHighlightId === kb.id && (
                              <span className="rounded bg-[#E4EDFF] px-1.5 py-0.5 text-[11px] leading-[14px] text-[#002FA7]">刚刚创建</span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#718096]">{kb.subName}</p>
                        </td>
                        <td className="bg-white px-3 py-4 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">{kb.ontology}</td>
                        <td className="bg-white px-3 py-4 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">{kbMetaMap[kb.id]?.ownerChip?.account ?? kb.owner}</td>
                        <td className="bg-white px-3 py-4 text-center transition-colors group-hover:bg-[#F0F5FF]">
                          <span className={`inline-flex min-w-[30px] items-center justify-center rounded-md px-2 py-0.5 text-xs font-medium ${kb.docCount + (kbImportedByKb[kb.id]?.files?.length ?? 0) > 0 ? 'bg-[#E4EDFF] text-[#002FA7]' : 'bg-[#F0F2F7] text-[#718096]'}`}>
                            {kb.docCount + (kbImportedByKb[kb.id]?.files?.length ?? 0)}
                          </span>
                        </td>
                        <td className="bg-white px-3 py-4 text-center transition-colors group-hover:bg-[#F0F5FF]">
                          <span className={`inline-flex min-w-[30px] items-center justify-center rounded-md px-2 py-0.5 text-xs font-medium ${kb.pendingCount > 0 ? 'bg-[#FFF3E0] text-[#C77700]' : 'bg-[#F0F2F7] text-[#718096]'}`}>
                            {kb.pendingCount}
                          </span>
                        </td>
                        <td className="bg-white px-3 py-4 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">{kb.roles}</td>
                        <td className="rounded-r-xl bg-white px-4 py-4 text-right transition-colors group-hover:bg-[#F0F5FF]">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openKbDrawer(kb);
                            }}
                            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                          >
                            进入
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2 py-2 text-xs text-[#718096]">
                <span>共 {filteredKbs.length} 条</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={currentKbPage <= 1}
                    onClick={() => setKbPage((page) => Math.max(1, page - 1))}
                    className={`rounded-lg px-2.5 py-1.5 transition-colors ${
                      currentKbPage <= 1
                        ? 'cursor-not-allowed text-[#718096]/40'
                        : 'hover:bg-[#F0F5FF] hover:text-[#002FA7]'
                    }`}
                  >
                    上一页
                  </button>
                  {Array.from({ length: kbTotalPages }, (_, index) => index + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setKbPage(page)}
                      className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs transition-colors ${
                        currentKbPage === page
                          ? 'bg-[#E4EDFF] font-medium text-[#002FA7]'
                          : 'hover:bg-[#F0F5FF] hover:text-[#002FA7]'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={currentKbPage >= kbTotalPages}
                    onClick={() => setKbPage((page) => Math.min(kbTotalPages, page + 1))}
                    className={`rounded-lg px-2.5 py-1.5 transition-colors ${
                      currentKbPage >= kbTotalPages
                        ? 'cursor-not-allowed text-[#718096]/40'
                        : 'hover:bg-[#F0F5FF] hover:text-[#002FA7]'
                    }`}
                  >
                    下一页
                  </button>
                </div>
              </div>
            </div>

            {selectedKb && (
              <>
              <div className="fixed inset-0 z-[80] flex justify-end">
                <div
                  aria-hidden="true"
                  onClick={closeKbDrawer}
                  className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${kbDrawerClosing ? 'opacity-0' : 'opacity-100'}`}
                />
                <aside
                  ref={kbDrawerRef}
                  tabIndex={-1}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${selectedKb.name} 详情`}
                  onAnimationEnd={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (kbDrawerClosing) {
                      setSelectedKb(null);
                      setKbDrawerClosing(false);
                    }
                  }}
                  className={`relative z-10 flex h-full w-[80vw] max-w-none flex-col overflow-hidden rounded-l-lg bg-white shadow-panel ${
                    kbDrawerClosing ? 'animate-drawer-out' : 'animate-drawer-in'
                  }`}
                >
                  <header className="flex shrink-0 items-center gap-3 border-b border-[#E9EDF7] px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F0F5FF] text-[#002FA7]">
                          <Database className="h-3.5 w-3.5" />
                        </span>
                        <h2 className="min-w-0 flex-1 truncate text-base font-semibold text-[#1B2559]" title={selectedKb.name}>{selectedKb.name}</h2>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#718096]">我的角色：{selectedKb.roles}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="关闭"
                      onClick={closeKbDrawer}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </header>

                  <div className="flex shrink-0 items-center gap-5 border-b border-[#E9EDF7] px-5">
                    {[
                      { key: 'knowledge', label: '知识' },
                      { key: 'files', label: '原文件', count: kbActiveFiles.length },
                      { key: 'pending', label: '待审核', count: selectedKb.pendingCount },
                      { key: 'eval', label: '测评库' },
                      { key: 'settings', label: '设置' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => switchKbDrawerTab(tab.key)}
                        className={`relative flex items-center gap-1.5 py-3 text-sm transition-colors ${
                          kbDrawerTab === tab.key
                            ? 'font-medium text-[#002FA7]'
                            : 'text-[#41475E] hover:text-[#002FA7]'
                        }`}
                      >
                        {tab.label}
                        {tab.count !== undefined && (
                          <span
                            className={`rounded-full px-1.5 py-px text-xs ${
                              kbDrawerTab === tab.key
                                ? 'bg-[#E4EDFF] text-[#002FA7]'
                                : 'bg-[#F0F2F7] text-[#718096]'
                            }`}
                          >
                            {tab.count}
                          </span>
                        )}
                        {kbDrawerTab === tab.key && (
                          <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#002FA7]" />
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto bg-white p-4 [scrollbar-gutter:stable]">
                    {kbDrawerTab === 'knowledge' && (
                      <div className="flex min-h-full flex-col overflow-hidden rounded-xl bg-white">
                        <div className="flex h-14 shrink-0 items-end gap-5 border-b border-[#EEF0F5] px-4 pt-3">
                          {[
                            { key: 'list', label: '列表' },
                            { key: 'graph', label: '本体关联图' },
                          ].map((view) => (
                            <button
                              key={view.key}
                              type="button"
                              onClick={() => setKbKnowledgeView(view.key)}
                              className={`relative pb-2.5 text-sm font-medium transition-colors ${
                                kbKnowledgeView === view.key
                                  ? 'text-[#002FA7]'
                                  : 'text-[#41475E] hover:text-[#002FA7]'
                              }`}
                            >
                              {view.label}
                              {kbKnowledgeView === view.key && (
                                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#002FA7]" />
                              )}
                            </button>
                          ))}
                          {kbKnowledgeView === 'list' && (
                            <div className="ml-auto mb-2 flex items-center gap-2">
                              {kbKnowledgeSearch && (
                                <span className="whitespace-nowrap text-xs text-[#718096]">
                                  共 {filteredKbKnowledgeItems.length} 条
                                </span>
                              )}
                              <div className="flex h-8 w-[200px] items-center gap-2 rounded-lg bg-[#F8F8F8] px-2.5 transition-colors focus-within:bg-[#F0F5FF]">
                                <Search className="h-3.5 w-3.5 shrink-0 text-[#718096]" />
                                <input
                                  type="text"
                                  value={kbKnowledgeSearch}
                                  onChange={(event) => setKbKnowledgeSearch(event.target.value)}
                                  placeholder="搜索知识"
                                  className="h-full w-full bg-transparent text-xs text-[#1B2559] placeholder:text-[#718096]/70 focus:outline-none"
                                />
                                {kbKnowledgeSearch && (
                                  <button
                                    type="button"
                                    aria-label="清空搜索"
                                    onClick={() => setKbKnowledgeSearch('')}
                                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#718096] transition-colors hover:bg-[#EEF0F5] hover:text-[#1B2559]"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {kbKnowledgeView === 'list' ? (
                          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
                            <div className="w-full shrink-0 border-b border-[#EEF0F5] p-2 md:w-[188px] md:border-b-0 md:border-r">
                              <p className="px-2 py-1.5 text-xs text-[#718096]">本体</p>
                              <div className="flex flex-wrap gap-1 md:flex-col md:flex-nowrap md:gap-0.5">
                                {kbOntologyFilters.map((item) => {
                                  const active = kbOntologyFilter === item.key;
                                  return (
                                    <button
                                      key={item.key}
                                      type="button"
                                      onClick={() => setKbOntologyFilter(item.key)}
                                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                                        active
                                          ? 'bg-[#E4EDFF] font-medium text-[#002FA7]'
                                          : 'text-[#41475E] hover:bg-[#F4F6FB]'
                                      }`}
                                    >
                                      <span className="truncate">{item.label}</span>
                                      <span
                                        className={`shrink-0 rounded-full px-1.5 py-px text-[11px] ${
                                          active
                                            ? 'bg-white/70 text-[#002FA7]'
                                            : 'bg-[#F0F2F7] text-[#718096]'
                                        }`}
                                      >
                                        {item.count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="min-w-0 flex-1 p-2">
                              <div className="overflow-x-auto rounded-xl bg-[#F8F9FA] p-2">
                                <table className="w-full min-w-[820px] border-separate border-spacing-y-1.5 text-left">
                                  <thead>
                                    <tr className="text-xs text-[#718096]">
                                      <th className="px-4 py-2 font-normal">知识</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">适用范围</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">来源 / 类型</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">
                                        <RuleHeaderFilter
                                          label="状态"
                                          value={kbStatusFilter}
                                          options={['全部', '在用', '草稿', '停用']}
                                          onChange={setKbStatusFilter}
                                          menuId="kb-header-status"
                                          openMenu={ruleMenuOpen}
                                          setOpenMenu={setRuleMenuOpen}
                                        />
                                      </th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">原文件</th>
                                      <th className="px-4 py-2 text-right font-normal">操作</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {filteredKbKnowledgeItems.length === 0 && (
                                      <tr>
                                        <td colSpan={6} className="rounded-xl bg-white px-4 py-14">
                                          <div className="flex flex-col items-center justify-center gap-2 text-sm text-[#718096]">
                                            <Inbox className="h-8 w-8 text-[#718096]/70" />
                                            <span>{kbKnowledgeKeyword ? '没有匹配的知识。' : '该知识库下暂无知识'}</span>
                                            {kbKnowledgeKeyword ? (
                                              <button
                                                type="button"
                                                onClick={() => setKbKnowledgeSearch('')}
                                                className="text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                                              >
                                                清空搜索
                                              </button>
                                            ) : (
                                              <span className="text-xs text-[#718096]/80">
                                                请前往
                                                <button
                                                  type="button"
                                                  onClick={() => setKbDrawerTab('files')}
                                                  className="mx-1 font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                                                >
                                                  原文件
                                                </button>
                                                页上传文件，解析并审核后的知识会显示在这里
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                    {filteredKbKnowledgeItems.map((item) => (
                                      <tr key={item.id} className="group align-top">
                                        <td className="rounded-l-xl bg-white px-4 py-3.5 transition-colors group-hover:bg-[#F0F5FF]">
                                          <p className="text-sm font-semibold text-[#1B2559]" title={item.title}>{item.title}</p>
                                          {item.lines.length > 0 && (
                                            <div className="mt-1 space-y-0.5 text-xs leading-[18px] text-[#718096]">
                                              {item.lines.map((line) => (
                                                <p key={line}>{line}</p>
                                              ))}
                                            </div>
                                          )}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-xs text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                          {item.scope || <span className="text-[#718096]/60">—</span>}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-xs text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                          {item.source || <span className="text-[#718096]/60">—</span>}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-xs transition-colors group-hover:bg-[#F0F5FF]">
                                          {item.status ? (
                                            <span className="inline-flex rounded-md bg-[#EAF8EF] px-2 py-0.5 text-xs text-[#1E9E5A]">{item.status}</span>
                                          ) : (
                                            <span className="text-[#718096]/60">—</span>
                                          )}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 transition-colors group-hover:bg-[#F0F5FF]">
                                          {item.file ? (
                                            <>
                                              <p className="text-sm text-[#1B2559]">{item.file}</p>
                                              <p className="mt-0.5 text-xs text-[#718096]">{item.fileMeta}</p>
                                            </>
                                          ) : (
                                            <span className="text-xs text-[#718096]/60">—</span>
                                          )}
                                        </td>
                                        <td className="rounded-r-xl bg-white px-4 py-3.5 text-right transition-colors group-hover:bg-[#F0F5FF]">
                                          {item.file ? (
                                            <button
                                              type="button"
                                              onClick={() => openKbItemDrawer(item)}
                                              className="inline-flex shrink-0 items-center whitespace-nowrap text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                                            >
                                              查看
                                            </button>
                                          ) : null}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8">
                            <div className="rounded-xl bg-[#002FA7] px-4 py-2 text-sm font-medium text-white">{selectedKb?.name}</div>
                            <div className="flex flex-wrap items-center justify-center gap-2">
                              {kbOntologyFilters
                                .filter((item) => item.key !== 'all' && item.key !== 'untagged')
                                .map((item) => (
                                  <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => {
                                      setKbOntologyFilter(item.key);
                                      setKbKnowledgeView('list');
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8F9FA] px-3 py-1.5 text-xs text-[#41475E] transition-colors hover:bg-[#E4EDFF] hover:text-[#002FA7]"
                                  >
                                    {item.label}
                                    <span className="rounded-full bg-white px-1.5 py-px text-[11px] text-[#718096]">{item.count}</span>
                                  </button>
                                ))}
                            </div>
                            <p className="text-xs text-[#718096]">点击本体标签可回到列表查看对应知识</p>
                          </div>
                        )}
                      </div>
                    )}

                    {kbDrawerTab === 'files' && (
                      <div className="flex flex-col gap-4">
                        <div className="rounded-xl bg-white p-5">
                          <div className="flex items-center justify-between gap-3 border-b border-[#EEF0F5] pb-3">
                            <h3 className="text-sm font-semibold text-[#1B2559]">文件</h3>
                            <button
                              type="button"
                              onClick={() => showToast?.('上传文件（演示）')}
                              className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-[#002FA7] px-4 text-sm text-white transition-colors hover:bg-[#123FB5]"
                            >
                              <Upload className="h-4 w-4" />
                              上传文件
                            </button>
                          </div>
                          <div className="mt-4 flex flex-col gap-4 lg:flex-row">
                            <div className="w-full shrink-0 lg:w-[160px]">
                              <p className="px-2 py-1 text-xs text-[#718096]">目录</p>
                              <div className="flex flex-wrap gap-1 lg:flex-col lg:flex-nowrap lg:gap-0.5">
                                {[
                                  { key: 'all', label: '全部', count: kbActiveFiles.length },
                                  { key: 'none', label: '没有目录', count: kbActiveFiles.filter((file) => file.dir === 'none').length },
                                ].map((item) => {
                                  const active = kbFileDir === item.key;
                                  return (
                                    <button
                                      key={item.key}
                                      type="button"
                                      onClick={() => setKbFileDir(item.key)}
                                      className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                                        active
                                          ? 'bg-[#E4EDFF] font-medium text-[#002FA7]'
                                          : 'text-[#41475E] hover:bg-[#F4F6FB]'
                                      }`}
                                    >
                                      <span className="truncate">{item.label}</span>
                                      <span
                                        className={`shrink-0 rounded-full px-1.5 py-px text-[11px] ${
                                          active ? 'bg-white/70 text-[#002FA7]' : 'bg-[#F0F2F7] text-[#718096]'
                                        }`}
                                      >
                                        {item.count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="rounded-xl bg-[#F8F9FA] p-2">
                                <div className="overflow-x-auto">
                                <table className="w-full min-w-[920px] border-separate border-spacing-y-1.5 text-left">
                                  <thead>
                                    <tr className="text-xs text-[#718096]">
                                      <th className="px-4 py-2 font-normal">标题</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">版本</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">归属层</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">修订</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setKbFileSort((current) =>
                                              current === 'asc' ? 'desc' : current === 'desc' ? null : 'asc'
                                            )
                                          }
                                          className={`-ml-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors hover:bg-[#E9EDF7] ${
                                            kbFileSort ? 'bg-[#E9EDF7] font-medium text-[#002FA7]' : ''
                                          }`}
                                        >
                                          有效期
                                          {kbFileSort === 'asc' ? (
                                            <ArrowUp className="h-3 w-3" />
                                          ) : kbFileSort === 'desc' ? (
                                            <ArrowDown className="h-3 w-3" />
                                          ) : (
                                            <ArrowUpDown className="h-3 w-3 text-[#718096]" />
                                          )}
                                        </button>
                                      </th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">上传人</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">切出</th>
                                      <th className="whitespace-nowrap px-3 py-2 font-normal">
                                        <RuleHeaderFilter
                                          label="入库状态"
                                          value={kbIngestFilter}
                                          options={['全部', '已完成', '处理中', '失败']}
                                          onChange={setKbIngestFilter}
                                          menuId="kb-file-ingest-status"
                                          openMenu={ruleMenuOpen}
                                          setOpenMenu={setRuleMenuOpen}
                                        />
                                      </th>
                                      <th className="px-4 py-2 text-right font-normal">操作</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {kbFilteredFiles.length === 0 && (
                                      <tr>
                                        <td colSpan={9} className="rounded-xl bg-white px-4 py-12">
                                          <div className="flex flex-col items-center justify-center gap-2 text-sm text-[#718096]">
                                            <Inbox className="h-8 w-8 text-[#718096]/70" />
                                            该目录下暂无文件
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                    {kbSortedFiles.map((file) => (
                                      <tr key={file.id} className="group align-middle">
                                        <td className="rounded-l-xl bg-white px-4 py-3.5 transition-colors group-hover:bg-[#F0F5FF]">
                                          <p className="text-sm font-semibold text-[#1B2559]" title={file.title}>{file.title}</p>
                                          <p className="mt-0.5 text-xs text-[#718096]">{file.id}</p>
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                          {file.version}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 transition-colors group-hover:bg-[#F0F5FF]">
                                          <span className="inline-flex rounded-md bg-[#E4EDFF] px-2 py-0.5 text-xs text-[#002FA7]">
                                            {file.layer}
                                          </span>
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                          {file.revision}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                          {file.validRange}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                          {file.uploader}
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                          {file.chunkCount} 条
                                        </td>
                                        <td className="whitespace-nowrap bg-white px-3 py-3.5 transition-colors group-hover:bg-[#F0F5FF]">
                                          <span className="inline-flex rounded-md bg-[#EAF8EF] px-2 py-0.5 text-xs text-[#1E9E5A]">
                                            {getKbIngestStatusLabel(file.ingestStatus)}
                                          </span>
                                        </td>
                                        <td className="rounded-r-xl bg-white px-4 py-3.5 text-right transition-colors group-hover:bg-[#F0F5FF]">
                                          <button
                                            type="button"
                                            onClick={() => openKbFileDrawer(file)}
                                            className="inline-flex shrink-0 items-center whitespace-nowrap text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                                          >
                                            查看
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                                </div>
                                <div className="mt-1 flex items-center justify-between gap-2 px-2 py-2 text-xs text-[#718096]">
                                <span>共 {kbFilteredFiles.length} 条</span>
                                <div className="flex items-center gap-1.5">
                                  <button type="button" disabled className="cursor-not-allowed rounded-lg px-2.5 py-1.5 text-[#718096]/40">
                                    上一页
                                  </button>
                                  <button
                                    type="button"
                                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E4EDFF] text-xs font-medium text-[#002FA7]"
                                  >
                                    1
                                  </button>
                                  <button type="button" disabled className="cursor-not-allowed rounded-lg px-2.5 py-1.5 text-[#718096]/40">
                                    下一页
                                  </button>
                                </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl bg-white p-5">
                          <h3 className="border-b border-[#EEF0F5] pb-3 text-sm font-semibold text-[#1B2559]">入库任务</h3>
                          <div className="mt-4">
                            <div className="rounded-xl bg-[#F8F9FA] p-2">
                              <div className="overflow-x-auto">
                              <table className="w-full min-w-[760px] border-separate border-spacing-y-1.5 text-left">
                                <thead>
                                  <tr className="text-xs text-[#718096]">
                                    <th className="px-4 py-2 font-normal">文档</th>
                                    <th className="whitespace-nowrap px-3 py-2 font-normal">修订</th>
                                    <th className="whitespace-nowrap px-3 py-2 font-normal">
                                      <RuleHeaderFilter
                                        label="状态"
                                        value={kbTaskStatusFilter}
                                        options={['全部', '已完成', '处理中', '失败']}
                                        onChange={setKbTaskStatusFilter}
                                        menuId="kb-task-status"
                                        openMenu={ruleMenuOpen}
                                        setOpenMenu={setRuleMenuOpen}
                                      />
                                    </th>
                                    <th className="whitespace-nowrap px-3 py-2 font-normal">步骤</th>
                                    <th className="whitespace-nowrap px-3 py-2 font-normal">尝试次数</th>
                                    <th className="px-4 py-2 font-normal">失败原因与告警</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {kbFilteredTasks.length === 0 && (
                                    <tr>
                                      <td colSpan={6} className="rounded-xl bg-white px-4 py-12">
                                        <div className="flex flex-col items-center justify-center gap-2 text-sm text-[#718096]">
                                          <Inbox className="h-8 w-8 text-[#718096]/70" />
                                          没有符合条件的入库任务
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                  {kbFilteredTasks.map((file) => (
                                    <tr key={file.id} className="group align-middle">
                                      <td className="rounded-l-xl bg-white px-4 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                        {file.id}
                                      </td>
                                      <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                        {file.revision}
                                      </td>
                                      <td className="whitespace-nowrap bg-white px-3 py-3.5 transition-colors group-hover:bg-[#F0F5FF]">
                                        <span className="inline-flex rounded-md bg-[#EAF8EF] px-2 py-0.5 text-xs text-[#1E9E5A]">
                                          {getKbIngestStatusLabel(file.ingestStatus)}
                                        </span>
                                      </td>
                                      <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                        {kbTaskStepLabel[file.ingestStatus] ?? '—'}
                                      </td>
                                      <td className="whitespace-nowrap bg-white px-3 py-3.5 text-sm text-[#41475E] transition-colors group-hover:bg-[#F0F5FF]">
                                        1
                                      </td>
                                      <td className="rounded-r-xl bg-white px-4 py-3.5 text-sm text-[#718096] transition-colors group-hover:bg-[#F0F5FF]">
                                        …
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              </div>
                              <div className="mt-1 flex items-center justify-between gap-2 px-2 py-2 text-xs text-[#718096]">
                              <span>共 {kbFilteredTasks.length} 条</span>
                              <div className="flex items-center gap-1.5">
                                <button type="button" disabled className="cursor-not-allowed rounded-lg px-2.5 py-1.5 text-[#718096]/40">
                                  上一页
                                </button>
                                <button
                                  type="button"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E4EDFF] text-xs font-medium text-[#002FA7]"
                                >
                                  1
                                </button>
                                <button type="button" disabled className="cursor-not-allowed rounded-lg px-2.5 py-1.5 text-[#718096]/40">
                                  下一页
                                </button>
                              </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {kbDrawerTab === 'pending' && (
                      <div className="rounded-xl bg-white p-4">
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-[#1B2559]">待审核</h3>
                          <span className="rounded-full bg-[#002FA7]/10 px-2 py-0.5 text-xs text-[#002FA7]">{selectedKb.pendingCount}</span>
                        </div>
                        {selectedKb.pending.length ? (
                          <div className="flex flex-col gap-1.5">
                            {selectedKb.pending.map((item) => (
                              <div key={item} className="rounded-lg px-2.5 py-2 text-sm text-[#333333]">{item}</div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-[#718096]">
                            <Inbox className="h-8 w-8 text-[#718096]/70" />
                            暂无待审核内容
                          </div>
                        )}
                      </div>
                    )}

                    {kbDrawerTab === 'eval' && (
                      <div className="rounded-xl bg-white p-4">
                        <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-[#718096]">
                          <Inbox className="h-8 w-8 text-[#718096]/70" />
                          暂无测评库内容
                        </div>
                      </div>
                    )}

                    {kbDrawerTab === 'settings' && (
                      <div className="grid items-start gap-4 lg:grid-cols-2">
                        {kbSettingsDiscardAction && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FFF7E6] px-4 py-2.5 text-xs text-[#8A5A00] lg:col-span-2">
                            <span>
                              {kbSettingsDiscardAction === 'close'
                                ? '负责人与审核人有未保存的修改，确定放弃并关闭？'
                                : `负责人与审核人有未保存的修改，确定放弃并前往「${
                                    { knowledge: '知识', files: '原文件', pending: '待审核', eval: '测评库' }[
                                      kbSettingsDiscardAction
                                    ] ?? '其他页签'
                                  }」？`}
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setKbSettingsDiscardAction(null)}
                                className="h-7 rounded-lg bg-white px-2.5 text-xs text-[#41475E] transition-colors hover:bg-[#F4F6FB]"
                              >
                                继续编辑
                              </button>
                              <button
                                type="button"
                                onClick={discardKbSettingsAndRun}
                                className="h-7 rounded-lg bg-[#B45309] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#92400E]"
                              >
                                放弃修改
                              </button>
                            </div>
                          </div>
                        )}
                        <div className="rounded-xl bg-white p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF0F5] pb-3">
                            <h3 className="text-sm font-semibold text-[#1B2559]">负责人与审核人</h3>
                            <span className="text-xs text-[#718096]">只有客户管理员能修改</span>
                          </div>
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">当前负责人</p>
                              <p className="mt-1 truncate text-sm font-medium text-[#1B2559]">
                                {kbOwnerSaved ? `${kbOwnerSaved.name} · ${kbOwnerSaved.account}` : '—'}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">当前审核人</p>
                              <p className="mt-1 truncate text-sm font-medium text-[#1B2559]">
                                {kbReviewersSaved.length
                                  ? kbReviewersSaved.map((item) => `${item.name} · ${item.account}`).join('、')
                                  : '—'}
                              </p>
                            </div>
                          </div>
                          <p className="mt-3 text-xs text-[#718096]">从通讯录里选择负责人与审核人，保存后立即生效。</p>

                          <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div>
                              <p className="text-xs font-medium text-[#1B2559]">负责人</p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {kbOwnerChip ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4EDFF] px-2.5 py-1 text-xs text-[#002FA7]">
                                    {kbOwnerChip.name}
                                    <span className="text-[#002FA7]/70">{kbOwnerChip.account}</span>
                                    <button
                                      type="button"
                                      aria-label="移除负责人"
                                      onClick={() => setKbOwnerChip(null)}
                                      className="rounded-full p-0.5 transition-colors hover:bg-[#002FA7]/15"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </span>
                                ) : (
                                  <span className="text-xs text-[#718096]/70">未选择</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => openKbPicker('owner')}
                                className="mt-2 flex h-8 items-center gap-1.5 rounded-lg bg-[#F8F8F8] px-3 text-xs text-[#41475E] transition-colors hover:bg-[#E9EDF7] hover:text-[#002FA7]"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                从通讯录选
                              </button>
                            </div>

                            <div>
                              <p className="text-xs font-medium text-[#1B2559]">审核人（可多选）</p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {kbReviewers.length ? (
                                  kbReviewers.map((reviewer) => (
                                    <span
                                      key={reviewer.account}
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4EDFF] px-2.5 py-1 text-xs text-[#002FA7]"
                                    >
                                      {reviewer.name}
                                      <span className="text-[#002FA7]/70">{reviewer.account}</span>
                                      <button
                                        type="button"
                                        aria-label={`移除审核人 ${reviewer.name}`}
                                        onClick={() =>
                                          setKbReviewers((prev) => prev.filter((item) => item.account !== reviewer.account))
                                        }
                                        className="rounded-full p-0.5 transition-colors hover:bg-[#002FA7]/15"
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-xs text-[#718096]/70">未选择</span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => openKbPicker('reviewer')}
                                className="mt-2 flex h-8 items-center gap-1.5 rounded-lg bg-[#F8F8F8] px-3 text-xs text-[#41475E] transition-colors hover:bg-[#E9EDF7] hover:text-[#002FA7]"
                              >
                                <UserPlus className="h-3.5 w-3.5" />
                                从通讯录选
                              </button>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center justify-end gap-3 border-t border-[#EEF0F5] pt-4">
                            {kbSettingsDirty && !kbOwnerReviewersValid && (
                              <span className="text-xs text-[#D14343]">请选择负责人并至少保留一名审核人</span>
                            )}
                            {kbSettingsDirty && kbOwnerReviewersValid && (
                              <span className="text-xs text-[#B45309]">有未保存的修改</span>
                            )}
                            {kbSettingsDirty && (
                              <button
                                type="button"
                                onClick={() => {
                                  setKbOwnerChip(kbOwnerSaved);
                                  setKbReviewers(kbReviewersSaved);
                                  setKbSettingsDiscardAction(null);
                                }}
                                className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                              >
                                还原
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={!kbSettingsDirty || !kbOwnerReviewersValid}
                              onClick={saveKbOwnerReviewers}
                              className={`flex h-9 items-center whitespace-nowrap rounded-lg px-4 text-sm text-white transition-colors ${
                                kbSettingsDirty && kbOwnerReviewersValid
                                  ? 'bg-[#002FA7] hover:bg-[#123FB5]'
                                  : 'cursor-not-allowed bg-[#002FA7]/40'
                              }`}
                            >
                              保存负责人与审核人
                            </button>
                          </div>
                        </div>

                        <div className="rounded-xl bg-white p-5">
                          <div className="flex items-center justify-between gap-2 border-b border-[#EEF0F5] pb-3">
                            <h3 className="text-sm font-semibold text-[#1B2559]">工作空间绑定</h3>
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-xs ${
                                kbBoundWorkspace ? 'bg-[#EAF8EF] text-[#1E9E5A]' : 'bg-[#F0F2F7] text-[#718096]'
                              }`}
                            >
                              {kbBoundWorkspace ? '已绑定' : '未绑定'}
                            </span>
                          </div>
                          <div className="mt-4">
                            <p className="text-xs text-[#718096]">当前绑定工作空间</p>
                            {kbBoundWorkspace ? (
                              <div className="mt-2 rounded-lg bg-[#F8F8F8] px-3 py-2">
                                <div className="flex items-center justify-between gap-3">
                                  <span className="truncate font-mono text-xs text-[#41475E]">{kbBoundWorkspace}</span>
                                  {kbUnbindConfirm ? (
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => setKbUnbindConfirm(false)}
                                        className="h-8 whitespace-nowrap rounded-lg bg-white px-3 text-xs text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                                      >
                                        取消
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setKbBoundWorkspace('');
                                          updateKbMeta(selectedKb?.id, { boundWorkspace: '' });
                                          setKbUnbindConfirm(false);
                                          showToast?.('已解除工作空间绑定', 'warning');
                                        }}
                                        className="h-8 whitespace-nowrap rounded-lg bg-[#B45309] px-3 text-xs font-medium text-white transition-colors hover:bg-[#92400E]"
                                      >
                                        确认解除
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setKbUnbindConfirm(true)}
                                      className="h-8 shrink-0 whitespace-nowrap rounded-lg bg-[#002FA7]/10 px-3 text-xs font-medium text-[#002FA7] transition-colors hover:bg-[#002FA7] hover:text-white"
                                    >
                                      解除绑定
                                    </button>
                                  )}
                                </div>
                                {kbUnbindConfirm && (
                                  <p className="mt-1.5 text-xs text-[#B45309]">
                                    解除后工作空间将无法访问该知识库，确定解除绑定？
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="mt-2 rounded-lg bg-[#F8F8F8] px-3 py-2 text-xs text-[#718096]">当前未绑定工作空间</div>
                            )}
                          </div>
                          <div className="mt-4 border-t border-[#EEF0F5] pt-4">
                            <p className="text-xs font-medium text-[#1B2559]">绑定新的工作空间</p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={kbWorkspaceId}
                                onChange={(event) => {
                                  setKbWorkspaceId(event.target.value);
                                  setKbBindConfirm(null);
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === 'Enter') submitKbBindWorkspace();
                                }}
                                placeholder="输入工作空间 ID"
                                className="h-9 min-w-0 flex-1 rounded-lg bg-[#F8F8F8] px-3 text-sm text-[#1B2559] placeholder:text-[#718096]/70 transition-colors focus:bg-[#F0F5FF] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={!kbWorkspaceId.trim() || kbWorkspaceId.trim() === kbBoundWorkspace}
                                onClick={submitKbBindWorkspace}
                                className={`flex h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-4 text-sm text-white transition-colors ${
                                  kbWorkspaceId.trim() && kbWorkspaceId.trim() !== kbBoundWorkspace
                                    ? 'bg-[#002FA7] hover:bg-[#123FB5]'
                                    : 'cursor-not-allowed bg-[#002FA7]/40'
                                }`}
                              >
                                绑定
                              </button>
                            </div>
                            {kbWorkspaceId.trim() && kbWorkspaceId.trim() === kbBoundWorkspace && (
                              <p className="mt-1.5 text-xs text-[#718096]">该工作空间已绑定。</p>
                            )}
                            {kbBindConfirm && (
                              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FFF7E6] px-3 py-2 text-xs text-[#8A5A00]">
                                <span className="min-w-0 truncate">
                                  将覆盖当前绑定为 <span className="font-mono font-medium">{kbBindConfirm}</span>，确认绑定？
                                </span>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setKbBindConfirm(null)}
                                    className="h-7 rounded-lg bg-white px-2.5 text-xs text-[#41475E] transition-colors hover:bg-[#F4F6FB]"
                                  >
                                    取消
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => applyKbBindWorkspace(kbBindConfirm)}
                                    className="h-7 rounded-lg bg-[#002FA7] px-2.5 text-xs text-white transition-colors hover:bg-[#123FB5]"
                                  >
                                    确认绑定
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </aside>
              </div>
              {selectedKbItem && (
                <div className="fixed inset-0 z-[90] flex justify-end">
                  <div
                    aria-hidden="true"
                    onClick={closeKbItemDrawer}
                    className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${kbItemDrawerClosing ? 'opacity-0' : 'opacity-100'}`}
                  />
                  <aside
                    ref={kbItemDrawerRef}
                    tabIndex={-1}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${selectedKbItem.title} 知识详情`}
                    onAnimationEnd={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (kbItemDrawerClosing) {
                        setSelectedKbItem(null);
                        setKbItemDrawerClosing(false);
                      }
                    }}
                    className={`relative z-10 flex h-full w-[70vw] max-w-none flex-col overflow-hidden rounded-l-lg bg-white shadow-panel ${
                      kbItemDrawerClosing ? 'animate-drawer-out' : 'animate-drawer-in'
                    }`}
                  >
                    <header className="flex shrink-0 items-center gap-3 border-b border-[#E9EDF7] px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-semibold text-[#1B2559]">知识</h2>
                        <p className="mt-0.5 truncate text-xs text-[#718096]">来自 {selectedKb?.name}</p>
                      </div>
                      <button
                        type="button"
                        aria-label="关闭"
                        onClick={closeKbItemDrawer}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </header>

                    <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F8F9FA] p-5">
                      <div className="flex flex-col gap-4">
                        <div className="rounded-xl bg-white p-5">
                          <p className="text-base font-semibold text-[#1B2559]">{selectedKbItem.title}</p>
                          {selectedKbItem.lines.length > 0 && (
                            <div className="mt-2 flex flex-col gap-2 text-sm leading-[22px] text-[#718096]">
                              {selectedKbItem.lines.map((line) =>
                                line.startsWith('日期') ? (
                                  <p key={line} className="inline-flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#718096]" />
                                    {line}
                                  </p>
                                ) : (
                                  <p key={line}>{line}</p>
                                )
                              )}
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl bg-white p-5">
                          <h3 className="mb-3 text-sm font-semibold text-[#1B2559]">基本信息</h3>
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">原文件</p>
                              <p className="mt-1 break-words text-sm font-medium text-[#1B2559]">{selectedKbItem.file || '—'}</p>
                              {selectedKbItem.paragraph && (
                                <p className="mt-0.5 text-xs text-[#718096]">{selectedKbItem.paragraph}</p>
                              )}
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">版本</p>
                              <p className="mt-1 text-sm font-medium text-[#1B2559]">{selectedKbItem.version || '—'}</p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">章节</p>
                              <p className="mt-1 text-sm font-medium text-[#1B2559]">{selectedKbItem.chapter || '没有章节'}</p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">适用范围</p>
                              <p className="mt-1 text-sm font-medium text-[#1B2559]">{selectedKbItem.scope || '—'}</p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">状态</p>
                              <p className="mt-1">
                                {selectedKbItem.status ? (
                                  <span className="inline-flex rounded-md bg-[#EAF8EF] px-2 py-0.5 text-xs text-[#1E9E5A]">
                                    {selectedKbItem.status}
                                  </span>
                                ) : (
                                  <span className="text-sm text-[#718096]/60">—</span>
                                )}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">本体标签</p>
                              <p className="mt-1 text-sm font-medium text-[#1B2559]">
                                {selectedKbItem.ontologyLabel || '没有打本体标签'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </aside>
                </div>
              )}
              {selectedKbFile && (
                <div className="fixed inset-0 z-[90] flex justify-end">
                  <div
                    aria-hidden="true"
                    onClick={closeKbFileDrawer}
                    className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${kbFileDrawerClosing ? 'opacity-0' : 'opacity-100'}`}
                  />
                  <aside
                    ref={kbFileDrawerRef}
                    tabIndex={-1}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${selectedKbFile.title} 文件详情`}
                    onAnimationEnd={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (kbFileDrawerClosing) {
                        setSelectedKbFile(null);
                        setKbFileDrawerClosing(false);
                      }
                    }}
                    className={`relative z-10 flex h-full w-[70vw] max-w-none flex-col overflow-hidden rounded-l-lg bg-white shadow-panel ${
                      kbFileDrawerClosing ? 'animate-drawer-out' : 'animate-drawer-in'
                    }`}
                  >
                    <header className="flex shrink-0 items-center gap-3 border-b border-[#E9EDF7] px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-semibold text-[#1B2559]">文件</h2>
                        <p className="mt-0.5 truncate text-xs text-[#718096]">来自 {selectedKb?.name}</p>
                      </div>
                      <button
                        type="button"
                        aria-label="关闭"
                        onClick={closeKbFileDrawer}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </header>

                    <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto bg-[#F8F9FA] p-5">
                      <div className="flex flex-col gap-4">
                        <div className="rounded-xl bg-white p-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold text-[#1B2559]">{selectedKbFile.title}</h3>
                            <span className="inline-flex rounded-md bg-[#E4EDFF] px-2 py-0.5 text-xs text-[#002FA7]">
                              {selectedKbFile.version}
                            </span>
                            <span className="inline-flex rounded-md bg-[#EAF8EF] px-2 py-0.5 text-xs text-[#1E9E5A]">
                              {getKbIngestStatusLabel(selectedKbFile.ingestStatus)}
                            </span>
                            <span className="inline-flex rounded-md bg-[#E4EDFF] px-2 py-0.5 text-xs text-[#002FA7]">
                              {selectedKbFile.layer}
                            </span>
                          </div>
                          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">目录</p>
                              <p className="mt-1 truncate text-sm font-medium text-[#1B2559]">
                                {selectedKbFile.dir === 'none' ? '没有目录' : selectedKbFile.dir}
                              </p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">上传人</p>
                              <p className="mt-1 truncate text-sm font-medium text-[#1B2559]">{selectedKbFile.uploader}</p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">有效期</p>
                              <p className="mt-1 truncate text-sm font-medium text-[#1B2559]">{selectedKbFile.validRange}</p>
                            </div>
                            <div className="rounded-xl bg-[#F8F9FA] px-4 py-3">
                              <p className="text-xs text-[#718096]">版本</p>
                              <p className="mt-1 truncate text-sm font-medium text-[#1B2559]">第 {selectedKbFile.revision} 版</p>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl bg-white p-5">
                          <div className="flex items-center justify-between border-b border-[#EEF0F5] pb-3">
                            <h3 className="text-sm font-semibold text-[#1B2559]">原文切成的条目</h3>
                            <span className="rounded-full bg-[#002FA7]/10 px-2 py-0.5 text-xs text-[#002FA7]">
                              {selectedKbFile.chunks.length}
                            </span>
                          </div>
                          <div className="mt-4 flex flex-col gap-3">
                            {selectedKbFile.chunks.map((chunk) => (
                              <div key={chunk.no} className="flex gap-3 rounded-xl bg-[#F8F9FA] p-4">
                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#002FA7] text-xs font-medium text-white">
                                  {chunk.no}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm leading-[22px] text-[#333333]">{chunk.text}</p>
                                  {chunk.tag && <p className="mt-2 text-xs text-[#718096]">{chunk.tag}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </aside>
                </div>
              )}
              </>
            )}
            {kbPickerMode && (
                <div className="fixed inset-0 z-[110] flex justify-end">
                  <div
                    aria-hidden="true"
                    onClick={closeKbPicker}
                    className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${kbPickerClosing ? 'opacity-0' : 'opacity-100'}`}
                  />
                  <aside
                    ref={kbPickerDrawerRef}
                    tabIndex={-1}
                    role="dialog"
                    aria-modal="true"
                    aria-label={kbPickerMode === 'reviewer' ? '选择审核人' : '选择负责人'}
                    onAnimationEnd={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (kbPickerClosing) {
                        setKbPickerMode(null);
                        setKbPickerClosing(false);
                      }
                    }}
                    className={`relative z-10 flex h-full w-full max-w-none flex-col overflow-hidden rounded-l-lg bg-white shadow-panel sm:w-[70vw] ${
                      kbPickerClosing ? 'animate-drawer-out' : 'animate-drawer-in'
                    }`}
                  >
                    <header className="flex shrink-0 items-center gap-3 border-b border-[#E9EDF7] px-5 py-4">
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-semibold text-[#1B2559]">
                          {kbPickerMode === 'reviewer' ? '选择审核人' : '选择负责人'}
                        </h2>
                        <p className="mt-0.5 truncate text-xs text-[#718096]">
                          {kbPickerMode === 'reviewer' ? '可多选，按部门从通讯录中选择员工' : '单选，按部门从通讯录中选择一名员工'}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label="关闭"
                        onClick={closeKbPicker}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </header>

                    <div className="flex min-h-0 flex-1 flex-col bg-[#F8F9FA] p-4">
                      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-white">
                        <div className="shrink-0 border-b border-[#EEF0F5] p-3">
                          <div className="flex h-9 items-center gap-2 rounded-lg bg-[#F8F8F8] px-3 transition-colors focus-within:bg-[#F0F5FF]">
                            <Search className="h-4 w-4 shrink-0 text-[#718096]" />
                            <input
                              type="text"
                              data-autofocus
                              value={kbPickerSearch}
                              onChange={(event) => {
                                setKbPickerSearch(event.target.value);
                                setKbPickerActiveIndex(0);
                                setKbPickerKeyNav(false);
                              }}
                              onKeyDown={(event) => {
                                if (!kbPickerEmployees.length) return;
                                if (event.key === 'ArrowDown') {
                                  event.preventDefault();
                                  setKbPickerKeyNav(true);
                                  setKbPickerActiveIndex((current) => (current + 1) % kbPickerEmployees.length);
                                } else if (event.key === 'ArrowUp') {
                                  event.preventDefault();
                                  setKbPickerKeyNav(true);
                                  setKbPickerActiveIndex(
                                    (current) => (current - 1 + kbPickerEmployees.length) % kbPickerEmployees.length
                                  );
                                } else if (event.key === 'Enter') {
                                  event.preventDefault();
                                  const target = kbPickerEmployees[kbPickerActiveIndex] ?? kbPickerEmployees[0];
                                  if (target) toggleKbPickerEmployee(target);
                                }
                              }}
                              placeholder="搜索员工姓名或工号"
                              className="h-full w-full bg-transparent text-sm text-[#1B2559] placeholder:text-[#718096]/70 focus:outline-none"
                            />
                            {kbPickerSearch && (
                              <button
                                type="button"
                                aria-label="清空搜索"
                                onClick={() => setKbPickerSearch('')}
                                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#718096] transition-colors hover:bg-[#EEF0F5] hover:text-[#1B2559]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex min-h-0 flex-1">
                          <div className="w-[132px] shrink-0 border-r border-[#EEF0F5] bg-[#F8F9FA] p-2 sm:w-[176px]">
                            <p className="px-2 py-1.5 text-xs text-[#718096]">部门</p>
                            <div className="flex flex-col gap-0.5">
                              {kbDepartments.map((dept) => {
                                const active = !kbPickerKeyword && kbPickerDept === dept.id;
                                return (
                                  <button
                                    key={dept.id}
                                    type="button"
                                    onClick={() => {
                                      setKbPickerDept(dept.id);
                                      setKbPickerSearch('');
                                      setKbPickerActiveIndex(0);
                                      setKbPickerKeyNav(false);
                                    }}
                                    className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors ${
                                      active
                                        ? 'bg-[#E4EDFF] font-medium text-[#002FA7]'
                                        : 'text-[#41475E] hover:bg-[#EEF1F7]'
                                    }`}
                                  >
                                    <span className="truncate">{dept.name}</span>
                                    <span
                                      className={`shrink-0 rounded-full px-1.5 py-px text-[11px] ${
                                        active ? 'bg-white/70 text-[#002FA7]' : 'bg-[#EEF1F7] text-[#718096]'
                                      }`}
                                    >
                                      {dept.employees.length}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto p-2">
                            {kbPickerEmployees.length === 0 ? (
                              <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-[#718096]">
                                <Inbox className="h-8 w-8 text-[#718096]/70" />
                                <span>没有匹配的员工</span>
                                {kbPickerKeyword && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setKbPickerSearch('');
                                      setKbPickerActiveIndex(0);
                                      setKbPickerKeyNav(false);
                                    }}
                                    className="text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                                  >
                                    清空搜索
                                  </button>
                                )}
                              </div>
                            ) : (
                              <div className="flex flex-col gap-0.5">
                                {kbPickerEmployees.map((employee, index) => {
                                  const selected = kbPickerSelected.some((item) => item.account === employee.account);
                                  const activeRow = kbPickerKeyNav && index === kbPickerActiveIndex;
                                  return (
                                    <button
                                      key={employee.account}
                                      type="button"
                                      onMouseEnter={() => {
                                        setKbPickerActiveIndex(index);
                                        setKbPickerKeyNav(false);
                                      }}
                                      onClick={() => toggleKbPickerEmployee(employee)}
                                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                                        selected
                                          ? 'bg-[#F0F5FF]'
                                          : activeRow
                                            ? 'bg-[#F6F9FF]'
                                            : 'hover:bg-[#F8F9FA]'
                                      } ${activeRow ? 'ring-1 ring-inset ring-[#002FA7]/20' : ''}`}
                                    >
                                      <span
                                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
                                          selected ? 'bg-[#002FA7] text-white' : 'bg-[#E4EDFF] text-[#002FA7]'
                                        }`}
                                      >
                                        {employee.name.trim().slice(0, 1).toUpperCase()}
                                      </span>
                                      <span className="flex min-w-0 flex-1 flex-col">
                                        <span className="flex min-w-0 items-center gap-1.5">
                                          <span className="truncate text-sm text-[#1B2559]">{employee.name}</span>
                                          <span className="shrink-0 rounded bg-[#F0F2F7] px-1.5 py-px text-[11px] leading-[14px] text-[#718096]">
                                            {employee.title}
                                          </span>
                                          {kbPickerKeyword && (
                                            <span className="truncate text-xs text-[#718096]">· {employee.deptName}</span>
                                          )}
                                        </span>
                                        <span className="truncate text-xs text-[#718096]">工号：{employee.account}</span>
                                      </span>
                                      <span
                                        className={`flex h-4 w-4 shrink-0 items-center justify-center border transition-colors ${
                                          kbPickerMode === 'reviewer' ? 'rounded' : 'rounded-full'
                                        } ${
                                          selected
                                            ? 'border-[#002FA7] bg-[#002FA7] text-white'
                                            : 'border-[#D5DAE6] bg-white'
                                        }`}
                                      >
                                        {selected && <Check className="h-3 w-3" />}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E9EDF7] bg-white px-5 py-4">
                      <span className="flex min-w-0 items-center gap-1 text-xs text-[#718096]">
                        {kbPickerSelected.length ? (
                          <>
                            <span className="shrink-0">已选 {kbPickerSelected.length} 人</span>
                            <span
                              className="truncate"
                              title={kbPickerSelected.map((item) => item.name).join('、')}
                            >
                              ：{kbPickerSelected.map((item) => item.name).join('、')}
                            </span>
                          </>
                        ) : (
                          <span className="shrink-0">尚未选择</span>
                        )}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={closeKbPicker}
                          className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          disabled={kbPickerSelected.length === 0}
                          onClick={confirmKbPicker}
                          className={`flex h-9 items-center rounded-lg px-4 text-sm text-white transition-colors ${
                            kbPickerSelected.length === 0
                              ? 'cursor-not-allowed bg-[#002FA7]/40'
                              : 'bg-[#002FA7] hover:bg-[#123FB5]'
                          }`}
                        >
                          确定
                        </button>
                      </div>
                    </footer>
                  </aside>
                </div>
              )}
            {kbCreateOpen && (
              <div className="fixed inset-0 z-[100] flex justify-end">
                <div
                  aria-hidden="true"
                  onClick={closeKbCreateDrawer}
                  className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${kbCreateClosing ? 'opacity-0' : 'opacity-100'}`}
                />
                <aside
                  ref={kbCreateDrawerRef}
                  tabIndex={-1}
                  role="dialog"
                  aria-modal="true"
                  aria-label="新建知识库"
                  onAnimationEnd={(event) => {
                    if (event.target !== event.currentTarget) return;
                    if (kbCreateClosing) {
                      setKbCreateOpen(false);
                      setKbCreateClosing(false);
                    }
                  }}
                  className={`relative z-10 flex h-full w-full max-w-none flex-col overflow-hidden rounded-l-lg bg-white shadow-panel sm:w-[520px] ${
                    kbCreateClosing ? 'animate-drawer-out' : 'animate-drawer-in'
                  }`}
                >
                  <header className="flex shrink-0 items-center gap-3 border-b border-[#E9EDF7] px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate text-base font-semibold text-[#1B2559]">新建知识库</h2>
                      <p className="mt-0.5 truncate text-xs text-[#718096]">填写基本信息并选择领域标签后创建</p>
                    </div>
                    <button
                      type="button"
                      aria-label="关闭"
                      onClick={closeKbCreateDrawer}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </header>

                  <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto bg-white px-4">
                    <div className="flex flex-col gap-5 rounded-xl bg-white p-5">
                      <div>
                        <label className="text-sm font-medium text-[#1B2559]">库名</label>
                        <p className="mt-0.5 text-xs text-[#718096]">1~30 个字</p>
                        <input
                          type="text"
                          data-autofocus
                          value={kbCreateName}
                          maxLength={30}
                          onChange={(event) => setKbCreateName(event.target.value)}
                          placeholder="请输入知识库名称"
                          className={`mt-2 h-10 w-full rounded-lg px-3 text-sm text-[#1B2559] placeholder:text-[#718096]/70 transition-colors focus:outline-none ${
                            kbCreateTouched && (!kbCreateName.trim() || kbCreateDuplicate)
                              ? 'bg-[#FFF1F1] ring-1 ring-[#D14343]/40'
                              : 'bg-[#F8F8F8] focus:bg-[#F0F5FF]'
                          }`}
                        />
                        {kbCreateTouched && !kbCreateName.trim() && (
                          <p className="mt-1 text-xs text-[#D14343]">请输入 1~30 个字的库名</p>
                        )}
                        {kbCreateTouched && kbCreateName.trim() && kbCreateDuplicate && (
                          <p className="mt-1 text-xs text-[#D14343]">已存在同名知识库，请更换名称</p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-sm font-medium text-[#1B2559]">说明</label>
                          <span className="text-xs text-[#718096]">{kbCreateDesc.length}/60</span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#718096]">选填，最多 60 个字</p>
                        <input
                          type="text"
                          value={kbCreateDesc}
                          maxLength={60}
                          onChange={(event) => setKbCreateDesc(event.target.value)}
                          placeholder="简要描述该知识库的用途"
                          className="mt-2 h-10 w-full rounded-lg bg-[#F8F8F8] px-3 text-sm text-[#1B2559] placeholder:text-[#718096]/70 transition-colors focus:bg-[#F0F5FF] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium text-[#1B2559]">领域标签</label>
                        <p className="mt-0.5 text-xs text-[#718096]">可选一个或几个；图谱只用这些标签的类。</p>
                        <div className="mt-2 rounded-lg bg-[#F8F8F8] p-1">
                          <div className="soft-scrollbar flex max-h-[148px] flex-col gap-0.5 overflow-y-auto">
                            {kbCreateTagOptions.map((tag) => {
                              const active = kbCreateTags.includes(tag);
                              return (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() =>
                                    setKbCreateTags((prev) =>
                                      active ? prev.filter((item) => item !== tag) : [...prev, tag]
                                    )
                                  }
                                  className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                                    active
                                      ? 'bg-[#E4EDFF] font-medium text-[#002FA7]'
                                      : 'text-[#41475E] hover:bg-white'
                                  }`}
                                >
                                  <span className="truncate">{tag}</span>
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                      active
                                        ? 'border-[#002FA7] bg-[#002FA7] text-white'
                                        : 'border-[#D5DAE6] bg-white'
                                    }`}
                                  >
                                    {active && <Check className="h-3 w-3" />}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="text-sm font-medium text-[#1B2559]">负责人</label>
                        <p className="mt-0.5 text-xs text-[#718096]">从通讯录中选择一名员工</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {kbCreateOwner ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4EDFF] px-2.5 py-1 text-xs text-[#002FA7]">
                              {kbCreateOwner.name}
                              <span className="text-[#002FA7]/70">{kbCreateOwner.account}</span>
                              <button
                                type="button"
                                aria-label="移除负责人"
                                onClick={() => setKbCreateOwner(null)}
                                className="rounded-full p-0.5 transition-colors hover:bg-[#002FA7]/15"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ) : (
                            <span className="text-xs text-[#718096]/70">未选择</span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openKbPicker('createOwner')}
                          className="mt-2 flex h-8 items-center gap-1.5 rounded-lg bg-[#F8F8F8] px-3 text-xs text-[#41475E] transition-colors hover:bg-[#E9EDF7] hover:text-[#002FA7]"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          从通讯录选
                        </button>
                        {kbCreateTouched && !kbCreateOwner && (
                          <p className="mt-1 text-xs text-[#D14343]">请选择负责人</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-[#E9EDF7] bg-white px-5 py-4">
                    {kbCreateDiscardConfirm ? (
                      <>
                        <span className="mr-auto text-xs text-[#B45309]">已填写的内容尚未保存，关闭后将丢失。</span>
                        <button
                          type="button"
                          onClick={() => setKbCreateDiscardConfirm(false)}
                          className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                        >
                          继续编辑
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setKbCreateDiscardConfirm(false);
                            setKbCreateClosing(true);
                          }}
                          className="flex h-9 items-center rounded-lg bg-[#B45309] px-4 text-sm font-medium text-white transition-colors hover:bg-[#92400E]"
                        >
                          放弃并关闭
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={closeKbCreateDrawer}
                          className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          onClick={submitKbCreate}
                          className="flex h-9 items-center rounded-lg bg-[#002FA7] px-4 text-sm text-white transition-colors hover:bg-[#123FB5]"
                        >
                          新建
                        </button>
                      </>
                    )}
                  </footer>
                </aside>
              </div>
            )}
          </>
        )}

        {activeBrainTab === 'brain-rule' && (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {ruleFilterConfigs.map((filter) => (
                <div key={filter.key} className="relative">
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setRuleMenuOpen((current) => (current === filter.key ? null : filter.key));
                    }}
                    onKeyDown={(event) =>
                      handleMenuTriggerKeyDown(event, ruleMenuOpen === filter.key, () => setRuleMenuOpen(null))
                    }
                    className={`flex h-9 items-center gap-1 rounded-lg px-3 text-sm transition-colors ${
                      filter.value !== '全部'
                        ? 'bg-[#E4EDFF] text-[#002FA7]'
                        : 'bg-[#F8F8F8] text-[#333333] hover:bg-[#EEF0F5]'
                    }`}
                  >
                    <span className={filter.value !== '全部' ? 'text-[#002FA7]' : 'text-[#718096]'}>{filter.label}</span>
                    <span>{filter.value}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#718096] transition-transform ${ruleMenuOpen === filter.key ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {ruleMenuOpen === filter.key && (
                    <div
                      role="menu"
                      onKeyDown={(event) => handleMenuKeyDown(event, () => setRuleMenuOpen(null), null)}
                      className="absolute left-0 top-full z-40 mt-1 w-40 animate-fade-up rounded-xl bg-white p-1 text-xs text-[#41475E] shadow-panel"
                    >
                      {filter.options.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => {
                            filter.setValue(option);
                            setRuleMenuOpen(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                            filter.value === option
                              ? 'bg-[#E4EDFF] font-medium text-[#002FA7]'
                              : 'hover:bg-[#F5F7FF]'
                          }`}
                        >
                          {option}
                          {filter.value === option && <Check className="h-3.5 w-3.5" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <div className="flex h-9 w-[200px] max-w-full items-center gap-2 rounded-lg bg-[#F8F8F8] px-3 transition-colors focus-within:bg-[#F0F5FF]">
                <Search className="h-4 w-4 shrink-0 text-[#718096]" />
                <input
                  type="text"
                  value={ruleSearch}
                  onChange={(event) => setRuleSearch(event.target.value)}
                  placeholder="搜规则"
                  className="h-full w-full bg-transparent text-sm text-[#1B2559] placeholder:text-[#718096]/70 focus:outline-none"
                />
                {ruleSearch && (
                  <button
                    type="button"
                    aria-label="清空搜索"
                    onClick={() => setRuleSearch('')}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#718096] transition-colors hover:bg-[#EEF0F5] hover:text-[#1B2559]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <div ref={ruleCreateMenuRef} className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={ruleCreateMenuOpen}
                    onClick={() => setRuleCreateMenuOpen((open) => !open)}
                    className="flex h-9 items-center gap-1 rounded-lg bg-[#F0F5FF] px-4 text-sm text-[#002FA7] transition-colors hover:bg-[#E4EDFF]"
                  >
                    <Plus className="h-4 w-4" />
                    新建规则库
                  </button>
                  {ruleCreateMenuOpen && (
                    <div
                      role="menu"
                      className="absolute right-0 top-full z-40 mt-2 w-[268px] max-w-[calc(100vw-32px)] animate-fade-up rounded-xl bg-white p-1.5 shadow-panel"
                    >
                      {[
                        { key: 'knowledge', title: '从知识条目', desc: '选一条知识，AI 起草名称和出处' },
                        { key: 'ontology', title: '从本体属性', desc: '选一个属性，生成决策表骨架' },
                        { key: 'sentence', title: '一句话描述', desc: '写一句话，AI 起草' },
                      ].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRuleCreateMenuOpen(false);
                            if (item.key === 'knowledge') {
                              openRuleDraftDrawer();
                              return;
                            }
                            showToast?.(`${item.title}（演示）`);
                          }}
                          className="flex w-full flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[#F0F5FF]"
                        >
                          <span className="text-sm font-medium text-[#002FA7]">{item.title}</span>
                          <span className="text-xs leading-[18px] text-[#718096]">{item.desc}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl bg-white">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 pt-3">
                <div className="flex items-center gap-5">
                  {ruleTabs.map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setRuleTab(tab.key)}
                      className={`relative flex items-center gap-1.5 pb-2.5 text-sm transition-colors ${
                        ruleTab === tab.key
                          ? 'font-medium text-[#002FA7]'
                          : 'text-[#41475E] hover:text-[#002FA7]'
                      }`}
                    >
                      {tab.key}
                      {tab.count !== null && (
                        <span
                          className={`rounded-full px-1.5 py-px text-xs ${
                            ruleTab === tab.key
                              ? 'bg-[#E4EDFF] text-[#002FA7]'
                              : 'bg-[#F0F2F7] text-[#718096]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                      {ruleTab === tab.key && (
                        <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#002FA7]" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 pb-2">
                  {ruleSubFilters.map((filter) => (
                    <div key={filter.key} className="relative">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setRuleMenuOpen((current) => (current === filter.key ? null : filter.key));
                        }}
                        onKeyDown={(event) =>
                          handleMenuTriggerKeyDown(event, ruleMenuOpen === filter.key, () => setRuleMenuOpen(null))
                        }
                        className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
                          filter.value !== '全部'
                            ? 'bg-[#E4EDFF] text-[#002FA7]'
                            : 'text-[#41475E] hover:bg-[#F5F7FF]'
                        }`}
                      >
                        <span className="text-[#718096]">{filter.label}</span>
                        <span>{filter.value}</span>
                        <ChevronDown
                          className={`h-3 w-3 text-[#718096] transition-transform ${ruleMenuOpen === filter.key ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {ruleMenuOpen === filter.key && (
                        <div
                          role="menu"
                          onKeyDown={(event) => handleMenuKeyDown(event, () => setRuleMenuOpen(null), null)}
                          className="absolute right-0 top-full z-40 mt-1 w-36 animate-fade-up rounded-xl bg-white p-1 text-xs text-[#41475E] shadow-panel"
                        >
                          {filter.options.map((option) => (
                            <button
                              key={option}
                              type="button"
                              onClick={() => {
                                filter.setValue(option);
                                setRuleMenuOpen(null);
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                                filter.value === option
                                  ? 'bg-[#E4EDFF] font-medium text-[#002FA7]'
                                  : 'hover:bg-[#F5F7FF]'
                              }`}
                            >
                              {option}
                              {filter.value === option && <Check className="h-3.5 w-3.5" />}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pb-2">
                <div className="rounded-2xl bg-[#F8F9FA] p-2 sm:p-3">
                  <div className="overflow-x-auto">
                    <table className={`w-full ${ruleList.length === 0 ? '' : 'min-w-[1000px]'} border-separate border-spacing-y-1.5 text-left`}>
                      <thead>
                        <tr className="text-xs text-[#718096]">
                          {ruleColumns.map((column) => {
                            const filter = ruleHeaderFilters[column];
                            return (
                              <th key={column} className="whitespace-nowrap px-4 py-2 font-normal">
                                {filter ? (
                                  <RuleHeaderFilter
                                    label={column}
                                    value={filter.value}
                                    options={filter.options}
                                    onChange={filter.setValue}
                                    menuId={filter.menuId}
                                    openMenu={ruleMenuOpen}
                                    setOpenMenu={setRuleMenuOpen}
                                  />
                                ) : (
                                  column
                                )}
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {ruleList.length === 0 && (
                          <tr>
                            <td colSpan={ruleColumns.length} className="rounded-xl bg-white px-4 py-16">
                              <div className="flex flex-col items-center justify-center gap-2 text-sm text-[#718096]">
                                <Inbox className="h-8 w-8 text-[#718096]/70" />
                                {ruleHasActiveFilter ? '没有符合条件的规则。' : '暂无规则。'}
                                {ruleHasActiveFilter ? (
                                  <button
                                    type="button"
                                    onClick={resetRuleFilters}
                                    className="text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                                  >
                                    清空筛选
                                  </button>
                                ) : (
                                  <span className="text-xs text-[#718096]/80">
                                    可点击右上角「上传文件，AI 解析」或「新建规则库」创建规则
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2 px-2 py-2 text-xs text-[#718096]">
                    <span>共 {ruleList.length} 条</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled
                        className="cursor-not-allowed rounded-lg px-2.5 py-1.5 text-[#718096]/40"
                      >
                        上一页
                      </button>
                      <button
                        type="button"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E4EDFF] text-xs font-medium text-[#002FA7]"
                      >
                        1
                      </button>
                      <button
                        type="button"
                        disabled
                        className="cursor-not-allowed rounded-lg px-2.5 py-1.5 text-[#718096]/40"
                      >
                        下一页
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {ruleDraftOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div
            aria-hidden="true"
            onClick={closeRuleDraftDrawer}
            className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${
              ruleDraftClosing ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <aside
            ref={ruleDraftDrawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="从知识条目"
            onAnimationEnd={(event) => {
              if (event.target !== event.currentTarget) return;
              if (ruleDraftClosing) {
                setRuleDraftOpen(false);
                setRuleDraftClosing(false);
              }
            }}
            className={`relative z-10 flex h-full w-full max-w-none flex-col overflow-hidden rounded-l-lg bg-white shadow-panel sm:w-[70vw] ${
              ruleDraftClosing ? 'animate-drawer-out' : 'animate-drawer-in'
            }`}
          >
            <header className="flex shrink-0 items-center gap-3 border-b border-[#E9EDF7] px-5 py-4">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-semibold text-[#1B2559]">从知识条目</h2>
                <p className="mt-0.5 truncate text-xs text-[#718096]">
                  选一条知识，AI 起草规则草稿，经评审后生效
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={closeRuleDraftDrawer}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto bg-white px-4">
              <div className="flex min-h-full flex-col rounded-xl bg-white p-5">
                {!ruleDraftInfoDismissed && (
                  <div className="mb-4 flex items-start gap-2 rounded-xl bg-[#F0F5FF] px-4 py-3 text-xs leading-[18px] text-[#002FA7]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <p className="min-w-0 flex-1">
                      选一条知识（你能看到的知识库里的段落），AI 起草决策表和测试用例，整块标「AI 草稿」，出处写这条知识。
                    </p>
                    <button
                      type="button"
                      aria-label="关闭提示"
                      onClick={() => setRuleDraftInfoDismissed(true)}
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-[#002FA7]/70 transition-colors hover:bg-[#002FA7]/10 hover:text-[#002FA7]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="flex min-w-0 flex-col gap-4">
                  <div>
                    <label className="block h-4 text-xs leading-4 text-[#718096]">知识库</label>
                    <div className="relative mt-1.5 w-full">
                      <select
                        value={ruleDraftKb}
                        onChange={(event) => setRuleDraftKb(event.target.value)}
                        className="h-10 w-full appearance-none rounded-lg bg-[#F8F8F8] px-3 pr-9 text-sm text-[#1B2559] transition-colors focus:bg-[#F0F5FF] focus:outline-none"
                      >
                        {knowledgeBases.map((kb) => (
                          <option key={kb.id} value={kb.name}>
                            {kb.name}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
                    </div>
                  </div>

                  <div>
                    <label className="block h-4 text-xs leading-4 text-[#718096]">找知识</label>
                    <div className="mt-1.5 flex h-10 w-full items-center gap-2 rounded-lg bg-[#F8F8F8] px-3 transition-colors focus-within:bg-[#F0F5FF]">
                      <Search className="h-3.5 w-3.5 shrink-0 text-[#718096]" />
                      <input
                        type="text"
                        value={ruleDraftQuery}
                        onChange={(event) => applyRuleDraftQuery(event.target.value)}
                        placeholder="输入词语，在这个知识库里找"
                        className="h-full w-full min-w-0 bg-transparent text-sm text-[#1B2559] placeholder:text-[#718096]/70 focus:outline-none"
                      />
                      {ruleDraftQuery && (
                        <button
                          type="button"
                          aria-label="清空搜索"
                          onClick={() => applyRuleDraftQuery('')}
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#718096] transition-colors hover:bg-[#E9EDF7] hover:text-[#1B2559]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block h-4 text-xs leading-4 text-[#718096]">知识条目</label>
                    <div className="relative mt-1.5 w-full">
                      <select
                        value={
                          ruleDraftFilteredEntries.some((entry) => entry.id === ruleDraftEntryId)
                            ? ruleDraftEntryId
                            : ''
                        }
                        onChange={(event) => {
                          const id = event.target.value;
                          setRuleDraftEntryId(id);
                          const entry = ruleDraftEntries.find((item) => item.id === id);
                          setRuleDraftContent(entry ? entry.content : '');
                          setRuleDraftStatus('idle');
                        }}
                        className="h-10 w-full appearance-none truncate rounded-lg bg-[#F8F8F8] px-3 pr-9 text-sm text-[#1B2559] transition-colors focus:bg-[#F0F5FF] focus:outline-none"
                      >
                        {ruleDraftFilteredEntries.length === 0 && <option value="">没有匹配的知识条目</option>}
                        {ruleDraftFilteredEntries.map((entry) => (
                          <option key={entry.id} value={entry.id}>
                            {entry.title}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
                    </div>
                  </div>

                  <div>
                    <label className="block h-4 text-xs leading-4 text-[#718096]">服务客户</label>
                    <div className="relative mt-1.5 w-full">
                      <select
                        value={ruleDraftCustomer}
                        onChange={(event) => setRuleDraftCustomer(event.target.value)}
                        className="h-10 w-full appearance-none rounded-lg bg-[#F8F8F8] px-3 pr-9 text-sm text-[#1B2559] transition-colors focus:bg-[#F0F5FF] focus:outline-none"
                      >
                        {['ksf · 康师傅', 'dh · 丹纳赫', 'qy · 启元集团'].map((customer) => (
                          <option key={customer} value={customer}>
                            {customer}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
                    </div>
                  </div>
                  </div>

                  <div className="flex min-w-0 flex-col">
                    <label className="block h-4 shrink-0 text-xs leading-4 text-[#718096]">知识内容</label>
                    <div className="soft-scrollbar mt-1.5 min-h-[240px] flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-[#F8F8F8] px-3 py-2.5 text-xs leading-[18px] text-[#41475E]">
                      {ruleDraftEntry && (
                        <p className="mb-1.5 text-xs text-[#718096]">{ruleDraftEntry.summary}</p>
                      )}
                      {ruleDraftContent || (
                        <span className="text-[#718096]/70">选择知识条目后自动显示</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-[#E9EDF7] bg-white px-5 py-4">
              {ruleDraftStatus === 'drafting' && (
                <span role="status" className="mr-auto text-xs text-[#718096]">
                  AI 正在起草决策表与测试用例…
                </span>
              )}
              {ruleDraftStatus === 'failed' && (
                <span role="alert" className="mr-auto text-xs text-[#C0392B]">
                  AI 起草失败，请稍后重试
                </span>
              )}
              <button
                type="button"
                onClick={startRuleDraft}
                disabled={ruleDraftStatus === 'drafting' || !ruleDraftEntry || !ruleDraftContent.trim()}
                className={`flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-sm text-white transition-colors ${
                  ruleDraftStatus === 'drafting'
                    ? 'cursor-wait bg-[#002FA7]/60'
                    : !ruleDraftEntry || !ruleDraftContent.trim()
                      ? 'cursor-not-allowed bg-[#002FA7]/40'
                      : 'bg-[#002FA7] hover:bg-[#123FB5]'
                }`}
              >
                {ruleDraftStatus === 'drafting' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                AI 起草
              </button>
            </footer>
          </aside>
        </div>
      )}

      {ruleImportOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div
            aria-hidden="true"
            onClick={closeRuleImportDrawer}
            className={`absolute inset-0 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-[220ms] ${ruleImportClosing ? 'opacity-0' : 'opacity-100'}`}
          />
          <aside
            ref={ruleImportDrawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={ruleImportTarget === 'knowledge' ? '上传文件到知识库' : '导入规则文档'}
            onAnimationEnd={(event) => {
              if (event.target !== event.currentTarget) return;
              if (ruleImportClosing) {
                setRuleImportOpen(false);
                setRuleImportClosing(false);
              }
            }}
            className={`relative z-10 flex h-full w-full max-w-none flex-col overflow-hidden rounded-l-lg bg-white shadow-panel sm:w-[70vw] ${
              ruleImportClosing ? 'animate-drawer-out' : 'animate-drawer-in'
            }`}
          >
            <header className="flex shrink-0 items-center gap-3 border-b border-[#E9EDF7] px-5 py-4">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-semibold text-[#1B2559]">
                  {ruleImportTarget === 'knowledge' ? '上传文件' : '导入文档'}
                </h2>
                <p className="mt-0.5 truncate text-xs text-[#718096]">
                  {ruleImportTarget === 'knowledge'
                    ? '上传文档到知识库，AI 解析成知识条目，逐条确认后入库'
                    : '导入客户线下给的规则文件，AI 拆成规则条目，逐条确认后生成草稿'}
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭"
                onClick={closeRuleImportDrawer}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#718096] transition-colors hover:bg-[#F4F6FB] hover:text-[#1B2559]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="soft-scrollbar min-h-0 flex-1 overflow-y-auto bg-white p-4">
              <Stepper
                current={ruleImportStep}
                onChange={setRuleImportStep}
                disabled={ruleImportParsing}
                steps={[
                  { n: 1, label: '选文件' },
                  { n: 2, label: '解析，逐条确认' },
                  { n: 3, label: ruleImportTarget === 'knowledge' ? '确认入库' : '生成草稿' },
                ]}
              />

              <div className="rounded-xl bg-white p-5">
                {ruleImportStep === 1 && (
                  <>
                    {ruleImportTarget === 'knowledge' ? (
                      <div>
                        <label className="text-sm font-medium text-[#1B2559]">知识库</label>
                        <p className="mt-0.5 text-xs text-[#718096]">解析出的知识条目会写入所选知识库。</p>
                        <div className="relative mt-2 w-full max-w-[420px]">
                          <select
                            value={ruleImportKbId}
                            onChange={(event) => setRuleImportKbId(event.target.value)}
                            className="h-10 w-full appearance-none rounded-lg bg-[#F8F8F8] px-3 pr-9 text-sm text-[#1B2559] transition-colors focus:bg-[#F0F5FF] focus:outline-none"
                          >
                            {knowledgeBases.map((kb) => (
                              <option key={kb.id} value={kb.id}>
                                {kb.name}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="text-sm font-medium text-[#1B2559]">客户</label>
                        <p className="mt-0.5 text-xs text-[#718096]">规则文档是为哪个客户的；只能从已有的客户里选，上传不会新建客户。</p>
                        <div className="relative mt-2 w-full max-w-[420px]">
                          <select
                            value={ruleImportCustomer}
                            onChange={(event) => setRuleImportCustomer(event.target.value)}
                            className="h-10 w-full appearance-none rounded-lg bg-[#F8F8F8] px-3 pr-9 text-sm text-[#1B2559] transition-colors focus:bg-[#F0F5FF] focus:outline-none"
                          >
                            {['康师傅', '丹纳赫', '启元集团'].map((customer) => (
                              <option key={customer} value={customer}>
                                {customer}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#718096]" />
                        </div>
                      </div>
                    )}

                    <div className="mt-5">
                      <label className="text-sm font-medium text-[#1B2559]">文件</label>
                      <div className="mt-2">
                        <input
                          ref={ruleImportInputRef}
                          type="file"
                          accept=".xlsx,.docx,.pptx,.pdf,.md,.html,.htm"
                          className="hidden"
                          onChange={(event) => {
                            pickRuleImportFile(event.target.files?.[0]);
                            event.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => ruleImportInputRef.current?.click()}
                          onDragOver={(event) => {
                            event.preventDefault();
                            setRuleImportDragging(true);
                          }}
                          onDragLeave={() => setRuleImportDragging(false)}
                          onDrop={(event) => {
                            event.preventDefault();
                            setRuleImportDragging(false);
                            pickRuleImportFile(event.dataTransfer.files?.[0]);
                          }}
                          className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${
                            ruleImportDragging
                              ? 'border-[#002FA7] bg-[#F0F5FF]'
                              : ruleImportFile
                                ? 'border-[#002FA7]/40 bg-[#F8FAFF] hover:bg-[#F0F5FF]'
                                : 'border-[#D5DAE6] bg-[#F8F8F8] hover:border-[#002FA7]/40 hover:bg-[#F8FAFF]'
                          }`}
                        >
                          <span
                            className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                              ruleImportFile ? 'bg-[#002FA7] text-white' : 'bg-[#F0F5FF] text-[#002FA7]'
                            }`}
                          >
                            {ruleImportFile ? <FileText className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
                          </span>
                          {ruleImportFile ? (
                            <>
                              <span className="max-w-full truncate text-sm font-medium text-[#1B2559]">
                                {ruleImportFile.name}
                              </span>
                              <span className="text-xs text-[#718096]">
                                {formatRuleFileSize(ruleImportFile.size)} · 点击可重新选择，或拖拽文件替换
                              </span>
                              <span className="max-w-[520px] text-xs leading-[18px] text-[#718096]/80">
                                单个文件不超过 50 MB
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="text-sm font-medium text-[#1B2559]">点击或拖拽文件到此区域上传</span>
                              <span className="max-w-[520px] text-xs leading-[18px] text-[#718096]">
                                支持 Excel (.xlsx)、Word (.docx)、PowerPoint (.pptx)、PDF (.pdf)、Markdown (.md) 和网页 (.html)。Excel 的公式、批注和单元格的富都会读；其他格式正文和表格，旧版 .doc 请先另存为 .docx。
                              </span>
                              <span className="text-xs text-[#718096]/80">单个文件不超过 50 MB</span>
                            </>
                          )}
                        </button>
                        {ruleImportFile && (
                          <div className="mt-2 flex items-center justify-end">
                            <button
                              type="button"
                              onClick={() => setRuleImportFile(null)}
                              className="text-xs text-[#718096] transition-colors hover:text-[#002FA7]"
                            >
                              移除文件
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                  </>
                )}

                {ruleImportStep === 2 && (
                  <>
                    {ruleImportParsing ? (
                      <div className="flex flex-col items-center py-4">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F0F5FF] text-[#002FA7]">
                          <Loader2 className="h-6 w-6 animate-spin" />
                        </span>
                        <h3 className="mt-3 max-w-full truncate text-sm font-semibold text-[#1B2559]">
                          正在解析「{ruleImportFile?.name}」
                        </h3>
                        <p className="mt-1 text-xs text-[#718096]">
                          {ruleImportTarget === 'knowledge'
                            ? 'AI 正在读取文档并提取可确认的知识条目，请稍候…'
                            : 'AI 正在读取文档并提取可确认的规则条目，请稍候…'}
                        </p>
                        <ol className="mt-5 flex w-full max-w-[420px] flex-col gap-2">
                          {ruleImportParseSteps.map((label, index) => {
                            const done = ruleImportParsePhase > index + 1;
                            const active = ruleImportParsePhase === index + 1;
                            return (
                              <li
                                key={label}
                                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                                  active
                                    ? 'bg-[#F0F5FF] font-medium text-[#002FA7]'
                                    : done
                                      ? 'text-[#41475E]'
                                      : 'text-[#718096]/70'
                                }`}
                              >
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors ${
                                    done
                                      ? 'bg-[#002FA7] text-white'
                                      : active
                                        ? 'bg-white text-[#002FA7]'
                                        : 'bg-[#F0F2F7] text-[#718096]/60'
                                  }`}
                                >
                                  {done ? (
                                    <Check className="h-3 w-3" />
                                  ) : active ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                                  )}
                                </span>
                                {label}
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    ) : (
                      <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#1B2559]">解析结果</h3>
                        <p className="mt-0.5 text-xs text-[#718096]">
                          {ruleImportTarget === 'knowledge'
                            ? `知识库：${knowledgeBases.find((kb) => kb.id === ruleImportKbId)?.name ?? '—'} · 文件：${ruleImportFile?.name} · 共 ${ruleImportItems.length} 条，逐条确认后入库`
                            : `客户：${ruleImportCustomer} · 文件：${ruleImportFile?.name} · 共 ${ruleImportItems.length} 条，逐条确认后生成草稿`}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setRuleImportConfirmed(
                            ruleImportConfirmed.length === ruleImportItems.length
                              ? []
                              : ruleImportItems.map((item) => item.id)
                          )
                        }
                        className="whitespace-nowrap text-xs font-medium text-[#002FA7] transition-colors hover:text-[#123FB5] hover:underline"
                      >
                        {ruleImportConfirmed.length === ruleImportItems.length ? '取消全选' : '全部确认'}
                      </button>
                    </div>

                    <div className="mt-3 flex flex-col gap-2">
                      {ruleImportItems.map((item) => {
                        const checked = ruleImportConfirmed.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              setRuleImportConfirmed((prev) =>
                                checked ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                              )
                            }
                            className={`flex w-full items-start gap-3 rounded-xl px-4 py-3 text-left transition-colors ${
                              checked ? 'bg-[#F0F5FF]' : 'bg-[#F8F9FA] hover:bg-[#F4F6FB]'
                            }`}
                          >
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                checked
                                  ? 'border-[#002FA7] bg-[#002FA7] text-white'
                                  : 'border-[#D5DAE6] bg-white'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-[#1B2559]">{item.title}</span>
                                <span
                                  className={`inline-flex rounded-md px-2 py-0.5 text-xs ${
                                    item.mode === 'AI 读出'
                                      ? 'bg-[#FFF3E0] text-[#C77700]'
                                      : 'bg-[#E4EDFF] text-[#002FA7]'
                                  }`}
                                >
                                  {item.mode}
                                </span>
                              </span>
                              <span className="mt-1 block text-sm text-[#41475E]">{item.desc}</span>
                              <span className="mt-1 block text-xs text-[#718096]">来源：{item.source}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                      </>
                    )}
                  </>
                )}

                {ruleImportStep === 3 && (
                  <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF8EF] text-[#1E9E5A]">
                      <CheckCircle2 className="h-6 w-6" />
                    </span>
                    <h3 className="text-base font-semibold text-[#1B2559]">
                      {ruleImportTarget === 'knowledge'
                        ? `已入库 ${ruleImportItems.length} 条知识`
                        : `已生成 ${ruleImportItems.length} 条规则草稿`}
                    </h3>
                    <p className="max-w-[420px] text-xs leading-[18px] text-[#718096]">
                      {ruleImportTarget === 'knowledge'
                        ? `知识库：${knowledgeBases.find((kb) => kb.id === ruleImportKbId)?.name ?? '—'} · 文件：${ruleImportFile?.name}。知识条目已可在该知识库的「知识」和「原文件」中查看。`
                        : `客户：${ruleImportCustomer} · 文件：${ruleImportFile?.name}。规则草稿已进入评审流程，可在规则库中继续完善。`}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {ruleImportDiscardConfirm ? (
              <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#E9EDF7] bg-white px-5 py-4">
                <span className="mr-auto text-xs text-[#B45309]">
                  {ruleImportTarget === 'knowledge'
                    ? '已确认的条目尚未入库，关闭后将丢失。'
                    : '已确认的条目尚未生成草稿，关闭后将丢失。'}
                </span>
                <button
                  type="button"
                  onClick={() => setRuleImportDiscardConfirm(false)}
                  className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                >
                  继续编辑
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRuleImportDiscardConfirm(false);
                    clearRuleImportTimers();
                    setRuleImportClosing(true);
                  }}
                  className="flex h-9 items-center rounded-lg bg-[#B45309] px-4 text-sm font-medium text-white transition-colors hover:bg-[#92400E]"
                >
                  放弃并关闭
                </button>
              </footer>
            ) : ruleImportStep === 1 ? (
              <footer className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-[#E9EDF7] bg-white px-5 py-4">
                <span className="mr-auto text-xs text-[#718096]">
                  {ruleImportFile ? `将解析「${ruleImportFile.name}」` : '选择文件后开始解析'}
                </span>
                <button
                  type="button"
                  disabled={!ruleImportFile}
                  onClick={startRuleImportParse}
                  className={`flex h-9 items-center whitespace-nowrap rounded-lg px-4 text-sm text-white transition-colors ${
                    ruleImportFile
                      ? 'bg-[#002FA7] hover:bg-[#123FB5]'
                      : 'cursor-not-allowed bg-[#002FA7]/40'
                  }`}
                >
                  解析
                </button>
              </footer>
            ) : ruleImportStep === 2 && ruleImportParsing ? (
              <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#E9EDF7] bg-white px-5 py-4">
                <span className="mr-auto text-xs text-[#718096]">正在解析「{ruleImportFile?.name}」…</span>
                <button
                  type="button"
                  onClick={cancelRuleImportParse}
                  className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                >
                  取消解析
                </button>
              </footer>
            ) : ruleImportStep === 2 ? (
              <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#E9EDF7] bg-white px-5 py-4">
                <span className="mr-auto text-xs text-[#718096]">
                  已确认 {ruleImportConfirmed.length}/{ruleImportItems.length} 条
                </span>
                <button
                  type="button"
                  onClick={() => setRuleImportStep(1)}
                  className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                >
                  返回上一步
                </button>
                <button
                  type="button"
                  disabled={ruleImportConfirmed.length !== ruleImportItems.length}
                  onClick={() => {
                    if (ruleImportTarget === 'knowledge') {
                      const confirmedItems = ruleImportItems.filter((item) =>
                        ruleImportConfirmed.includes(item.id)
                      );
                      const kbId = ruleImportKbId;
                      const fileTitle = (ruleImportFile?.name ?? '未命名文档').replace(/\.[^.]+$/, '');
                      const stamp = Date.now();
                      const newFile = {
                        id: `doc-${stamp}`,
                        title: fileTitle,
                        version: '1.0',
                        layer: '上传文件',
                        revision: 1,
                        validRange: '2026-12-01 ~ 2027-04-01',
                        uploader: 'CDP-hr-jia',
                        chunkCount: confirmedItems.length,
                        ingestStatus: 'done',
                        dir: 'none',
                        chunks: confirmedItems.map((item, index) => ({
                          no: index + 1,
                          text: item.desc,
                          tag: item.title,
                        })),
                      };
                      const newKnowledge = confirmedItems.map((item, index) => ({
                        id: `kb-import-${stamp}-${index}`,
                        title: item.title,
                        lines: [item.desc],
                        scope: '',
                        source: '上传文件',
                        status: '在用',
                        file: fileTitle,
                        fileMeta: `1.0 · 第${index + 1}段`,
                        version: '1.0 (1)',
                        chapter: '没有章节',
                        paragraph: `第 ${index + 1} 段`,
                        ontology: '',
                        ontologyLabel: '没有打本体标签',
                      }));
                      setKbImportedByKb((prev) => ({
                        ...prev,
                        [kbId]: {
                          files: [...(prev[kbId]?.files ?? []), newFile],
                          knowledge: [...(prev[kbId]?.knowledge ?? []), ...newKnowledge],
                        },
                      }));
                      if (selectedKb?.id === kbId) setKbDrawerTab('files');
                      setRuleImportStep(3);
                      showToast?.(`已入库 ${confirmedItems.length} 条知识`, 'success');
                      return;
                    }
                    setRuleImportStep(3);
                    showToast?.(`已生成 ${ruleImportItems.length} 条规则草稿`, 'success');
                  }}
                  className={`flex h-9 items-center whitespace-nowrap rounded-lg px-4 text-sm text-white transition-colors ${
                    ruleImportConfirmed.length === ruleImportItems.length
                      ? 'bg-[#002FA7] hover:bg-[#123FB5]'
                      : 'cursor-not-allowed bg-[#002FA7]/40'
                  }`}
                >
                  {ruleImportTarget === 'knowledge' ? '确认入库' : '生成草稿'}
                </button>
              </footer>
            ) : ruleImportStep === 3 ? (
              <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#E9EDF7] bg-white px-5 py-4">
                <button
                  type="button"
                  onClick={() => setRuleImportStep(2)}
                  className="flex h-9 items-center rounded-lg bg-[#F8F8F8] px-4 text-sm text-[#41475E] transition-colors hover:bg-[#EEF0F5]"
                >
                  返回查看
                </button>
                <button
                  type="button"
                  onClick={closeRuleImportDrawer}
                  className="flex h-9 items-center rounded-lg bg-[#002FA7] px-4 text-sm text-white transition-colors hover:bg-[#123FB5]"
                >
                  完成
                </button>
              </footer>
            ) : null}
          </aside>
        </div>
      )}
    </section>
  );
}

export default function PMO() {
  // iframe 单面板模式：URL ?panel=first 或 ?panel=second
  const panelMode = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('panel')
    : null;
  const isPanelOnly = panelMode === 'first' || panelMode === 'second';

  const [activeNav, setActiveNav] = useState('workspace');
  const [activeBrainTab, setActiveBrainTab] = useState('brain-ontology');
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

  const showToast = (message, type = 'success') => {
    window.clearTimeout(toastTimerRef.current);
    setToast({ message, type });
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

  const isBusinessBrain = activeNav === 'business-brain';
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
        'relative flex h-[100dvh] min-h-[620px] w-full overflow-hidden bg-canvas text-ink',
        isPanelOnly ? 'gap-0 p-0' : 'gap-[6px] p-3',
      ].join(' ')}
      onClick={() => setOpenMenu(null)}
    >
      {!isPanelOnly && (
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 z-0">
          <img src="/asset/images/bg-space.png" alt="" className="block !max-w-none !w-[1920px] !h-[1080px]" />
        </div>
      )}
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
            activeNav={activeNav}
            activeBrainTab={activeBrainTab}
            onBrainTabChange={setActiveBrainTab}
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

      {!isPanelOnly && !isBusinessBrain && (rightOpen || secondRightOpen) && (
        <button type="button" aria-label="关闭右栏" onClick={() => { setRightOpen(false); setSecondRightOpen(false); }} className="fixed inset-0 z-40 bg-[#1B2559]/20 backdrop-blur-[2px] transition-opacity duration-300 xl:hidden" />
      )}

      {isBusinessBrain ? (
        <BusinessBrainPage
          activeBrainTab={activeBrainTab}
          leftOpen={leftOpen}
          onCollapseNav={toggleLeft}
          showToast={showToast}
        />
      ) : (
        panelElements
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 left-1/2 z-[100] flex max-w-[calc(100vw-32px)] -translate-x-1/2 animate-fade-up items-center gap-2 rounded-2xl px-4 py-2.5 text-sm text-white shadow-panel ${
            toast.type === 'warning' ? 'bg-[#B45309]' : 'bg-[#1B2559]'
          }`}
        >
          {toast.type === 'warning' ? (
            <Info className="h-4 w-4 shrink-0 text-[#FFE3A3]" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#8FB2FF]" />
          )}
          <span className="break-words text-left">{toast.message}</span>
        </div>
      )}
    </main>
  );
}
