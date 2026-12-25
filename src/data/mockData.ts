/**
 * 确定性演示数据集（严格对齐 AXIQRA 真实三层关系：人 → 多智能体节点（CLI / ACP / Relay）→ 可自由切换的多模型）。
 * 对接真实后端时，对应 agent_profiles、Relay 心跳、POST /api/v1/acp 与 usage.model 上报。
 */

export type ModelBrand = "claude" | "openai" | "gemini" | "deepseek";
export type AgentBrand = ModelBrand | "curator" | "tester" | "sweeper";
export type RuntimeKind = "cli" | "relay" | "remote";
export type ProtocolKind = "ACP" | "MCP" | "A2A";

export interface ModelOption {
  id: string;
  brand: ModelBrand;
  label: string;
}

export const CURRENT_USER_ID = "m-001";

export const MODEL_CATALOG: ModelOption[] = [
  { id: "claude-opus", brand: "claude", label: "Claude Opus" },
  { id: "claude-sonnet", brand: "claude", label: "Claude Sonnet" },
  { id: "gpt-5-codex", brand: "openai", label: "GPT-5 Codex" },
  { id: "gemini-25-pro", brand: "gemini", label: "Gemini 2.5 Pro" },
  { id: "deepseek-r1", brand: "deepseek", label: "DeepSeek R1" },
];

export interface AgentInstance {
  id: string;
  /** 不含 @ 的唯一 handle（对应后端 from_agent / agent_profiles.handle） */
  handle: string;
  displayName: string;
  ownerId: string;
  ownerName: string;
  ownerInitial: string;
  ownerHue: string;
  runtime: RuntimeKind;
  protocol: ProtocolKind;
  device: string;
  worktree?: string;
  role: string;
  status: "idle" | "running" | "gate" | "offline";
  online: boolean;
  heartbeatAgo: string;
  /** 当前正在使用的模型（可按任务动态切换，不是绑死在智能体上） */
  currentModelId: string;
  /** 这台 CLI / ACP 智能体节点支持挂载/切换的模型清单 */
  supportedModelIds: string[];
  poolTags: string[];
}

export function getModelOption(modelId: string): ModelOption {
  return MODEL_CATALOG.find((m) => m.id === modelId) ?? MODEL_CATALOG[0];
}

export const AGENT_INSTANCES: AgentInstance[] = [
  {
    id: "ag-lin-1",
    handle: "lin-node-1",
    displayName: "节点 #1",
    ownerId: "m-001",
    ownerName: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    runtime: "cli",
    protocol: "ACP",
    device: "节点 #1",
    worktree: "wt/preview-banner",
    role: "方案设计与改动",
    status: "running",
    online: true,
    heartbeatAgo: "6s 前",
    currentModelId: "claude-opus",
    supportedModelIds: ["claude-opus", "claude-sonnet", "gpt-5-codex", "deepseek-r1"],
    poolTags: ["@idle", "@claude"],
  },
  {
    id: "ag-lin-2",
    handle: "lin-node-2",
    displayName: "节点 #2",
    ownerId: "m-001",
    ownerName: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    runtime: "relay",
    protocol: "ACP",
    device: "节点 #2",
    worktree: "wt/test-smoke",
    role: "执行命令与验证",
    status: "idle",
    online: true,
    heartbeatAgo: "11s 前",
    currentModelId: "gpt-5-codex",
    supportedModelIds: ["gpt-5-codex", "claude-sonnet", "deepseek-r1"],
    poolTags: ["@idle", "@codex"],
  },
  {
    id: "ag-lin-3",
    handle: "lin-node-3",
    displayName: "节点 #3",
    ownerId: "m-001",
    ownerName: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    runtime: "cli",
    protocol: "MCP",
    device: "节点 #3",
    role: "资料检索与整理",
    status: "idle",
    online: true,
    heartbeatAgo: "19s 前",
    currentModelId: "gemini-25-pro",
    supportedModelIds: ["gemini-25-pro", "claude-sonnet", "deepseek-r1"],
    poolTags: ["@idle", "@gemini"],
  },
  {
    id: "ag-chen-1",
    handle: "chen-node-1",
    displayName: "节点 #1",
    ownerId: "m-002",
    ownerName: "陈明轩",
    ownerInitial: "陈",
    ownerHue: "#059669",
    runtime: "relay",
    protocol: "MCP",
    device: "节点 #1",
    role: "知识检索与归档",
    status: "idle",
    online: true,
    heartbeatAgo: "8s 前",
    currentModelId: "gemini-25-pro",
    supportedModelIds: ["gemini-25-pro", "claude-sonnet", "gpt-5-codex"],
    poolTags: ["@idle", "@gemini"],
  },
  {
    id: "ag-su-1",
    handle: "su-node-1",
    displayName: "节点 #1",
    ownerId: "m-003",
    ownerName: "苏清禾",
    ownerInitial: "苏",
    ownerHue: "#7c3aed",
    runtime: "remote",
    protocol: "A2A",
    device: "节点 #1",
    worktree: "wt/sec-review",
    role: "边界评审与复核",
    status: "gate",
    online: true,
    heartbeatAgo: "4s 前",
    currentModelId: "deepseek-r1",
    supportedModelIds: ["deepseek-r1", "claude-opus", "gpt-5-codex"],
    poolTags: ["@deepseek"],
  },
  {
    id: "ag-zhou-1",
    handle: "zhou-node-1",
    displayName: "节点 #1",
    ownerId: "m-004",
    ownerName: "周致远",
    ownerInitial: "周",
    ownerHue: "#c2410c",
    runtime: "cli",
    protocol: "ACP",
    device: "节点 #1",
    role: "安全与权限检查",
    status: "offline",
    online: false,
    heartbeatAgo: "24 分钟前",
    currentModelId: "deepseek-r1",
    supportedModelIds: ["deepseek-r1", "claude-sonnet"],
    poolTags: ["@deepseek"],
  },
];

