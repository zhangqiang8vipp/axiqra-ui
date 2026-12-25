import { useDeferredValue, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence, motion } from "motion/react";
import {
  AtSign,
  Bell,
  BookOpen,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Columns2,
  Copy,
  Crown,
  ExternalLink,
  FileDiff,
  Info,
  MessageSquarePlus,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  Play,
  Rows3,
  Search,
  Send,
  Settings2,
  Shield,
  Sparkles,
  Terminal,
  Trash2,
  UserPlus,
  Users,
  Workflow,
  X,
} from "lucide-react";
import {
  AGENT_INSTANCES,
  CURRENT_USER_ID,
  INITIAL_MESSAGES,
  MODEL_CATALOG,
  STREAM_DEMO_SCRIPT,
  TOTAL_CONVERSATIONS,
  TOTAL_MEMBERS,
  getConversationAt,
  getMemberAt,
  getModelOption,
  type AgentInstance,
  type ChatMessage,
  type ConvKind,
  type DiffFile,
  type MentionEntity,
  type ModelBrand,
} from "@/data/mockData";
import { AgentIcon, MemberWithAgentsAvatar, ProtocolTag } from "@/components/AgentAvatar";
import { MentionChip, MentionPicker } from "@/components/chat/MentionSystem";
import { getNodeRibbon } from "@/components/canvas/agentBrandTheme";
import { Markdown } from "@/components/Markdown";
import { ModelSelect, Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { CanvasPage } from "@/pages/CanvasPage";
import { MultiFileDiff } from "@pierre/diffs/react";
import { useTheme } from "@/lib/theme";
import { cn, copyToClipboard, formatCount } from "@/lib/utils";

interface ChangedFileSpec {
  path: string;
  add: number;
  del: number;
  summary: string;
  kbLink?: string;
  oldContents: string;
  newContents: string;
  previewLines: Array<{ type: "add" | "del" | "ctx"; text: string }>;
}

const CHANGED_FILES: ChangedFileSpec[] = [
  {
    path: "preview/banner.tsx",
    add: 5,
    del: 3,
    summary: "把技术术语 TTL 替换为可读本地过期日期，并补充只读隔离与警示样式。",
    oldContents: `export function PreviewBanner({ expiresAt, onRevoke }: Props) {\n  const label = \`TTL=\${formatHours(expiresAt)}h (read-only token)\`;\n  const hint = 'Public endpoint cache bypass enabled';\n  return (\n    <div className="banner">{label} · {hint}</div>\n  );\n}`,
    newContents: `export function PreviewBanner({ expiresAt, onRevoke }: Props) {\n  const label = \`临时只读链接 · 将于 \${formatLocalDate(expiresAt)} 自动失效\`;\n  const hint = '对方无需登录即可阅读正文，内部讨论与草稿版本已自动隐藏';\n  const badgeTone = isExpiringSoon(expiresAt) ? 'warn' : 'signal';\n  return (\n    <NoticeBar tone={badgeTone} title={label} description={hint} />\n  );\n}`,
    previewLines: [
      { type: "del", text: "const label = `TTL=${formatHours(expiresAt)}h`;" },
      { type: "add", text: "const label = `临时只读链接 · 将于 ${formatLocalDate(expiresAt)} 自动失效`;" },
      { type: "add", text: "const badgeTone = isExpiringSoon(expiresAt) ? 'warn' : 'signal';" },
    ],
  },
  {
    path: "docs/发版手册 v24.md",
    add: 18,
    del: 2,
    summary: "同步修正临时外链默认有效期（7天 → 72小时），补充上限 720 小时与立即停用说明。",
    kbLink: "/app/kb",
    oldContents: `# 发版手册 v23\n\n## 临时分享规则\n- 默认有效期：7 天\n- 访问限制：只读`,
    newContents: `# 发版手册 v24\n\n## 临时分享规则\n- 默认有效期：72 小时（最长 720 小时 / 30 天）\n- 撤回方式：即时停用，立即失效\n- 隔离边界：隐藏内部批注、草稿版本与历史讨论`,
    previewLines: [
      { type: "del", text: "- 默认有效期：7 天" },
      { type: "add", text: "- 默认有效期：72 小时（最长 720 小时 / 30 天）" },
      { type: "add", text: "- 撤回方式：即时停用，立即失效" },
    ],
  },
];

type FilterKind = "all" | ConvKind | "unread";

const AGENT_HANDLE_SUFFIXES = ["dev", "kb", "runner", "review", "docs"];

function getAgentHandleForMember(memberId: string, name: string, slot: number): string {
  if (memberId === CURRENT_USER_ID) {
    return ["lin-dev", "lin-runner", "lin-kb"][slot] ?? `lin-agent-${slot + 1}`;
  }
  const slug =
    memberId === "m-002"
      ? "chen"
      : memberId === "m-003"
        ? "su"
        : memberId === "m-004"
          ? "zhou"
          : memberId === "m-005"
            ? "shen"
            : memberId === "m-006"
              ? "lu"
              : memberId.replace("m-", "u");
  const suffix = AGENT_HANDLE_SUFFIXES[slot % AGENT_HANDLE_SUFFIXES.length];
  return `@${slug}-${suffix}`;
}

export function ChatPage() {
  const { toast } = useTheme();
  const [filter, setFilter] = useState<FilterKind>("all");
  const [search, setSearch] = useState("");
  const [activeConvId, setActiveConvId] = useState("c-001");
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [msgSearch, setMsgSearch] = useState("");
  const [instances, setInstances] = useState<AgentInstance[]>(AGENT_INSTANCES);
  const [draft, setDraft] = useState("");
  const [composerModelId, setComposerModelId] = useState<string>("auto");
  const [mentionOpen, setMentionOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState<"members" | "manage" | "files">("members");
  const [viewMode, setViewMode] = useState<"chat" | "canvas">("chat");
  const [expandedFile, setExpandedFile] = useState<string | null>("preview/banner.tsx");
  const [diffModalFile, setDiffModalFile] = useState<ChangedFileSpec | null>(null);
  const [diffModalMode, setDiffModalMode] = useState<"unified" | "split">("unified");
  const [memberSearch, setMemberSearch] = useState("");
  const [memberFilter, setMemberFilter] = useState<"all" | "human" | "agent" | "mine">("all");
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [selectedMentions, setSelectedMentions] = useState<MentionEntity[]>([]);
  const [dmTarget, setDmTarget] = useState<MentionEntity | null>(null);
  const [dmReplies, setDmReplies] = useState<Record<string, ChatMessage[]>>({});
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // 标准群聊管理状态（对齐群信息 / 审批 / 通知 / 置顶 / 节点策略）
  const [roomName, setRoomName] = useState("发版前双内核联调室");
  const [roomNotice, setRoomNotice] = useState("本轮聚焦临时外链 72h 过期提示文案与验收，拍板后自动沉淀进《发版手册 v24》。");
  const [notifyMode, setNotifyMode] = useState("mentions");
  const [autoPool, setAutoPool] = useState(true);
  const [allowGuestNodes, setAllowGuestNodes] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<string[]>(["msg-2"]);
  const [joinRequests, setJoinRequests] = useState([
    { id: "jr-1", name: "顾云舟", note: "外部顾问，申请查看本次发版验收进度", done: false },
  ]);

  const deferredSearch = useDeferredValue(search);
  const deferredMemberSearch = useDeferredValue(memberSearch);

  const convIndices = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (filter === "all" && !q) return null;
    const list: number[] = [];
    for (let i = 0; i < TOTAL_CONVERSATIONS; i++) {
      const c = getConversationAt(i);
      if (filter === "unread" && c.unread === 0) continue;
      if ((filter === "room" || filter === "group" || filter === "dm") && c.kind !== filter) continue;
      if (q && !c.title.toLowerCase().includes(q) && !c.preview.toLowerCase().includes(q)) continue;
      list.push(i);
    }
    return list;
  }, [deferredSearch, filter]);
  const convCount = convIndices ? convIndices.length : TOTAL_CONVERSATIONS;

  const activeConv = useMemo(() => {
    for (let i = 0; i < 60; i++) {
      const c = getConversationAt(i);
      if (c.id === activeConvId) return c;
    }
    return getConversationAt(0);
  }, [activeConvId]);

  const dmKey = dmTarget
    ? `${dmTarget.ownerId}:${dmTarget.agentHandle ?? "human"}:${dmTarget.modelId ?? "default"}`
    : null;

  const visibleMessages = useMemo(() => {
    if (dmTarget && dmKey) {
      const seeded: ChatMessage[] = [
        {
          id: `dm-seed-${dmKey}`,
          senderType: dmTarget.agentHandle ? "agent" : "human",
          senderName: dmTarget.ownerName,
          senderInitial: dmTarget.ownerInitial,
          senderHue: dmTarget.ownerHue,
          ownerModels: dmTarget.modelBrand ? [dmTarget.modelBrand] : undefined,
          agentHandle: dmTarget.agentHandle?.replace(/^@/, ""),
          modelId: dmTarget.modelId,
          time: "刚刚",
          markdown: dmTarget.agentHandle
            ? `已进入 **${dmTarget.ownerName} · ${dmTarget.agentHandle}${dmTarget.modelLabel ? ` · ${dmTarget.modelLabel}` : ""}** 专属私聊窗口，可直接沟通或下发指令。`
            : `已进入与 **${dmTarget.ownerName}** 的私聊窗口。`,
        },
      ];
      return [...seeded, ...(dmReplies[dmKey] ?? [])];
    }

    const base: ChatMessage[] =
      activeConvId === "c-001"
        ? messages
        : [
            {
              id: `ctx-${activeConv.id}`,
              senderType: activeConv.kind === "dm" ? "human" : "agent",
              senderName: activeConv.ownerName,
              senderInitial: activeConv.ownerInitial,
              senderHue: activeConv.ownerHue,
              ownerModels: activeConv.models,
              modelId:
                activeConv.models[0] === "openai"
                  ? "gpt-5-codex"
                  : activeConv.models[0] === "gemini"
                    ? "gemini-25-pro"
                    : activeConv.models[0] === "deepseek"
                      ? "deepseek-r1"
                      : "claude-opus",
              time: activeConv.time,
              markdown: activeConv.preview,
            },
          ];
    const q = msgSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (m) => m.markdown.toLowerCase().includes(q) || m.senderName.toLowerCase().includes(q),
    );
  }, [activeConv, activeConvId, dmKey, dmReplies, dmTarget, messages, msgSearch]);

  // 右侧 10,500 成员 / 智能体档案虚拟列表（零分配快速路径 + deferredSearch 不卡顿）
  const filteredRoomMembers = useMemo(() => {
    const q = deferredMemberSearch.trim().toLowerCase();
    if (!q && (memberFilter === "all" || memberFilter === "human")) return null;
    const list: number[] = [];
    for (let i = 0; i < TOTAL_MEMBERS; i++) {
      const m = getMemberAt(i);
      if (memberFilter === "mine" && m.id !== CURRENT_USER_ID) continue;
      if (q && !m.name.toLowerCase().includes(q) && !m.dept.toLowerCase().includes(q)) continue;
      list.push(i);
    }
    return list;
  }, [deferredMemberSearch, memberFilter]);
  const roomMemberCount = filteredRoomMembers ? filteredRoomMembers.length : TOTAL_MEMBERS;

  // 智能体视角（member_type = 'agent'）：一个人可拥有多个 agent_profiles，每个智能体可使用多个模型
  const filteredAgentEntries = useMemo(() => {
    if (memberFilter !== "agent") return [];
    const q = deferredMemberSearch.trim().toLowerCase();
    const entries: Array<{ memberIdx: number; slot: number; handle: string }> = [];
    for (let i = 0; i < TOTAL_MEMBERS && entries.length < 15000; i++) {
      const m = getMemberAt(i);
      const count = m.id === CURRENT_USER_ID ? instances.filter((n) => n.ownerId === CURRENT_USER_ID).length : Math.min(3, m.agentCount);
      for (let s = 0; s < count; s++) {
        const rawHandle = getAgentHandleForMember(m.id, m.name, s);
        const handle = rawHandle.startsWith("@") ? rawHandle : `@${rawHandle}`;
        if (q && !handle.toLowerCase().includes(q) && !m.name.toLowerCase().includes(q)) continue;
        entries.push({ memberIdx: i, slot: s, handle });
      }
    }
    return entries;
  }, [deferredMemberSearch, instances, memberFilter]);

  const isAgentView = memberFilter === "agent";
  const memberListRef = useRef<HTMLDivElement>(null);
  const memberVirtualizer = useVirtualizer({
    count: isAgentView ? filteredAgentEntries.length : roomMemberCount,
    getScrollElement: () => memberListRef.current,
    estimateSize: (index) => {
      if (isAgentView) return 44;
      const mIdx = filteredRoomMembers ? filteredRoomMembers[index] : index;
      const m = getMemberAt(mIdx);
      if (m.id === expandedMemberId && memberFilter !== "human") {
        const nodeCount =
          m.id === CURRENT_USER_ID
            ? instances.filter((n) => n.ownerId === CURRENT_USER_ID).length
            : Math.min(3, m.agentCount);
        return 44 + nodeCount * 30 + 6;
      }
      return 44;
    },
    overscan: 6,
  });

  const listParentRef = useRef<HTMLDivElement>(null);
  const rowVirtualizer = useVirtualizer({
    count: convCount,
    getScrollElement: () => listParentRef.current,
    estimateSize: () => 74,
    overscan: 6,
  });

  const scrollToBottom = () => {
    window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 30);
  };

  const handleSwitchInstanceModel = (instanceId: string, modelId: string) => {
    const node = instances.find((i) => i.id === instanceId);
    if (!node) return;
    if (node.ownerId !== CURRENT_USER_ID) {
      toast(`仅「${node.ownerName}」本人可切换该节点的模型`);
      return;
    }
    setInstances((prev) => prev.map((it) => (it.id === instanceId ? { ...it, currentModelId: modelId } : it)));
    setMessages((prev) => prev.map((m) => (m.agentInstanceId === instanceId ? { ...m, modelId } : m)));
    const model = getModelOption(modelId);
    toast(`已将你的「${node.displayName}」切换至 ${model.label}`);
  };

  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      toast(prev.includes(id) ? "已取消置顶" : "已置顶到群管理面板");
      return next;
    });
  };

  const handleAddMention = (mention: MentionEntity) => {
    // 清除输入框末尾触发的 @ 及紧跟的残余查询词，彻底杜绝「@ @林知遥」重复
    setDraft((prev) => prev.replace(/@[^\s@]*$/, "").trimEnd());
    setSelectedMentions((prev) => {
      const exists = prev.some(
        (m) =>
          m.special === mention.special &&
          m.ownerId === mention.ownerId &&
          m.agentHandle === mention.agentHandle &&
          m.modelId === mention.modelId,
      );
      return exists ? prev : [...prev, mention];
    });
    setMentionOpen(false);
  };

  const handleOpenMentionDm = (mention: MentionEntity) => {
    if (mention.special) {
      toast(mention.special === "idle" ? "正在调度空闲节点池" : "已高亮全员提及");
      return;
    }
    setDmTarget(mention);
    setViewMode("chat");
  };

  const handleSend = () => {
    const text = draft.trim();
    if (!text && selectedMentions.length === 0) return;

    const mentionsSnapshot = [...selectedMentions];
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderType: "human",
      senderName: "林知遥",
      senderInitial: "林",
      senderHue: "#2563eb",
      ownerAgentCount: 3,
      ownerModels: ["claude", "openai", "gemini"],
      mentions: mentionsSnapshot.length > 0 ? mentionsSnapshot : undefined,
      time: "刚刚",
      markdown: text || "请查收并协助处理。",
    };

    setDraft("");
    setSelectedMentions([]);
    setMentionOpen(false);

    if (dmTarget && dmKey) {
      setDmReplies((prev) => ({ ...prev, [dmKey]: [...(prev[dmKey] ?? []), msg] }));
      scrollToBottom();
      window.setTimeout(() => {
        const replyMsg: ChatMessage = {
          id: `dm-reply-${Date.now()}`,
          senderType: dmTarget.agentHandle ? "agent" : "human",
          senderName: dmTarget.ownerName,
          senderInitial: dmTarget.ownerInitial,
          senderHue: dmTarget.ownerHue,
          agentHandle: dmTarget.agentHandle?.replace(/^@/, ""),
          modelId: dmTarget.modelId,
          time: "刚刚",
          markdown: `已收到：「${msg.markdown}」。将在当前私聊上下文中直接跟进。`,
        };
        setDmReplies((prev) => ({ ...prev, [dmKey]: [...(prev[dmKey] ?? []), replyMsg] }));
        scrollToBottom();
      }, 420);
      return;
    }

    setMessages((prev) => [...prev, msg]);
    scrollToBottom();

    const firstTarget = mentionsSnapshot.find((m) => !m.special);
    const targetNode = instances[0];
    const pickedModelId =
      firstTarget?.modelId ??
      (composerModelId === "auto" ? targetNode.currentModelId : composerModelId);
    const pickedModel = getModelOption(pickedModelId);
    const replyOwnerName = firstTarget?.ownerName ?? targetNode.ownerName;
    const replyOwnerInitial = firstTarget?.ownerInitial ?? targetNode.ownerInitial;
    const replyOwnerHue = firstTarget?.ownerHue ?? targetNode.ownerHue;
    const isReplySelf = replyOwnerName === "林知遥";

    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-reply-${Date.now()}`,
          senderType: "agent",
          senderName: replyOwnerName,
          senderInitial: replyOwnerInitial,
          senderHue: replyOwnerHue,
          agentInstanceId: isReplySelf ? targetNode.id : undefined,
          agentHandle: firstTarget?.agentHandle?.replace(/^@/, "") ?? targetNode.handle,
          agentDisplayName: targetNode.displayName,
          runtime: targetNode.runtime,
          protocol: targetNode.protocol,
          worktree: targetNode.worktree,
          modelId: pickedModelId,
          supportedModelIds: isReplySelf ? targetNode.supportedModelIds : undefined,
          time: "刚刚",
          thinking: {
            duration: "0.9s",
            content: `已收到消息，当前使用模型：${pickedModel.label}${isReplySelf ? "（本人可随时切换）" : "（他人固定模型，仅展示不可改）"}。`,
          },
          markdown: `已收到：「${msg.markdown}」\n\n本次由 **${replyOwnerName}${firstTarget?.agentHandle ? ` · ${firstTarget.agentHandle}` : ""} · ${pickedModel.label}** 回复。`,
        },
      ]);
      scrollToBottom();
    }, 480);
  };

  const handleStreamDemo = () => {
    if (streamingMsgId) return;
    const id = `stream-${Date.now()}`;
    setStreamingMsgId(id);
    const runnerNode = instances.find((i) => i.handle === STREAM_DEMO_SCRIPT.agentHandle) ?? instances[1];
    const activeModelId = composerModelId === "auto" ? runnerNode.currentModelId : composerModelId;

    setMessages((prev) => [
      ...prev,
      {
        id,
        senderType: "agent",
        senderName: STREAM_DEMO_SCRIPT.senderName,
        senderInitial: STREAM_DEMO_SCRIPT.senderInitial,
        senderHue: STREAM_DEMO_SCRIPT.senderHue,
        agentInstanceId: runnerNode.id,
        agentHandle: runnerNode.handle,
        agentDisplayName: runnerNode.displayName,
        runtime: runnerNode.runtime,
        protocol: runnerNode.protocol,
        worktree: runnerNode.worktree,
        modelId: activeModelId,
        supportedModelIds: runnerNode.supportedModelIds,
        time: "执行中…",
        thinking: { duration: "流式", content: STREAM_DEMO_SCRIPT.thinking },
        markdown: "",
      },
    ]);
    scrollToBottom();

    window.setTimeout(() => {
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, commands: [STREAM_DEMO_SCRIPT.command] } : m)),
      );
      scrollToBottom();
    }, 550);

    let chunkIdx = 0;
    const timer = window.setInterval(() => {
      chunkIdx += 1;
      const md = STREAM_DEMO_SCRIPT.markdownChunks.slice(0, chunkIdx).join("");
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, markdown: md } : m)));
      scrollToBottom();
      if (chunkIdx >= STREAM_DEMO_SCRIPT.markdownChunks.length) {
        window.clearInterval(timer);
        setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, time: "刚刚" } : m)));
        setStreamingMsgId(null);
        toast("已完成流式输出");
      }
    }, 420);
  };

  const handleResolveDecision = (msgId: string, optionLabel: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.decision
          ? { ...m, decision: { ...m.decision, resolved: optionLabel } }
          : m,
      ),
    );
    toast(`已拍板：${optionLabel}`);
  };

  const kindBadge: Record<ConvKind, string> = {
    room: "协作室",
    group: "群聊",
    dm: "私聊",
  };

  const headerTitle = activeConvId === "c-001" ? roomName : activeConv.title;

  return (
    <div className="flex h-full w-full min-h-0 overflow-hidden">
      {/* 左列：可平滑折叠的 12,480 虚拟滚动会话列表 */}
      <AnimatePresence initial={false}>
        {leftOpen && (
          <motion.aside
            key="chat-left-rail"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 306, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            className="flex shrink-0 flex-col overflow-hidden border-r bg-[var(--bg-surface)]"
          >
        <div className="border-b p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-[15px] font-bold leading-tight">消息</h1>
              <p className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                {formatCount(convCount)} 会话
              </p>
            </div>
            <button
              onClick={() => toast("演示模式：已打开新建协作室草稿")}
              className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] text-[var(--ink-2)] hover:text-[var(--accent)]"
              title="新建协作室"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-subtle)]/70 px-2.5 py-1.5 focus-within:border-[var(--accent)] focus-within:bg-[var(--bg-elevated)]">
            <Search className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜会话名、摘要或成员…"
              className="w-full bg-transparent text-[12.5px] outline-none placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {[
              { id: "all" as const, label: "全部" },
              { id: "room" as const, label: "协作室" },
              { id: "group" as const, label: "群聊" },
              { id: "dm" as const, label: "私聊" },
              { id: "unread" as const, label: "未读" },
            ].map((chip) => {
              const active = filter === chip.id;
              return (
                <button
                  key={chip.id}
                  onClick={() => setFilter(chip.id)}
                  className={cn(
                    "relative rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                    active ? "text-[var(--bg-canvas)]" : "text-[var(--ink-2)] hover:text-[var(--ink)]",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="chat-filter-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[var(--ink)]"
                    />
                  )}
                  {!active && <span className="absolute inset-0 rounded-full bg-[var(--bg-subtle)]" />}
                  <span className="relative z-[1]">{chip.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div ref={listParentRef} className="flex-1 overflow-y-auto px-1.5 py-1.5">
          <div style={{ height: `${rowVirtualizer.getTotalSize()}px`, position: "relative", width: "100%" }}>
            {rowVirtualizer.getVirtualItems().map((vRow) => {
              const realIdx = convIndices ? convIndices[vRow.index] : vRow.index;
              const item = getConversationAt(realIdx);
              const active = item.id === activeConvId;
              return (
                <div
                  key={item.id}
                  style={{ position: "absolute", top: 0, left: 0, width: "100%", transform: `translateY(${vRow.start}px)` }}
                >
                  <button
                    onClick={() => {
                      setActiveConvId(item.id);
                      setDmTarget(null);
                    }}
                    className={cn(
                      "flex h-[70px] w-full items-center gap-3.5 rounded-[var(--radius-sm)] px-2.5 text-left transition-colors",
                      active ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--bg-subtle)]/70",
                    )}
                  >
                    <MemberWithAgentsAvatar
                      initials={item.ownerInitial}
                      hue={item.ownerHue}
                      modelBrand={item.models[0]}
                      size={38}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={cn("truncate text-[13px] font-semibold", active && "text-[var(--accent-ink)]")}>
                          {item.id === "c-001" ? roomName : item.title}
                        </span>
                        <span className="shrink-0 text-[10.5px] text-[var(--ink-muted)] tabular-nums">{item.time}</span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-[11.5px] text-[var(--ink-muted)]">{item.preview}</span>
                        {item.unread > 0 && (
                          <span className="shrink-0 rounded-full bg-[var(--accent)] px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                            {item.unread}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.2 text-[9.5px] font-medium text-[var(--ink-muted)]">
                          {kindBadge[item.kind]}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-[var(--ink-muted)] tabular-nums">
                          <Bot className="h-3 w-3" />
                          {item.agentNodeCount}
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* 中列：对话流与 Streamdown 渲染 */}
      <section className="flex flex-1 min-w-0 flex-col bg-[var(--bg-canvas)]">
        <div className="flex h-[58px] shrink-0 items-center justify-between gap-3 border-b bg-[var(--bg-surface)] px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
              title={leftOpen ? "收起会话列表" : "展开会话列表"}
            >
              {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </button>
            <MemberWithAgentsAvatar
              initials={activeConv.ownerInitial}
              hue={activeConv.ownerHue}
              modelBrand={activeConv.models[0]}
              size={34}
              online
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[14.5px] font-bold">{headerTitle}</h2>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--ink-2)]">
                  {kindBadge[activeConv.kind]}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                <span>{activeConv.ownerName}</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Bot className="h-3 w-3" />
                  {activeConv.agentNodeCount}
                </span>
                {activeConv.kbLinked && (
                  <>
                    <span>·</span>
                    <span className="truncate">{activeConv.kbLinked}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* 对话 | 协作图 丝滑切换 */}
            <div className="flex items-center rounded-[var(--radius-sm)] border bg-[var(--bg-subtle)]/70 p-0.5">
              {[
                { id: "chat" as const, label: "对话", icon: MessageSquareText },
                { id: "canvas" as const, label: "协作图", icon: Workflow },
              ].map((m) => {
                const Icon = m.icon;
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setViewMode(m.id)}
                    className={cn(
                      "relative flex items-center gap-1 rounded px-2.5 py-1 text-[11.5px] font-semibold transition-colors",
                      active ? "text-[var(--ink)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="chat-view-pill"
                        transition={{ type: "spring", stiffness: 440, damping: 34 }}
                        className="absolute inset-0 rounded bg-[var(--bg-surface)] shadow-xs"
                      />
                    )}
                    <Icon className="relative z-[1] h-3.5 w-3.5" />
                    <span className="relative z-[1] hidden sm:inline">{m.label}</span>
                  </button>
                );
              })}
            </div>

            {viewMode === "chat" && (
              <button
                onClick={handleStreamDemo}
                disabled={Boolean(streamingMsgId)}
                className="flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] px-3 py-1.5 text-[12px] font-semibold text-[var(--ink-on-accent)] hover:opacity-92 disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {streamingMsgId ? "执行中…" : "运行演示"}
              </button>
            )}
            <button
              onClick={() => toast("已加入《发版手册 v24》归档队列")}
              className="hidden 2xl:flex items-center gap-1 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--signal)]" />
              沉淀文档
            </button>
            <button
              onClick={() => setInspectorOpen((v) => !v)}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border transition-colors",
                inspectorOpen
                  ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                  : "bg-[var(--bg-elevated)] text-[var(--ink-2)]",
              )}
              title="切换右侧抽屉"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 嵌入协作图 / 对话流 丝滑切换 */}
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === "canvas" ? (
            <motion.div
              key="canvas-embed"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex flex-1 min-h-0 flex-col"
            >
              <CanvasPage embedded />
            </motion.div>
          ) : (
            <motion.div
              key="chat-stream"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex flex-1 min-h-0 flex-col"
            >
              {/* 极简一行编排状态条 / 当前 @ 实体私聊上下文条 */}
              {dmTarget ? (
                <div className="flex shrink-0 items-center justify-between gap-2 border-b bg-[var(--accent-soft)]/55 px-4 py-1.5 text-[11.5px] sm:px-5">
                  <div className="flex items-center gap-2 min-w-0 truncate">
                    <span className="shrink-0 font-semibold text-[var(--accent-ink)]">专属私聊</span>
                    <MentionChip mention={dmTarget} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDmTarget(null)}
                    className="shrink-0 rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
                  >
                    返回群聊
                  </button>
                </div>
              ) : activeConvId === "c-001" ? (
                <button
                  type="button"
                  onClick={() => setViewMode("canvas")}
                  className="flex shrink-0 items-center justify-between gap-2 border-b bg-[var(--bg-surface)]/75 px-4 py-1.5 text-left text-[11.5px] transition-colors hover:bg-[var(--bg-subtle)]/60 sm:px-5"
                >
                  <div className="flex items-center gap-2 min-w-0 truncate">
                    <Workflow className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                    <span className="font-semibold text-[var(--ink-2)] shrink-0">自动编排进行中</span>
                    <span className="truncate font-mono text-[10.5px] text-[var(--ink-muted)]">
                      触发 ✓ → 改文案 ✓ → 回归评审 ● → 确认门
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-[var(--accent-ink)]">
                    打开协作图 →
                  </span>
                </button>
              ) : null}

              {/* 会话内检索命中条 */}
              {msgSearch.trim() && (
                <div className="flex items-center justify-between border-b bg-[var(--accent-soft)] px-5 py-1.5 text-[12px] text-[var(--accent-ink)]">
                  <span>正在筛选「{msgSearch}」· 命中 {visibleMessages.length} 条消息</span>
                  <button onClick={() => setMsgSearch("")} className="font-medium hover:underline">清除筛选</button>
                </div>
              )}

              {/* 消息流 */}
              <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                <div className="mx-auto max-w-[1080px] space-y-4">
                  {visibleMessages.map((msg) => (
                    <MessageBubble
                      key={msg.id}
                      msg={msg}
                      streaming={streamingMsgId === msg.id}
                      pinned={pinnedIds.includes(msg.id)}
                      onTogglePin={() => togglePin(msg.id)}
                      onSwitchModel={(modelId) => {
                        if (msg.agentInstanceId) handleSwitchInstanceModel(msg.agentInstanceId, modelId);
                      }}
                      onResolveDecision={(opt) => handleResolveDecision(msg.id, opt)}
                      onClickMention={handleOpenMentionDm}
                    />
                  ))}
                  <div ref={endRef} />
                </div>
              </div>

              {/* 输入区 */}
              <div className="relative shrink-0 border-t bg-[var(--bg-surface)] px-4 py-3 sm:px-6">
          <div className="relative mx-auto max-w-[1080px]">
            <AnimatePresence>
              {mentionOpen && (
                <MentionPicker
                  onSelect={handleAddMention}
                  onClose={() => setMentionOpen(false)}
                />
              )}
            </AnimatePresence>

            <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border bg-[var(--bg-elevated)] p-2.5 focus-within:border-[var(--accent)]">
              {/* 已选整体 @ 胶囊（人 · 智能体 · 模型 不可拆分，点 × 整块移除） */}
              {selectedMentions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--line)]/60 pb-2">
                  {selectedMentions.map((m) => (
                    <MentionChip
                      key={m.id}
                      mention={m}
                      removable
                      onRemove={() =>
                        setSelectedMentions((prev) => prev.filter((x) => x.id !== m.id))
                      }
                    />
                  ))}
                </div>
              )}

              <textarea
                value={draft}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft(val);
                  if (val.endsWith("@")) setMentionOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" && draft === "" && selectedMentions.length > 0) {
                    setSelectedMentions((prev) => prev.slice(0, -1));
                    return;
                  }
                  if (e.key === "Escape" && mentionOpen) {
                    setMentionOpen(false);
                    return;
                  }
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                rows={2}
                placeholder="输入消息，Enter 发送；输入 @ 可整体选择「人 · 智能体 · 模型」"
                className="w-full resize-none bg-transparent text-[13.5px] outline-none placeholder:text-[var(--ink-muted)]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setMentionOpen((v) => !v)}
                    className="flex h-[28px] items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--bg-subtle)] px-2.5 text-[11.5px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
                  >
                    <AtSign className="h-3.5 w-3.5" />
                    提及
                  </button>

                  <ModelSelect
                    value={composerModelId}
                    modelIds={MODEL_CATALOG.map((m) => m.id)}
                    includeAuto
                    onChange={setComposerModelId}
                    size="sm"
                    className="h-[28px] min-w-[148px]"
                    ariaLabel="选择本轮模型"
                  />
                </div>

                <button
                  onClick={handleSend}
                  disabled={!draft.trim() && selectedMentions.length === 0}
                  className="flex items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--ink-on-accent)] hover:opacity-92 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                  发送
                </button>
              </div>
            </div>
          </div>
        </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 可平滑折叠的右侧抽屉 */}
      <AnimatePresence initial={false}>
        {inspectorOpen && (
          <motion.aside
            key="chat-right-inspector"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 318, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            className="hidden xl:flex shrink-0 flex-col overflow-hidden border-l bg-[var(--bg-surface)]"
          >
          <div className="flex border-b p-1.5 gap-1">
            {[
              { id: "members" as const, label: "成员", icon: Users },
              { id: "manage" as const, label: "设置", icon: Settings2 },
              { id: "files" as const, label: "文件", icon: FileDiff },
            ].map((t) => {
              const Icon = t.icon;
              const active = inspectorTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setInspectorTab(t.id)}
                  className={cn(
                    "relative flex flex-1 items-center justify-center gap-1 rounded-md py-1.5 text-[11.5px] font-medium transition-colors",
                    active ? "text-[var(--accent-ink)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="chat-inspector-tab"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-[var(--accent-soft)]"
                    />
                  )}
                  <Icon className="relative z-[1] h-3.5 w-3.5" />
                  <span className="relative z-[1]">{t.label}</span>
                </button>
              );
            })}
          </div>

          {inspectorTab === "members" ? (
            <div className="flex flex-1 min-h-0 flex-col">
              {/* 顶部固定搜索 + 筛选 + 邀请（应对 10,000+ 成员与多智能体） */}
              <div className="shrink-0 space-y-2 border-b p-2.5">
                <div className="flex gap-1.5">
                  <div className="flex flex-1 items-center gap-1.5 rounded-[var(--radius-sm)] border bg-[var(--bg-subtle)]/70 px-2 py-1 focus-within:border-[var(--accent)] focus-within:bg-[var(--bg-elevated)]">
                    <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                    <input
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder={isAgentView ? "搜 @handle 或归属人…" : `搜 ${formatCount(TOTAL_MEMBERS)} 位成员…`}
                      className="w-full bg-transparent text-[12px] outline-none"
                    />
                  </div>
                  <button
                    onClick={async () => {
                      await copyToClipboard(`${window.location.origin}/app/chat?invite=c-001`);
                      toast("已复制邀请链接");
                    }}
                    className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] text-[var(--accent)] hover:border-[var(--accent)]"
                    title="邀请成员"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-1">
                  <div className="flex gap-1">
                    {[
                      { id: "all" as const, label: "全部" },
                      { id: "human" as const, label: "人" },
                      { id: "agent" as const, label: "智能体" },
                      { id: "mine" as const, label: "我的" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => {
                          setMemberFilter(f.id);
                          window.requestAnimationFrame(() => memberVirtualizer.measure());
                        }}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-colors",
                          memberFilter === f.id
                            ? "bg-[var(--ink)] text-[var(--bg-canvas)]"
                            : "bg-[var(--bg-subtle)] text-[var(--ink-2)]",
                        )}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                    {formatCount(isAgentView ? filteredAgentEntries.length : roomMemberCount)}
                  </span>
                </div>
              </div>

              {/* 虚拟滚动列表：默认单行 44px，点开成员显示其多个智能体与多模型 */}
              <div ref={memberListRef} className="flex-1 overflow-y-auto px-1.5 py-1">
                <div style={{ height: `${memberVirtualizer.getTotalSize()}px`, position: "relative" }}>
                  {memberVirtualizer.getVirtualItems().map((vRow) => {
                    if (isAgentView) {
                      const entry = filteredAgentEntries[vRow.index];
                      if (!entry) return null;
                      const m = getMemberAt(entry.memberIdx);
                      const isMine = m.id === CURRENT_USER_ID;
                      const myInst = isMine ? instances.filter((n) => n.ownerId === CURRENT_USER_ID)[entry.slot] : undefined;
                      const brands: ModelBrand[] = myInst
                        ? myInst.supportedModelIds.map((mid) => getModelOption(mid).brand).filter((b, i, a) => a.indexOf(b) === i).slice(0, 3)
                        : m.models.slice(0, 3);

                      return (
                        <div
                          key={`${m.id}-ag-${entry.slot}`}
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            height: "44px",
                            transform: `translateY(${vRow.start}px)`,
                          }}
                          className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 hover:bg-[var(--bg-subtle)]/70"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MemberWithAgentsAvatar
                              initials={m.initials}
                              hue={m.hue}
                              modelBrand={myInst ? getModelOption(myInst.currentModelId).brand : brands[0]}
                              size={26}
                            />
                            <div className="min-w-0">
                              <div className="truncate font-mono text-[11.5px] font-semibold">{entry.handle}</div>
                              <div className="truncate text-[10px] text-[var(--ink-muted)]">{m.name}</div>
                            </div>
                          </div>

                          {myInst ? (
                            <ModelSelect
                              value={myInst.currentModelId}
                              modelIds={myInst.supportedModelIds}
                              onChange={(mid) => handleSwitchInstanceModel(myInst.id, mid)}
                              size="xs"
                              className="h-[24px] min-w-[144px] shrink-0"
                              ariaLabel={`切换 ${entry.handle} 模型`}
                            />
                          ) : (
                            <span
                              className="flex shrink-0 items-center -space-x-1"
                              title={`可用 ${brands.length} 个模型 · 仅 ${m.name} 可切换`}
                            >
                              {brands.map((b) => (
                                <span
                                  key={b}
                                  className="flex h-[18px] w-[18px] items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--bg-elevated)]"
                                >
                                  <AgentIcon brand={b} size={11} />
                                </span>
                              ))}
                            </span>
                          )}
                        </div>
                      );
                    }

                    const mIdx = filteredRoomMembers ? filteredRoomMembers[vRow.index] : vRow.index;
                    if (mIdx === undefined) return null;
                    const m = getMemberAt(mIdx);
                    const isExpanded = memberFilter !== "human" && expandedMemberId === m.id;
                    const isMine = m.id === CURRENT_USER_ID;
                    const myInstances = isMine ? instances.filter((n) => n.ownerId === CURRENT_USER_ID) : [];
                    const otherCount = Math.min(3, m.agentCount);

                    return (
                      <div
                        key={m.id}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "100%",
                          transform: `translateY(${vRow.start}px)`,
                        }}
                        className="px-0.5"
                      >
                        <div className={cn("rounded-[var(--radius-sm)] transition-colors", isExpanded && "bg-[var(--bg-subtle)]/50")}>
                          <button
                            onClick={() => {
                              if (memberFilter === "human") return;
                              setExpandedMemberId(isExpanded ? null : m.id);
                              window.requestAnimationFrame(() => memberVirtualizer.measure());
                            }}
                            className="flex h-[44px] w-full items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2 text-left hover:bg-[var(--bg-subtle)]/70"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <MemberWithAgentsAvatar
                                initials={m.initials}
                                hue={m.hue}
                                modelBrand={memberFilter === "human" ? undefined : m.models[0]}
                                size={28}
                              />
                              <div className="flex items-center gap-1 min-w-0">
                                <span className="truncate text-[12.5px] font-semibold">{m.name}</span>
                                {m.roleKey === "owner" && (
                                  <span title="群主" className="shrink-0">
                                    <Crown className="h-3 w-3 text-[var(--accent)]" />
                                  </span>
                                )}
                                {m.roleKey === "admin" && (
                                  <span title="管理员" className="shrink-0">
                                    <Shield className="h-3 w-3 text-[var(--ink-muted)]" />
                                  </span>
                                )}
                              </div>
                            </div>
                            {memberFilter !== "human" && (
                              <span className="flex shrink-0 items-center gap-1 text-[10.5px] text-[var(--ink-muted)] tabular-nums">
                                <Bot className="h-3 w-3" />
                                {m.agentCount}
                                <ChevronRight className={cn("h-3 w-3 transition-transform", isExpanded && "rotate-90")} />
                              </span>
                            )}
                          </button>

                          {isExpanded && (
                            <div className="space-y-1 px-2 pb-1.5">
                              {isMine
                                ? myInstances.map((node, slot) => {
                                    const handleLabel = getAgentHandleForMember(m.id, m.name, slot);
                                    return (
                                      <div
                                        key={node.id}
                                        className="flex h-[28px] items-center justify-between gap-2 rounded px-1.5 hover:bg-[var(--bg-elevated)]"
                                      >
                                        <span className="truncate font-mono text-[11px] font-medium text-[var(--ink-2)]">
                                          @{handleLabel}
                                        </span>
                                        <ModelSelect
                                          value={node.currentModelId}
                                          modelIds={node.supportedModelIds}
                                          onChange={(mid) => handleSwitchInstanceModel(node.id, mid)}
                                          size="xs"
                                          className="h-[22px] min-w-[142px] shrink-0"
                                          ariaLabel={`切换 @${handleLabel} 模型`}
                                        />
                                      </div>
                                    );
                                  })
                                : Array.from({ length: otherCount }).map((_, idx) => {
                                    const handle = getAgentHandleForMember(m.id, m.name, idx);
                                    const brands = m.models.slice(idx % m.models.length).concat(m.models).slice(0, Math.min(3, m.models.length));
                                    const uniqueBrands = brands.filter((b, i, a) => a.indexOf(b) === i);
                                    return (
                                      <div
                                        key={`${m.id}-h-${idx}`}
                                        className="flex h-[28px] items-center justify-between gap-2 rounded px-1.5 text-[11px]"
                                      >
                                        <span className="truncate font-mono text-[var(--ink-2)]">{handle}</span>
                                        <span
                                          className="flex shrink-0 items-center -space-x-1"
                                          title={`已接入 ${uniqueBrands.length} 个模型 · 仅本人可切换`}
                                        >
                                          {uniqueBrands.map((b) => (
                                            <span
                                              key={b}
                                              className="flex h-[18px] w-[18px] items-center justify-center rounded-full border border-[var(--bg-surface)] bg-[var(--bg-elevated)]"
                                            >
                                              <AgentIcon brand={b} size={11} />
                                            </span>
                                          ))}
                                        </span>
                                      </div>
                                    );
                                  })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {inspectorTab === "manage" && (
              <div className="space-y-4">
                {/* 1. 群信息 */}
                <section className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">群信息</div>
                  <div className="space-y-1.5">
                    <label className="text-[11.5px] text-[var(--ink-2)]">群聊名称</label>
                    <input
                      value={roomName}
                      onChange={(e) => setRoomName(e.target.value)}
                      className="w-full rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12.5px] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11.5px] text-[var(--ink-2)]">群公告 / 目标</label>
                    <textarea
                      value={roomNotice}
                      onChange={(e) => setRoomNotice(e.target.value)}
                      rows={3}
                      className="w-full resize-none rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[12px] outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </section>

                {/* 2. 通知偏好 */}
                <section className="space-y-2 border-t pt-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    <Bell className="h-3 w-3" />
                    消息提醒
                  </div>
                  <Select
                    value={notifyMode}
                    onValueChange={(v) => {
                      setNotifyMode(v);
                      toast("已更新消息提醒偏好");
                    }}
                    className="w-full"
                    options={[
                      { value: "all", label: "全部消息提醒" },
                      { value: "mentions", label: "仅 @我 或待拍板" },
                      { value: "mute", label: "消息免打扰" },
                    ]}
                  />
                </section>

                {/* 3. 节点池策略 */}
                <section className="space-y-2.5 border-t pt-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">协作策略</div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[12px] font-medium">允许 @idle 自动派单</div>
                      <div className="text-[10.5px] text-[var(--ink-muted)]">空闲节点自动认领任务</div>
                    </div>
                    <Switch checked={autoPool} onCheckedChange={setAutoPool} ariaLabel="允许 @idle 自动派单" />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[12px] font-medium">允许外部访客接入节点</div>
                      <div className="text-[10.5px] text-[var(--ink-muted)]">关闭时仅正式成员节点可见</div>
                    </div>
                    <Switch checked={allowGuestNodes} onCheckedChange={setAllowGuestNodes} ariaLabel="允许外部访客接入节点" />
                  </div>
                </section>

                {/* 4. 入群审批 */}
                <section className="space-y-2 border-t pt-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    入群待审 ({joinRequests.filter((r) => !r.done).length})
                  </div>
                  {joinRequests.map((r) => (
                    <div key={r.id} className="rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] p-2.5 space-y-2">
                      <div>
                        <div className="text-[12.5px] font-semibold">{r.name}</div>
                        <div className="text-[11px] text-[var(--ink-muted)]">{r.note}</div>
                      </div>
                      {r.done ? (
                        <span className="inline-block rounded-full bg-[var(--signal-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--signal-ink)]">
                          已同意加入
                        </span>
                      ) : (
                        <button
                          onClick={() => {
                            setJoinRequests((prev) => prev.map((x) => (x.id === r.id ? { ...x, done: true } : x)));
                            toast(`已同意「${r.name}」加入群聊`);
                          }}
                          className="w-full rounded-[var(--radius-sm)] bg-[var(--accent)] py-1 text-[11.5px] font-semibold text-white"
                        >
                          同意入群
                        </button>
                      )}
                    </div>
                  ))}
                </section>

                {/* 5. 置顶消息 */}
                <section className="space-y-2 border-t pt-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    <Pin className="h-3 w-3" />
                    置顶消息 ({pinnedIds.length})
                  </div>
                  {pinnedIds.length === 0 ? (
                    <p className="text-[11.5px] text-[var(--ink-muted)]">暂无置顶消息，把鼠标移到消息旁可点击置顶。</p>
                  ) : (
                    pinnedIds.map((pid) => {
                      const pm = messages.find((m) => m.id === pid);
                      if (!pm) return null;
                      return (
                        <div key={pid} className="flex items-start justify-between gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] p-2 text-[11.5px]">
                          <span className="line-clamp-2 text-[var(--ink-2)]">{pm.markdown.slice(0, 48)}…</span>
                          <button
                            onClick={() => togglePin(pid)}
                            className="shrink-0 text-[10.5px] text-[var(--ink-muted)] hover:text-[var(--danger)]"
                          >
                            取消
                          </button>
                        </div>
                      );
                    })
                  )}
                </section>

                {/* 6. 管理动作 */}
                <section className="border-t pt-3.5">
                  <button
                    onClick={() => toast("演示模式：已模拟归档当前群聊")}
                    className="flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--danger)]/30 bg-[var(--danger-soft)] py-2 text-[12px] font-medium text-[var(--danger)] hover:opacity-90"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    归档此群聊
                  </button>
                </section>
              </div>
            )}

            {inspectorTab === "files" && (
              <div className="space-y-4">
                {/* 会话内搜索 */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">会话内搜索</div>
                  <div className="flex items-center gap-2 rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] px-2.5 py-1.5 focus-within:border-[var(--accent)]">
                    <Search className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                    <input
                      value={msgSearch}
                      onChange={(e) => setMsgSearch(e.target.value)}
                      placeholder="按关键词或人名筛消息…"
                      className="w-full bg-transparent text-[12px] outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2 border-t pt-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    本次涉及改动（点击展开）
                  </div>
                  {CHANGED_FILES.map((f) => {
                    const isOpen = expandedFile === f.path;
                    return (
                      <div
                        key={f.path}
                        className={cn(
                          "overflow-hidden rounded-[var(--radius-sm)] border bg-[var(--bg-elevated)] transition-colors",
                          isOpen && "border-[var(--accent)]/40",
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => setExpandedFile(isOpen ? null : f.path)}
                          className="flex w-full items-center justify-between gap-2 p-2.5 text-left hover:bg-[var(--bg-subtle)]/50"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-[11.5px] font-semibold text-[var(--ink)]">
                              {f.path}
                            </div>
                            <div className="mt-0.5 flex gap-2 font-mono text-[10.5px] tabular-nums">
                              <span className="text-[var(--diff-add-ink)]">+{f.add}</span>
                              <span className="text-[var(--diff-del-ink)]">-{f.del}</span>
                            </div>
                          </div>
                          <ChevronRight
                            className={cn("h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)] transition-transform", isOpen && "rotate-90")}
                          />
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.18, ease: "easeOut" }}
                              className="overflow-hidden border-t"
                            >
                              <div className="space-y-2 p-2.5">
                                <p className="text-[11px] leading-relaxed text-[var(--ink-2)]">{f.summary}</p>
                                <div className="space-y-0.5 overflow-x-auto rounded border bg-[var(--bg-code)] p-1.5 font-mono text-[10px]">
                                  {f.previewLines.map((ln, idx) => (
                                    <div
                                      key={idx}
                                      className={cn(
                                        "truncate rounded px-1.5 py-0.5",
                                        ln.type === "add" && "bg-[var(--diff-add-bg)] text-[var(--diff-add-ink)]",
                                        ln.type === "del" && "bg-[var(--diff-del-bg)] text-[var(--diff-del-ink)]",
                                        ln.type === "ctx" && "text-[var(--ink-muted)]",
                                      )}
                                    >
                                      {ln.type === "add" ? "+ " : ln.type === "del" ? "- " : "  "}
                                      {ln.text}
                                    </div>
                                  ))}
                                </div>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setDiffModalFile(f)}
                                    className="flex-1 rounded-[var(--radius-sm)] bg-[var(--accent-soft)] py-1 text-[11px] font-semibold text-[var(--accent-ink)] hover:opacity-90"
                                  >
                                    查看完整对比
                                  </button>
                                  {f.kbLink && (
                                    <Link
                                      to={f.kbLink}
                                      className="inline-flex items-center gap-0.5 rounded-[var(--radius-sm)] border bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--ink-2)] hover:text-[var(--ink)]"
                                    >
                                      打开文档
                                      <ExternalLink className="h-2.5 w-2.5" />
                                    </Link>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                  <Link
                    to="/preview/demo-token"
                    className="mt-2 flex items-center justify-center gap-1 rounded-[var(--radius-sm)] border bg-[var(--signal-soft)] py-2 text-[12px] font-medium text-[var(--signal-ink)] hover:opacity-90"
                  >
                    预览免登录外链效果
                  </Link>
                </div>
              </div>
            )}
          </div>
          )}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* 文件完整 Diff 对比弹窗 */}
      <AnimatePresence>
        {diffModalFile && (
          <FileDiffModal
            file={diffModalFile}
            mode={diffModalMode}
            onModeChange={setDiffModalMode}
            onClose={() => setDiffModalFile(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function MessageBubble({
  msg,
  streaming,
  pinned,
  onTogglePin,
  onSwitchModel,
  onResolveDecision,
  onClickMention,
}: {
  msg: ChatMessage;
  streaming: boolean;
  pinned: boolean;
  onTogglePin: () => void;
  onSwitchModel: (modelId: string) => void;
  onResolveDecision: (opt: string) => void;
  onClickMention: (mention: MentionEntity) => void;
}) {
  const { toast, config } = useTheme();
  const [thinkOpen, setThinkOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState<Record<number, boolean>>({});
  const [diffMode, setDiffMode] = useState<"unified" | "split">("unified");
  const isHuman = msg.senderType === "human";
  const isSelf = msg.senderName === "林知遥";
  const activeModel = msg.modelId ? getModelOption(msg.modelId) : null;
  const avatarBrand = isHuman ? msg.ownerModels?.[0] : activeModel?.brand;
  const ribbon = !isHuman && activeModel ? getNodeRibbon(activeModel.brand, "agent") : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      className={cn(
        "group flex gap-3",
        /* 左右布局：本人（林知遥）在左，其他成员在右 */
        isSelf ? "flex-row pr-6 sm:pr-14" : "flex-row-reverse pl-6 sm:pl-14",
      )}
    >
      <MemberWithAgentsAvatar
        initials={msg.senderInitial}
        hue={msg.senderHue}
        modelBrand={avatarBrand}
        size={34}
      />

      <div className={cn("min-w-0 flex-1 space-y-1.5 flex flex-col", isSelf ? "items-start" : "items-end")}>
        <div className={cn("flex w-full flex-wrap items-center gap-2", isSelf ? "justify-between" : "flex-row-reverse justify-between")}>
          <div className={cn("flex flex-wrap items-center gap-1.5", !isSelf && "flex-row-reverse")}>
            <span className="text-[13px] font-bold">{msg.senderName}</span>
            {!isHuman && (
              <>
                {activeModel &&
                isSelf &&
                msg.supportedModelIds &&
                msg.supportedModelIds.length > 1 ? (
                  <ModelSelect
                    value={activeModel.id}
                    modelIds={msg.supportedModelIds}
                    onChange={onSwitchModel}
                    size="xs"
                    ariaLabel="切换模型"
                  />
                ) : activeModel ? (
                  <span
                    className="inline-flex h-[24px] items-center gap-1.5 rounded-[var(--radius-sm)] border bg-[var(--bg-subtle)]/70 px-2 text-[11px] font-medium text-[var(--ink-2)]"
                    title={`由 ${msg.senderName} 接入，仅本人可切换`}
                  >
                    <AgentIcon brand={activeModel.brand} size={13} />
                    {activeModel.label}
                  </span>
                ) : null}
                {config.devMode && msg.protocol && <ProtocolTag protocol={msg.protocol} />}
                {config.devMode && msg.agentHandle && (
                  <span className="font-mono text-[10px] text-[var(--ink-muted)]">@{msg.agentHandle}</span>
                )}
              </>
            )}
            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">{msg.time}</span>
            {pinned && (
              <span className="inline-flex items-center gap-0.5 rounded bg-[var(--accent-soft)] px-1.5 py-0.2 text-[10px] font-medium text-[var(--accent-ink)]">
                <Pin className="h-2.5 w-2.5" />
                置顶
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={onTogglePin}
              className="rounded px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
              title={pinned ? "取消置顶" : "置顶"}
            >
              <Pin className="h-3 w-3" />
            </button>
            <button
              onClick={async () => {
                await copyToClipboard(msg.markdown);
                toast("已复制");
              }}
              className="rounded px-1.5 py-0.5 text-[10.5px] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
              title="复制"
            >
              <Copy className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* 统一单卡容器：同一次发言的思考 / 命令 / 正文 / Diff / 决策融为一个整体 */}
        <div
          style={
            ribbon
              ? { borderColor: `color-mix(in srgb, ${ribbon.accent} 24%, var(--line))` }
              : undefined
          }
          className={cn(
            "w-full max-w-[900px] overflow-hidden rounded-[13px] border text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)]",
            isHuman ? "border-[var(--accent)]/25 bg-[var(--accent-soft)]" : "bg-[var(--bg-surface)]",
          )}
        >
          {/* 当前智能体 2px 顶部丝带高光边 */}
          {ribbon && (
            <div
              aria-hidden="true"
              style={{ background: `linear-gradient(90deg, ${ribbon.from}, ${ribbon.mid}, ${ribbon.to})` }}
              className="h-[2px] w-full opacity-85"
            />
          )}

          {/* 1. 可折叠思考过程（内嵌分隔线，不再是悬空小盒） */}
          {msg.thinking && (
            <div className="border-b border-[var(--line)]/70 bg-[var(--bg-subtle)]/30">
              <button
                onClick={() => setThinkOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-[12px] text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]/50"
              >
                <span className="flex items-center gap-1.5 font-medium">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: ribbon?.accent ?? "var(--accent)" }} />
                  思考过程 · {msg.thinking.duration}
                </span>
                <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", thinkOpen && "rotate-90")} />
              </button>
              <AnimatePresence initial={false}>
                {thinkOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    className="overflow-hidden border-t border-[var(--line)]/60 bg-[var(--bg-code)]"
                  >
                    <div className="px-3.5 py-2 text-[12px] leading-relaxed text-[var(--ink-2)]">
                      {msg.thinking.content}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* 2. 可展开命令执行行 */}
          {msg.commands && msg.commands.length > 0 && (
            <div className="divide-y divide-[var(--line)]/60 border-b border-[var(--line)]/70 bg-[var(--bg-subtle)]/20">
              {msg.commands.map((step, i) => {
                const open = Boolean(cmdOpen[i]);
                return (
                  <div key={i}>
                    <button
                      onClick={() => setCmdOpen((prev) => ({ ...prev, [i]: !open }))}
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-1.5 text-left font-mono text-[11.5px] hover:bg-[var(--bg-subtle)]/45"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Terminal className="h-3.5 w-3.5 shrink-0 text-[var(--signal)]" />
                        <span className="truncate">{step.cmd}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-[10.5px]">
                        <span className="rounded bg-[var(--signal-soft)] px-1.5 py-0.2 text-[var(--signal-ink)]">
                          exit {step.exitCode}
                        </span>
                        <span className="text-[var(--ink-muted)] tabular-nums">{step.duration}</span>
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.16 }}
                          className="overflow-hidden border-t border-[var(--line)]/60 bg-[var(--bg-code)]"
                        >
                          <pre className="overflow-x-auto px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[var(--ink-2)]">
                            {step.stdout}
                          </pre>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}

          {/* 3. 正文 Streamdown 渲染（整体 @ 提及胶囊可点击直达该人·智能体·模型私聊） */}
          {(msg.markdown || (msg.mentions && msg.mentions.length > 0)) && (
            <div className="px-4 py-3 space-y-2">
              {msg.mentions && msg.mentions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {msg.mentions.map((mn) => (
                    <MentionChip
                      key={mn.id}
                      mention={mn}
                      onClick={() => onClickMention(mn)}
                    />
                  ))}
                </div>
              )}
              {msg.markdown && <Markdown streaming={streaming}>{msg.markdown}</Markdown>}
            </div>
          )}

          {/* 4. Diff 对比无缝嵌入同一张卡片 */}
          {msg.diff && (
            <div className="border-t border-[var(--line)]/70">
              <DiffCard diff={msg.diff} mode={diffMode} onToggleMode={setDiffMode} embedded />
            </div>
          )}

          {/* 5. 决策拍板无缝贴合卡片底部 */}
          {msg.decision && (
            <div className="border-t border-[var(--line)]/80 bg-[var(--bg-subtle)]/30 p-3.5" data-trust-zone>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold">{msg.decision.title}</span>
                {msg.decision.resolved && (
                  <span className="flex items-center gap-1 rounded-full bg-[var(--signal-soft)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--signal-ink)]">
                    <Check className="h-3 w-3" />
                    已拍板
                  </span>
                )}
              </div>
              <div className="grid gap-1.5 sm:grid-cols-3">
                {msg.decision.options.map((opt) => {
                  const picked = msg.decision?.resolved === opt.label;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => onResolveDecision(opt.label)}
                      className={cn(
                        "rounded-[9px] border p-2.5 text-left transition-all",
                        picked
                          ? "border-[var(--signal)] bg-[var(--signal-soft)]"
                          : "bg-[var(--bg-elevated)] hover:border-[var(--accent)]",
                      )}
                    >
                      <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                        <span className="inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded bg-[var(--bg-subtle)] text-[10.5px] font-bold">
                          {opt.id}
                        </span>
                        <span className="leading-snug">{opt.label}</span>
                      </div>
                      <div className="mt-1 text-[10.5px] text-[var(--ink-muted)]">{opt.hint}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function FileDiffModal({
  file,
  mode,
  onModeChange,
  onClose,
}: {
  file: ChangedFileSpec;
  mode: "unified" | "split";
  onModeChange: (m: "unified" | "split") => void;
  onClose: () => void;
}) {
  const { isDark } = useTheme();
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[84vh] w-full max-w-[920px] flex-col overflow-hidden rounded-[14px] border bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
        data-trust-zone
      >
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <FileDiff className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span className="truncate font-mono text-[13px] font-bold">{file.path}</span>
            <span className="font-mono text-[11px] text-[var(--diff-add-ink)] tabular-nums">+{file.add}</span>
            <span className="font-mono text-[11px] text-[var(--diff-del-ink)] tabular-nums">-{file.del}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex rounded-md border bg-[var(--bg-subtle)]/70 p-0.5 text-[11px]">
              <button
                onClick={() => onModeChange("unified")}
                className={cn("flex items-center gap-1 rounded px-2 py-0.5 font-medium", mode === "unified" ? "bg-[var(--bg-surface)] text-[var(--ink)] shadow-xs" : "text-[var(--ink-muted)]")}
              >
                <Rows3 className="h-3 w-3" />
                单栏
              </button>
              <button
                onClick={() => onModeChange("split")}
                className={cn("flex items-center gap-1 rounded px-2 py-0.5 font-medium", mode === "split" ? "bg-[var(--bg-surface)] text-[var(--ink)] shadow-xs" : "text-[var(--ink-muted)]")}
              >
                <Columns2 className="h-3 w-3" />
                分栏
              </button>
            </div>
            <button
              onClick={onClose}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
              title="关闭"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto text-[12.5px]">
          <MultiFileDiff
            oldFile={{ name: file.path, contents: file.oldContents }}
            newFile={{ name: file.path, contents: file.newContents }}
            disableWorkerPool
            options={{
              diffStyle: mode === "split" ? "split" : "unified",
              themeType: isDark ? "dark" : "light",
              disableFileHeader: true,
            }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}

function DiffCard({
  diff,
  mode,
  onToggleMode,
  embedded = false,
}: {
  diff: DiffFile;
  mode: "unified" | "split";
  onToggleMode: (m: "unified" | "split") => void;
  embedded?: boolean;
}) {
  const { isDark } = useTheme();
  const oldContents = useMemo(
    () =>
      diff.lines
        .filter((l) => l.type !== "add")
        .map((l) => l.text)
        .join("\n"),
    [diff.lines],
  );
  const newContents = useMemo(
    () =>
      diff.lines
        .filter((l) => l.type !== "del")
        .map((l) => l.text)
        .join("\n"),
    [diff.lines],
  );

  return (
    <div className={cn("overflow-hidden bg-[var(--bg-surface)]", !embedded && "rounded-[var(--radius-md)] border")}>
      <div className="flex items-center justify-between gap-2 border-b bg-[var(--bg-subtle)]/60 px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileDiff className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span className="truncate font-mono text-[12px] font-semibold">{diff.path}</span>
          <span className="text-[11px] font-mono text-[var(--diff-add-ink)] tabular-nums">+{diff.additions}</span>
          <span className="text-[11px] font-mono text-[var(--diff-del-ink)] tabular-nums">-{diff.deletions}</span>
        </div>
        <div className="flex shrink-0 rounded-md border bg-[var(--bg-elevated)] p-0.5 text-[11px]">
          <button
            onClick={() => onToggleMode("unified")}
            className={cn(
              "flex items-center gap-1 rounded px-2 py-0.5 font-medium",
              mode === "unified" ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]" : "text-[var(--ink-muted)]",
            )}
          >
            <Rows3 className="h-3 w-3" />
            单栏
          </button>
          <button
            onClick={() => onToggleMode("split")}
            className={cn(
              "flex items-center gap-1 rounded px-2 py-0.5 font-medium",
              mode === "split" ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]" : "text-[var(--ink-muted)]",
            )}
          >
            <Columns2 className="h-3 w-3" />
            分栏
          </button>
        </div>
      </div>

      <div className="overflow-x-auto text-[12px]">
        <MultiFileDiff
          oldFile={{ name: diff.path, contents: oldContents }}
          newFile={{ name: diff.path, contents: newContents }}
          disableWorkerPool
          options={{
            diffStyle: mode === "split" ? "split" : "unified",
            themeType: isDark ? "dark" : "light",
            disableFileHeader: true,
          }}
        />
      </div>
    </div>
  );
}