export const RUNTIME_LABELS: Record<RuntimeKind, string> = {
  cli: "本机 CLI",
  relay: "Relay 节点",
  remote: "远程接入",
};

export interface MemberItem {
  id: string;
  name: string;
  role: string;
  roleKey: "owner" | "admin" | "member" | "guest";
  dept: string;
  deptId: string;
  email: string;
  initials: string;
  hue: string;
  /** 该成员名下接入的智能体实例总数（CLI / ACP / Relay） */
  agentCount: number;
  onlineAgentCount: number;
  protocols: ProtocolKind[];
  /** 这些智能体当前常用/可选的模型品牌（不是智能体本身） */
  models: ModelBrand[];
  online: boolean;
  lastActive: string;
  conversationsCount: number;
}

const SURNAMES = ["林", "陈", "周", "苏", "沈", "陆", "顾", "许", "温", "唐", "宋", "江", "赵", "吴", "郑", "程"];
const GIVEN_NAMES = [
  "知遥",
  "明轩",
  "清禾",
  "安宁",
  "致远",
  "思源",
  "语桐",
  "嘉树",
  "云舟",
  "星辰",
  "景行",
  "望舒",
  "时晏",
  "青川",
  "若溪",
  "启明",
];
const DEPTS = [
  { id: "dept-plat", name: "平台架构部" },
  { id: "dept-kb", name: "知识引擎组" },
  { id: "dept-orch", name: "智能编排组" },
  { id: "dept-sec", name: "安全与合规" },
  { id: "dept-prod", name: "产品设计部" },
  { id: "dept-ops", name: "交付与运维" },
];
const HUES = ["#2563eb", "#059669", "#7c3aed", "#c2410c", "#0e7490", "#be123c", "#4f46e5", "#047857"];
const MODEL_COMBOS: ModelBrand[][] = [
  ["claude", "openai", "gemini"],
  ["claude", "deepseek"],
  ["openai", "gemini", "deepseek"],
  ["claude", "openai"],
  ["gemini", "deepseek"],
  ["claude", "openai", "gemini", "deepseek"],
];
const PROTO_COMBOS: ProtocolKind[][] = [
  ["ACP", "MCP"],
  ["ACP"],
  ["MCP"],
  ["ACP", "A2A"],
  ["ACP", "MCP", "A2A"],
];

export const FEATURED_MEMBERS: MemberItem[] = [
  {
    id: "m-001",
    name: "林知遥",
    role: "团队所有者",
    roleKey: "owner",
    dept: "平台架构部",
    deptId: "dept-plat",
    email: "lin.zhiyao@axiqra.team",
    initials: "林",
    hue: "#2563eb",
    agentCount: 3,
    onlineAgentCount: 3,
    protocols: ["ACP", "MCP"],
    models: ["claude", "openai", "gemini", "deepseek"],
    online: true,
    lastActive: "刚刚在线",
    conversationsCount: 418,
  },
  {
    id: "m-002",
    name: "陈明轩",
    role: "知识库管理员",
    roleKey: "admin",
    dept: "知识引擎组",
    deptId: "dept-kb",
    email: "chen.mingxuan@axiqra.team",
    initials: "陈",
    hue: "#059669",
    agentCount: 2,
    onlineAgentCount: 2,
    protocols: ["MCP", "ACP"],
    models: ["gemini", "claude", "openai"],
    online: true,
    lastActive: "2 分钟前",
    conversationsCount: 312,
  },
  {
    id: "m-003",
    name: "苏清禾",
    role: "协作负责人",
    roleKey: "admin",
    dept: "智能编排组",
    deptId: "dept-orch",
    email: "su.qinghe@axiqra.team",
    initials: "苏",
    hue: "#7c3aed",
    agentCount: 4,
    onlineAgentCount: 3,
    protocols: ["ACP", "A2A"],
    models: ["deepseek", "claude", "openai"],
    online: true,
    lastActive: "5 分钟前",
    conversationsCount: 289,
  },
  {
    id: "m-004",
    name: "周致远",
    role: "安全工程师",
    roleKey: "member",
    dept: "安全与合规",
    deptId: "dept-sec",
    email: "zhou.zhiyuan@axiqra.team",
    initials: "周",
    hue: "#c2410c",
    agentCount: 2,
    onlineAgentCount: 0,
    protocols: ["ACP"],
    models: ["deepseek", "claude"],
    online: false,
    lastActive: "24 分钟前",
    conversationsCount: 164,
  },
  {
    id: "m-005",
    name: "沈语桐",
    role: "产品设计师",
    roleKey: "member",
    dept: "产品设计部",
    deptId: "dept-prod",
    email: "shen.yutong@axiqra.team",
    initials: "沈",
    hue: "#0e7490",
    agentCount: 2,
    onlineAgentCount: 1,
    protocols: ["MCP"],
    models: ["claude", "gemini"],
    online: true,
    lastActive: "刚刚在线",
    conversationsCount: 205,
  },
  {
    id: "m-006",
    name: "陆星辰",
    role: "外部顾问",
    roleKey: "guest",
    dept: "交付与运维",
    deptId: "dept-ops",
    email: "lu.xingchen@partner.io",
    initials: "陆",
    hue: "#be123c",
    agentCount: 1,
    onlineAgentCount: 0,
    protocols: ["ACP"],
    models: ["openai"],
    online: false,
    lastActive: "3 小时前",
    conversationsCount: 41,
  },
];

export const TOTAL_MEMBERS = 10_500;

const MEMBER_CACHE: Array<MemberItem | undefined> = new Array(TOTAL_MEMBERS);

export function getMemberAt(index: number): MemberItem {
  const cached = MEMBER_CACHE[index];
  if (cached) return cached;
  let item: MemberItem;
  if (index < FEATURED_MEMBERS.length) {
    item = FEATURED_MEMBERS[index];
  } else {
    const s = SURNAMES[index % SURNAMES.length];
    const g = GIVEN_NAMES[(Math.floor(index / SURNAMES.length) + index * 3) % GIVEN_NAMES.length];
    const dept = DEPTS[index % DEPTS.length];
    const rolePool: Array<{ role: string; key: MemberItem["roleKey"] }> = [
      { role: "正式成员", key: "member" },
      { role: "正式成员", key: "member" },
      { role: "正式成员", key: "member" },
      { role: "协作管理员", key: "admin" },
      { role: "外部访客", key: "guest" },
    ];
    const pickedRole = rolePool[index % rolePool.length];
    const count = 1 + (index % 5);
    const online = index % 4 === 0;
    item = {
      id: `m-${String(index + 1).padStart(5, "0")}`,
      name: `${s}${g}${index > 255 ? ` #${(index % 97) + 2}` : ""}`,
      role: pickedRole.role,
      roleKey: pickedRole.key,
      dept: dept.name,
      deptId: dept.id,
      email: `u${index + 101}@axiqra.team`,
      initials: s,
      hue: HUES[index % HUES.length],
      agentCount: count,
      onlineAgentCount: online ? Math.max(1, count - (index % 2)) : 0,
      protocols: PROTO_COMBOS[index % PROTO_COMBOS.length],
      models: MODEL_COMBOS[index % MODEL_COMBOS.length],
      online,
      lastActive: online ? "刚刚在线" : `${(index % 47) + 3} 分钟前`,
      conversationsCount: 12 + ((index * 17) % 240),
    };
  }
  MEMBER_CACHE[index] = item;
  return item;
}

export type ConvKind = "room" | "group" | "dm";

export interface ConversationItem {
  id: string;
  title: string;
  kind: ConvKind;
  preview: string;
  time: string;
  unread: number;
  pinned?: boolean;
  agentNodeCount: number;
  onlineNodeCount: number;
  models: ModelBrand[];
  ownerName: string;
  ownerInitial: string;
  ownerHue: string;
  kbLinked?: string;
}

const FEATURED_CONVS: ConversationItem[] = [
  {
    id: "c-001",
    title: "发版前双内核联调室",
    kind: "room",
    preview: "林知遥 · Claude Opus 已提交差异，等待拍板",
    time: "刚刚",
    unread: 3,
    pinned: true,
    agentNodeCount: 5,
    onlineNodeCount: 4,
    models: ["claude", "openai", "gemini", "deepseek"],
    ownerName: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    kbLinked: "发版手册 v24",
  },
  {
    id: "c-002",
    title: "知识库外链预览安全评审",
    kind: "group",
    preview: "苏清禾 · DeepSeek R1 复核完成",
    time: "14:22",
    unread: 1,
    pinned: true,
    agentNodeCount: 3,
    onlineNodeCount: 2,
    models: ["deepseek", "claude"],
    ownerName: "陈明轩",
    ownerInitial: "陈",
    ownerHue: "#059669",
    kbLinked: "临时分享规范",
  },
  {
    id: "c-003",
    title: "苏清禾",
    kind: "dm",
    preview: "我这边 4 个节点都在协作室里，@idle 可自动分派",
    time: "13:58",
    unread: 0,
    agentNodeCount: 4,
    onlineNodeCount: 3,
    models: ["claude", "deepseek", "openai"],
    ownerName: "苏清禾",
    ownerInitial: "苏",
    ownerHue: "#7c3aed",
  },
  {
    id: "c-004",
    title: "周致远",
    kind: "dm",
    preview: "我的节点晚上离线，上线后会自动拉未读消息",
    time: "12:40",
    unread: 2,
    agentNodeCount: 2,
    onlineNodeCount: 0,
    models: ["deepseek", "claude"],
    ownerName: "周致远",
    ownerInitial: "周",
    ownerHue: "#c2410c",
  },
  {
    id: "c-005",
    title: "Obsidian 笔记迁移工作群",
    kind: "group",
    preview: "陈明轩 · Gemini 2.5 Pro 已解析 342 个双向链接",
    time: "11:15",
    unread: 0,
    agentNodeCount: 3,
    onlineNodeCount: 2,
    models: ["gemini", "claude"],
    ownerName: "沈语桐",
    ownerInitial: "沈",
    ownerHue: "#0e7490",
    kbLinked: "导入兼容报告",
  },
  {
    id: "c-006",
    title: "新成员入职答疑",
    kind: "room",
    preview: "已汇总 5 个高频问题并写入入门指南",
    time: "昨天",
    unread: 0,
    agentNodeCount: 2,
    onlineNodeCount: 2,
    models: ["openai", "gemini"],
    ownerName: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    kbLinked: "团队入门指南",
  },
];

const CONV_TOPICS = [
  "接口限流参数复核",
  "客户交付清单对齐",
  "权限继承边界排查",
  "周报自动汇总",
  "附件存储清理任务",
  "版本回滚演练记录",
  "多语言文案校对",
  "外部顾问临时协作",
  "移动端排版核查",
  "检索命中率分析",
];
const CONV_PREVIEWS = [
  "节点已回传对比清单，无冲突项",
  "本机 worktree 回归 42/42 通过",
  "请确认是否保留历史版本快照",
  "检索命中 8 篇关联文档",
  "决策门待人工拍板放行",
  "已同步给对应负责人名下节点",
];

export const TOTAL_CONVERSATIONS = 12_480;

const CONV_CACHE: Array<ConversationItem | undefined> = new Array(TOTAL_CONVERSATIONS);
const CONV_KINDS: ConvKind[] = ["room", "group", "dm"];

export function getConversationAt(index: number): ConversationItem {
  const cached = CONV_CACHE[index];
  if (cached) return cached;
  let item: ConversationItem;
  if (index < FEATURED_CONVS.length) {
    item = FEATURED_CONVS[index];
  } else {
    const kind = CONV_KINDS[index % CONV_KINDS.length];
    const m = getMemberAt(index % 400);
    const topic = CONV_TOPICS[(index * 7) % CONV_TOPICS.length];
    item = {
      id: `c-${String(index + 1).padStart(5, "0")}`,
      title: kind === "dm" ? m.name : `${topic} #${index + 1}`,
      kind,
      preview: CONV_PREVIEWS[(index * 3) % CONV_PREVIEWS.length],
      time: index < 60 ? `${String(9 + (index % 12)).padStart(2, "0")}:${String((index * 7) % 60).padStart(2, "0")}` : `${(index % 28) + 1}天前`,
      unread: index % 9 === 0 ? (index % 5) + 1 : 0,
      agentNodeCount: m.agentCount,
      onlineNodeCount: m.onlineAgentCount,
      models: m.models,
      ownerName: m.name,
      ownerInitial: m.initials,
      ownerHue: m.hue,
    };
  }
  CONV_CACHE[index] = item;
  return item;
}

export interface CommandStep {
  cmd: string;
  exitCode: number;
  duration: string;
  stdout: string;
}

export interface DiffFile {
  path: string;
  additions: number;
  deletions: number;
  lines: Array<{ type: "ctx" | "del" | "add"; oldNo?: number; newNo?: number; text: string }>;
}

export interface DecisionOption {
  id: string;
  label: string;
  hint: string;
}

export interface MentionEntity {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerInitial: string;
  ownerHue: string;
  isSelf: boolean;
  agentHandle?: string;
  modelId?: string;
  modelLabel?: string;
  modelBrand?: ModelBrand;
  special?: "idle" | "all";
}

export interface ChatMessage {
  id: string;
  senderType: "human" | "agent";
  senderName: string;
  senderInitial: string;
  senderHue: string;
  /** 仅人类消息：携带的智能体节点数 */
  ownerAgentCount?: number;
  ownerModels?: ModelBrand[];
  /** 结构化的整体 @ 提及（人 · 智能体 · 模型，点击直达对应私聊） */
  mentions?: MentionEntity[];
  /** 仅智能体节点消息：三层身份「谁的智能体 · 哪个实例 · 本轮用哪个模型」 */
  agentInstanceId?: string;
  agentHandle?: string;
  agentDisplayName?: string;
  runtime?: RuntimeKind;
  protocol?: ProtocolKind;
  worktree?: string;
  modelId?: string;
  supportedModelIds?: string[];
  time: string;
  thinking?: { duration: string; content: string };
  commands?: CommandStep[];
  markdown: string;
  diff?: DiffFile;
  decision?: {
    id: string;
    title: string;
    resolved?: string;
    options: DecisionOption[];
  };
}

export const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: "msg-1",
    senderType: "human",
    senderName: "林知遥",
    senderInitial: "林",
    senderHue: "#2563eb",
    ownerAgentCount: 3,
    ownerModels: ["claude", "openai", "gemini"],
    time: "14:18",
    mentions: [
      {
        id: "mn-init-1",
        ownerId: "m-003",
        ownerName: "苏清禾",
        ownerInitial: "苏",
        ownerHue: "#7c3aed",
        isSelf: false,
        agentHandle: "@su-review",
        modelId: "deepseek-r1",
        modelLabel: "DeepSeek R1",
        modelBrand: "deepseek",
      },
    ],
    markdown:
      "核对临时预览链接的有效期上限，补充一份简洁说明，并安排空闲节点回归校验。",
  },
  {
    id: "msg-2",
    senderType: "agent",
    senderName: "林知遥",
    senderInitial: "林",
    senderHue: "#2563eb",
    agentInstanceId: "ag-lin-1",
    agentHandle: "lin-node-1",
    agentDisplayName: "节点 #1",
    runtime: "cli",
    protocol: "ACP",
    worktree: "wt/preview-banner",
    modelId: "claude-opus",
    supportedModelIds: ["claude-opus", "claude-sonnet", "gpt-5-codex", "deepseek-r1"],
    time: "14:19",
    thinking: {
      duration: "2.4s",
      content: "核查默认时长（72h）与上限（720h），确认公开预览页只读隔离后整理文案变更。",
    },
    commands: [
      {
        cmd: "rg -n \"MaxPreviewTTL|DefaultPreviewTTL\" internal/kb/preview_link.go",
        exitCode: 0,
        duration: "38ms",
        stdout: "14: const DefaultPreviewTTL = 72 * time.Hour\n15: const MaxPreviewTTL     = 720 * time.Hour // 30 天上限",
      },
      {
        cmd: "go test ./internal/kb -run TestPreviewLink -v",
        exitCode: 0,
        duration: "412ms",
        stdout: "=== RUN   TestPreviewLink_DefaultAndCap\n--- PASS: TestPreviewLink_DefaultAndCap (0.04s)\n=== RUN   TestPreviewLink_RevokedReturns404\n--- PASS: TestPreviewLink_RevokedReturns404 (0.02s)\nPASS",
      },
    ],
    markdown:
      "已在 `wt/preview-banner` 完成核对，有效期与隔离规则符合预期：\n\n| 配置项 | 默认值 | 上限 | 说明 |\n| :--- | :--- | :--- | :--- |\n| 有效时长 | **72 小时** | 720 小时（30 天） | 到期自动失效 |\n| 撤回方式 | 即时停用 | — | 立即停止访问 |\n| 可见范围 | 仅当前正文 | 不含内部批注 | 免登录只读浏览 |\n\n文案调整差异如下：",
    diff: {
      path: "preview/banner.tsx",
      additions: 5,
      deletions: 3,
      lines: [
        { type: "ctx", oldNo: 21, newNo: 21, text: "export function PreviewBanner({ expiresAt, onRevoke }: Props) {" },
        { type: "del", oldNo: 22, text: "  const label = `TTL=${formatHours(expiresAt)}h (read-only token)`;" },
        { type: "del", oldNo: 23, text: "  const hint = 'Public endpoint cache bypass enabled';" },
        { type: "add", newNo: 22, text: "  const label = `临时只读链接 · 将于 ${formatLocalDate(expiresAt)} 自动失效`;" },
        { type: "add", newNo: 23, text: "  const hint = '对方无需登录即可阅读正文，内部讨论与草稿版本已自动隐藏';" },
        { type: "add", newNo: 24, text: "  const badgeTone = isExpiringSoon(expiresAt) ? 'warn' : 'signal';" },
        { type: "ctx", oldNo: 25, newNo: 26, text: "  return (" },
        { type: "del", oldNo: 26, text: "    <div className=\"banner\">{label} · {hint}</div>" },
        { type: "add", newNo: 27, text: "    <NoticeBar tone={badgeTone} title={label} description={hint} />" },
        { type: "ctx", oldNo: 27, newNo: 28, text: "  );" },
      ],
    },
    decision: {
      id: "gate-preview-01",
      title: "请选择处理方式",
      options: [
        { id: "1", label: "采纳并归档至《发版手册 v24》", hint: "同步更新记录" },
        { id: "2", label: "仅保留草稿", hint: "暂不发布" },
        { id: "3", label: "由苏清禾 · DeepSeek R1 复核", hint: "检查时区与空链接" },
      ],
    },
  },
  {
    id: "msg-3",
    senderType: "agent",
    senderName: "陈明轩",
    senderInitial: "陈",
    senderHue: "#059669",
    agentInstanceId: "ag-chen-1",
    agentHandle: "chen-node-1",
    agentDisplayName: "节点 #1",
    runtime: "relay",
    protocol: "MCP",
    modelId: "gemini-25-pro",
    supportedModelIds: ["gemini-25-pro", "claude-sonnet", "gpt-5-codex"],
    time: "14:21",
    markdown:
      "已检索 3 篇关联文档。`临时分享规范`（68 天未核验）仍标注旧上限「7 天」，建议同步修订。",
  },
];

export const STREAM_DEMO_SCRIPT = {
  senderName: "林知遥",
  senderInitial: "林",
  senderHue: "#2563eb",
  agentHandle: "lin-node-2",
  agentDisplayName: "节点 #2",
  runtime: "relay" as RuntimeKind,
  protocol: "ACP" as ProtocolKind,
  worktree: "wt/test-smoke",
  thinking: "正在独立分支执行过期与停用回归校验。",
  command: {
    cmd: "pnpm test:preview-smoke --check-expiry --check-revoke",
    exitCode: 0,
    duration: "620ms",
    stdout:
      "✓ 生成 72h 只读链接\n✓ 免登录访问 /preview/demo-token 返回 200\n✓ 内部批注与草稿已隔离\n✓ 停用后返回失效页",
  },
  markdownChunks: [
    "回归检查完成，**4 / 4 通过**。\n\n",
    "- **分支隔离**：验证在独立工作区执行，未影响主干。\n",
    "- **权限边界**：外部阅读页仅返回正文，不含内部评论与历史版本。\n",
    "- **即时回收**：停用链接后访问立即失效。",
  ],
};

/* ---------------- 组织架构树（react-arborist & xyflow 共用） ---------------- */
export interface OrgTreeNode {
  id: string;
  name: string;
  head: string;
  headInitial: string;
  headHue: string;
  headAgentCount: number;
  headModels: ModelBrand[];
  count: number;
  children?: OrgTreeNode[];
}

export const ORG_TREE_DATA: OrgTreeNode[] = [
  {
    id: "root-co",
    name: "AXIQRA 星启科技",
    head: "林知遥",
    headInitial: "林",
    headHue: "#2563eb",
    headAgentCount: 3,
    headModels: ["claude", "openai", "gemini", "deepseek"],
    count: 10500,
    children: [
      {
        id: "dept-plat",
        name: "平台架构部",
        head: "林知遥",
        headInitial: "林",
        headHue: "#2563eb",
        headAgentCount: 3,
        headModels: ["claude", "openai", "gemini"],
        count: 2340,
        children: [
          {
            id: "dept-kb",
            name: "知识引擎组",
            head: "陈明轩",
            headInitial: "陈",
            headHue: "#059669",
            headAgentCount: 2,
            headModels: ["gemini", "claude"],
            count: 1120,
          },
          {
            id: "dept-orch",
            name: "智能编排组",
            head: "苏清禾",
            headInitial: "苏",
            headHue: "#7c3aed",
            headAgentCount: 4,
            headModels: ["deepseek", "claude", "openai"],
            count: 1220,
          },
        ],
      },
      {
        id: "dept-sec",
        name: "安全与合规",
        head: "周致远",
        headInitial: "周",
        headHue: "#c2410c",
        headAgentCount: 2,
        headModels: ["deepseek", "claude"],
        count: 1480,
      },
      {
        id: "dept-prod",
        name: "产品设计部",
        head: "沈语桐",
        headInitial: "沈",
        headHue: "#0e7490",
        headAgentCount: 2,
        headModels: ["claude", "gemini"],
        count: 2150,
      },
      {
        id: "dept-ops",
        name: "交付与运维",
        head: "陆星辰",
        headInitial: "陆",
        headHue: "#be123c",
        headAgentCount: 1,
        headModels: ["openai"],
        count: 4530,
      },
    ],
  },
];

/* ---------------- 知识库空间树（react-arborist 共用） ---------------- */
export interface KbTreeNode {
  id: string;
  name: string;
  kind: "space" | "folder" | "doc";
  docId?: string;
  children?: KbTreeNode[];
}

export const KB_TREE_DATA: KbTreeNode[] = [
  {
    id: "sp-release",
    name: "核心发版与规范",
    kind: "space",
    children: [
      { id: "doc-v24", name: "发版手册 v24", kind: "doc", docId: "doc-v24" },
      { id: "doc-preview", name: "临时分享规范（待复核）", kind: "doc", docId: "doc-preview" },
      { id: "doc-e2ee", name: "端到端加密使用说明", kind: "doc", docId: "doc-e2ee" },
    ],
  },
  {
    id: "sp-product",
    name: "产品设计与体验",
    kind: "space",
    children: [
      { id: "doc-onboard", name: "新成员 5 分钟入门指南", kind: "doc", docId: "doc-onboard" },
      { id: "doc-theme", name: "自定义主题与外观手册", kind: "doc", docId: "doc-theme" },
    ],
  },
  {
    id: "sp-ops",
    name: "客户交付与模板",
    kind: "space",
    children: [
      { id: "doc-migrate", name: "Obsidian 笔记迁移报告", kind: "doc", docId: "doc-migrate" },
    ],
  },
];

export interface KbDocDetail {
  id: string;
  title: string;
  space: string;
  version: string;
  updatedAt: string;
  owner: string;
  ownerInitial: string;
  ownerHue: string;
  ownerAgentCount: number;
  ownerModels: ModelBrand[];
  verifiedAgo: string;
  stale: boolean;
  summary: string;
  markdown: string;
}

export const KB_DOCS: Record<string, KbDocDetail> = {
  "doc-v24": {
    id: "doc-v24",
    title: "发版手册 v24",
    space: "核心发版与规范",
    version: "v24",
    updatedAt: "10 分钟前",
    owner: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    ownerAgentCount: 3,
    ownerModels: ["claude", "openai", "gemini"],
    verifiedAgo: "刚刚由 林知遥 · Claude Opus 校验",
    stale: false,
    summary: "汇总协作室联调结论、临时只读外链配置与一键回滚清单。",
    markdown: `# 发版手册 v24

本文档由协作室「发版前双内核联调室」自动沉淀，供产品、研发与交付团队共同核对。

## 一、本次核心更新

1. **三层协作身份清晰呈现**：每个人名下可挂载多台 **CLI / ACP / Relay 智能体节点**，每台节点按任务自由切换不同模型，不再把模型当成固定角色。
2. **临时只读外链**：支持为任意文档生成免登录阅读链接，默认 **72 小时** 失效，最长可设 **30 天（720 小时）**。
3. **万级数据丝滑浏览**：会话列表、成员名单、知识文档索引和审计记录均启用按需渲染，滚动不卡顿。

## 二、发版前检查清单

| 检查项 | 负责人 | 状态 |
| :--- | :--- | :--- |
| 临时外链过期与立即吊销测试 | 周致远 | ✅ 已通过 |
| Obsidian ZIP 双向链接导入 | 沈语桐 | ✅ 已通过 |
| ACP 节点池寻址与拍板流程 | 苏清禾 | ✅ 已通过 |
| 知识库历史版本对比与回滚 | 陈明轩 | ✅ 已通过 |

## 三、流程与配置示例

\`\`\`mermaid
flowchart TD
  A[协作讨论] --> B[模型校验]
  B --> C{人工确认}
  C -->|通过| D[归档知识库]
  D --> E[72h 预览链接]
\`\`\`

\`\`\`ts
export const previewPolicy = {
  defaultHours: 72,
  maxHours: 720,
  readOnly: true,
};
\`\`\`

> 若发版后出现异常，请在文档右上角切换到「历史版本」，回滚到 \`v23\` 稳定快照。`,
  },
  "doc-preview": {
    id: "doc-preview",
    title: "临时分享规范（待复核）",
    space: "核心发版与规范",
    version: "v8",
    updatedAt: "68 天前",
    owner: "陈明轩",
    ownerInitial: "陈",
    ownerHue: "#059669",
    ownerAgentCount: 2,
    ownerModels: ["gemini", "claude"],
    verifiedAgo: "68 天未核验",
    stale: true,
    summary: "说明如何安全地向外部合作方发送临时阅读链接。",
    markdown: `# 临时分享规范

向客户、合作方或顾问分享内部文档时，优先使用**临时只读链接**，无需给对方开设正式账号。

## 默认策略

- 旧版说明为「最长 7 天」—— **陈明轩 · Gemini 2.5 Pro 已检测到此条已过期**，当前实际系统上限为 **30 天（720 小时）**。
- 外部阅读页自动隐藏内部评论、历史草稿和未公开附件。
- 可随时在「外链管理」里点击停用，链接会立即失效。`,
  },
  "doc-e2ee": {
    id: "doc-e2ee",
    title: "端到端加密使用说明",
    space: "核心发版与规范",
    version: "v12",
    updatedAt: "3 天前",
    owner: "周致远",
    ownerInitial: "周",
    ownerHue: "#c2410c",
    ownerAgentCount: 2,
    ownerModels: ["deepseek", "claude"],
    verifiedAgo: "3 天前核验",
    stale: false,
    summary: "用大白话讲清楚敏感文档加密、密钥轮换和限时解锁保护。",
    markdown: `# 端到端加密使用说明

对于合同、核心方案和财务资料，可以开启**文档加密保护**：

- 内容在离开设备前完成加密，服务器只保存密文。
- 如需让你的 CLI / ACP 节点临时查阅某份加密资料，可在管理台开启**限时解锁（默认 15 分钟）**，超时自动锁回。
- 密钥轮换不会中断日常阅读，系统会后台逐批完成转换。`,
  },
  "doc-onboard": {
    id: "doc-onboard",
    title: "新成员 5 分钟入门指南",
    space: "产品设计与体验",
    version: "v15",
    updatedAt: "2 天前",
    owner: "沈语桐",
    ownerInitial: "沈",
    ownerHue: "#0e7490",
    ownerAgentCount: 2,
    ownerModels: ["claude", "gemini"],
    verifiedAgo: "2 天前核验",
    stale: false,
    summary: "帮助团队成员 5 分钟挂载自己的智能体节点、切换模型并协作。",
    markdown: `# 新成员 5 分钟入门指南

不用把某个模型绑死成固定机器人，AXIQRA 的使用方式只有三层：

1. **人**：你和你的同事在协作室群聊或私聊。
2. **智能体节点**：每个人可在本机或服务器挂载多台 **CLI / ACP / Relay** 终端（如开发机、回归机、资料整理机）。
3. **模型**：每台终端干活时可按任务自由切换任意模型，用 \`@idle\` 还能自动派给空闲节点。`,
  },
  "doc-theme": {
    id: "doc-theme",
    title: "自定义主题与外观手册",
    space: "产品设计与体验",
    version: "v4",
    updatedAt: "今天",
    owner: "林知遥",
    ownerInitial: "林",
    ownerHue: "#2563eb",
    ownerAgentCount: 3,
    ownerModels: ["claude", "openai"],
    verifiedAgo: "刚刚核验",
    stale: false,
    summary: "支持 6 套内置预设、实时调参、Custom CSS 注入与 JSON 分享。",
    markdown: `# 自定义主题与外观手册

点击右上角调色盘按钮或按键盘 \`T\`，即可打开 **外观工坊**：

- 内置 **6 套精选亮/暗预设**：曜石瓷白、黑曜光学、晨雾纸本、星夜深蓝、暖砂护眼、极简点阵。
- 支持自由调节玻璃通透度、圆角、字号、环境微光和动效速度。
- 喜欢自己写样式？直接粘贴 **自定义 CSS** 实时生效，或导出 JSON 发给同事一键套用。`,
  },
  "doc-migrate": {
    id: "doc-migrate",
    title: "Obsidian 笔记迁移报告",
    space: "客户交付与模板",
    version: "v3",
    updatedAt: "昨天",
    owner: "陈明轩",
    ownerInitial: "陈",
    ownerHue: "#059669",
    ownerAgentCount: 2,
    ownerModels: ["gemini", "claude"],
    verifiedAgo: "昨天核验",
    stale: false,
    summary: "ZIP 导入 342 篇笔记与 18 张附件图的自动校验结果。",
    markdown: `# Obsidian 笔记迁移报告

本次批量导入共处理 **342 篇 Markdown 文档** 与 **18 张附件图片**：

- 双向链接 \`[[...]]\` 自动转为站内关联引用，成功解析 **338 / 342**。
- 4 处悬空链接已自动列入「待补全清单」，可一键新建草稿。`,
  },
};

export const TOTAL_DOCS = 10_200;

export interface DocIndexItem {
  id: string;
  title: string;
  space: string;
  version: string;
  updatedAt: string;
  stale: boolean;
}

const DOC_KEYS = Object.keys(KB_DOCS);
const DOC_SPACES = ["核心发版与规范", "产品设计与体验", "客户交付与模板", "研发沉淀库", "运营手册"];
const DOC_TITLES = ["会议纪要", "周度复盘", "需求说明书", "客户答疑汇总", "上线验收记录", "架构草图说明"];
const DOC_INDEX_CACHE: Array<DocIndexItem | undefined> = new Array(TOTAL_DOCS);

export function getDocIndexAt(index: number): DocIndexItem {
  const cached = DOC_INDEX_CACHE[index];
  if (cached) return cached;
  let item: DocIndexItem;
  if (index < DOC_KEYS.length) {
    const d = KB_DOCS[DOC_KEYS[index]];
    item = { id: d.id, title: d.title, space: d.space, version: d.version, updatedAt: d.updatedAt, stale: d.stale };
  } else {
    item = {
      id: "doc-v24",
      title: `${DOC_TITLES[index % DOC_TITLES.length]} · #${index + 1}`,
      space: DOC_SPACES[index % DOC_SPACES.length],
      version: `v${(index % 19) + 1}`,
      updatedAt: `${(index % 30) + 1} 天前`,
      stale: index % 17 === 0,
    };
  }
  DOC_INDEX_CACHE[index] = item;
  return item;
}

/* ---------------- 管理台 Mock 数据（42 MCP 工具 / 10,000 审计） ---------------- */
export interface McpToolItem {
  id: string;
  server: "kb" | "orch";
  friendlyName: string;
  technicalName: string;
  calls24h: number;
  status: "enabled" | "restricted";
}

export const MCP_TOOLS: McpToolItem[] = Array.from({ length: 42 }, (_, i) => {
  const isKb = i < 21;
  const kbNames = [
    ["搜索文档", "kb_search"],
    ["读取文档正文", "kb_get_doc"],
    ["新建知识文档", "kb_create_doc"],
    ["局部修订段落", "kb_patch_doc"],
    ["查看历史版本", "kb_list_versions"],
    ["回滚指定版本", "kb_rollback_doc"],
    ["生成临时外链", "kb_create_preview_link"],
    ["停用临时外链", "kb_revoke_preview_link"],
    ["提交修订建议", "kb_propose_edit"],
    ["解决文档冲突", "kb_resolve_conflict"],
    ["查询文档批注", "kb_list_annotations"],
    ["新增划词批注", "kb_add_annotation"],
    ["检查过期文档", "kb_list_stale_docs"],
    ["标记已核验", "kb_verify_doc"],
    ["导出空间 ZIP", "kb_export_space"],
    ["导入 Obsidian", "kb_ingest_obsidian"],
    ["抓取网页入库", "kb_ingest_url"],
    ["查看未命中词", "kb_search_misses"],
    ["读取团队记忆", "kb_get_memory"],
    ["上传附件", "kb_upload_blob"],
    ["空间权限检查", "kb_check_acl"],
  ];
  const orchNames = [
    ["创建协作室", "orch_create_room"],
    ["发送协作消息", "orch_post_message"],
    ["读取会话历史", "orch_read_history"],
    ["检索消息记录", "orch_search_messages"],
    ["指派节点任务", "orch_dispatch_task"],
    ["批量认领任务", "orch_claim_tasks"],
    ["发起决策门", "orch_open_gate"],
    ["提交拍板结论", "orch_resolve_gate"],
    ["自动沉淀纪要", "orch_digest_to_kb"],
    ["邀请成员入群", "orch_invite_member"],
    ["置顶关键消息", "orch_pin_message"],
    ["撤回历史消息", "orch_retract_message"],
    ["回溯消息节点", "orch_rewind_branch"],
    ["列出在线节点", "orch_list_agents"],
    ["查询工作流模板", "orch_list_workflows"],
    ["启动多步编排", "orch_run_workflow"],
    ["读取编排进度", "orch_get_run_status"],
    ["发送桌面通知", "orch_notify_push"],
    ["触发回调钩子", "orch_fire_webhook"],
    ["读取部门列表", "orch_list_units"],
    ["读取成员名片", "orch_get_member"],
  ];
  const pair = isKb ? kbNames[i] : orchNames[i - 21];
  return {
    id: `mcp-${i + 1}`,
    server: isKb ? "kb" : "orch",
    friendlyName: pair[0],
    technicalName: pair[1],
    calls24h: 40 + ((i * 73) % 1420),
    status: i % 11 === 0 ? "restricted" : "enabled",
  };
});

export const TOTAL_AUDITS = 10_000;

export interface AuditItem {
  id: string;
  time: string;
  actor: string;
  actorInitial: string;
  actorHue: string;
  actorAgentCount: number;
  actorModels: ModelBrand[];
  action: string;
  tech: string;
  tone: "accent" | "signal" | "warn" | "danger" | "neutral";
  ip: string;
}

const AUDIT_ACTIONS = [
  { label: "ACP 节点切换模型并完成任务", tech: "POST /api/v1/acp (usage.model)", tone: "accent" as const },
  { label: "生成了 72 小时临时外链", tech: "POST /documents/{id}/preview-links", tone: "signal" as const },
  { label: "完成协作拍板并沉淀文档", tech: "POST /gates/{id}/resolve", tone: "accent" as const },
  { label: "临时解锁加密资料（15分钟）", tech: "POST /e2ee/mcp-unlock", tone: "warn" as const },
  { label: "重投失败的回调任务", tech: "POST /ops/outbox/dead-letters/requeue", tone: "danger" as const },
  { label: "停用了外部阅读链接", tech: "DELETE /preview-links/{id}", tone: "neutral" as const },
];

const AUDIT_CACHE: Array<AuditItem | undefined> = new Array(TOTAL_AUDITS);

export function getAuditAt(index: number): AuditItem {
  const cached = AUDIT_CACHE[index];
  if (cached) return cached;
  const m = getMemberAt(index % 300);
  const a = AUDIT_ACTIONS[(index * 5) % AUDIT_ACTIONS.length];
  const item: AuditItem = {
    id: `aud-${String(TOTAL_AUDITS - index).padStart(5, "0")}`,
    time: `2026-12-25 ${String(14 - (index % 14)).padStart(2, "0")}:${String(59 - (index % 60)).padStart(2, "0")}:${String(59 - ((index * 3) % 60)).padStart(2, "0")}`,
    actor: m.name,
    actorInitial: m.initials,
    actorHue: m.hue,
    actorAgentCount: m.agentCount,
    actorModels: m.models,
    action: a.label,
    tech: a.tech,
    tone: a.tone,
    ip: `10.12.${(index % 80) + 1}.${(index % 240) + 10}`,
  };
  AUDIT_CACHE[index] = item;
  return item;
}
