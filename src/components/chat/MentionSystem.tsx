import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Bot, Check, Lock, Search, X } from "lucide-react";
import { AgentIcon, MemberWithAgentsAvatar } from "@/components/AgentAvatar";
import { getNodeRibbon } from "@/components/canvas/agentBrandTheme";
import {
  CURRENT_USER_ID,
  MODEL_CATALOG,
  TOTAL_MEMBERS,
  getMemberAt,
  getModelOption,
  type MentionEntity,
  type ModelBrand,
} from "@/data/mockData";
import { cn } from "@/lib/utils";

const AGENT_SUFFIXES = ["dev", "kb", "runner", "review", "docs"];

function getHandlesForMember(memberId: string, count: number): string[] {
  if (memberId === CURRENT_USER_ID) return ["@lin-dev", "@lin-runner", "@lin-kb"];
  if (memberId === "m-002") return ["@chen-kb", "@chen-dev", "@chen-docs"].slice(0, Math.max(1, count));
  if (memberId === "m-003") return ["@su-review", "@su-dev", "@su-kb", "@su-runner"].slice(0, Math.max(1, count));
  const slug =
    memberId === "m-004"
      ? "zhou"
      : memberId === "m-005"
        ? "shen"
        : memberId === "m-006"
          ? "lu"
          : memberId.replace("m-", "u");
  return Array.from({ length: Math.min(3, Math.max(1, count)) }, (_, idx) => {
    return `@${slug}-${AGENT_SUFFIXES[idx % AGENT_SUFFIXES.length]}`;
  });
}

function brandToDefaultModelId(brand: ModelBrand): string {
  if (brand === "openai") return "gpt-5-codex";
  if (brand === "gemini") return "gemini-25-pro";
  if (brand === "deepseek") return "deepseek-r1";
  return "claude-opus";
}

/**
 * 整体化的 @ 提及胶囊（人 + 智能体 + 模型 绑定为单个不可拆分的实体）。
 * - 输入框中带 × 可整块删除（避免出现「@ @林知遥」或拆成半截）。
 * - 消息气泡中支持点击直接打开「当前人 · 智能体 · 模型」私聊视图。
 */
export function MentionChip({
  mention,
  removable = false,
  onRemove,
  onClick,
}: {
  mention: MentionEntity;
  removable?: boolean;
  onRemove?: () => void;
  onClick?: () => void;
}) {
  if (mention.special) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-ink)]">
        @{mention.special}
        <span className="font-sans text-[10px] font-normal opacity-80">
          {mention.special === "idle" ? "空闲节点" : "全员"}
        </span>
        {removable && onRemove && (
          <button type="button" onClick={onRemove} className="ml-0.5 opacity-70 hover:opacity-100" title="移除">
            <X className="h-3 w-3" />
          </button>
        )}
      </span>
    );
  }

  const ribbon = mention.modelBrand ? getNodeRibbon(mention.modelBrand, "agent") : null;
  const content = (
    <>
      <span
        style={{ backgroundColor: mention.ownerHue }}
        className="flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white"
      >
        {mention.ownerInitial}
      </span>
      <span className="font-semibold text-[var(--ink)]">{mention.ownerName}</span>
      {mention.agentHandle && (
        <>
          <span className="opacity-35">·</span>
          <span className="font-mono text-[10.5px] text-[var(--ink-2)]">{mention.agentHandle}</span>
        </>
      )}
      {mention.modelBrand && mention.modelLabel && (
        <>
          <span className="opacity-35">·</span>
          <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-2)]">
            <AgentIcon brand={mention.modelBrand} size={11} />
            {mention.modelLabel}
          </span>
        </>
      )}
    </>
  );

  const style = ribbon
    ? {
        borderColor: `color-mix(in srgb, ${ribbon.accent} 34%, var(--line))`,
        backgroundColor: `color-mix(in srgb, ${ribbon.accent} 10%, var(--bg-elevated))`,
      }
    : undefined;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        style={style}
        title={`点击打开 ${mention.ownerName}${mention.agentHandle ? ` · ${mention.agentHandle}` : ""}${mention.modelLabel ? ` · ${mention.modelLabel}` : ""} 私聊`}
        className="inline-flex items-center gap-1.5 rounded-full border bg-[var(--bg-elevated)] py-0.5 pl-1 pr-2.5 text-[11.5px] transition-all hover:scale-[1.015] hover:border-[var(--accent)]"
      >
        {content}
      </button>
    );
  }

  return (
    <span
      style={style}
      className="inline-flex items-center gap-1.5 rounded-full border bg-[var(--bg-elevated)] py-0.5 pl-1 pr-2 text-[11.5px]"
    >
      {content}
      {removable && onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 rounded-full p-0.5 text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
          title="移除提及"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      )}
    </span>
  );
}

/**
 * 三栏级联 @ 选择器：人 → 智能体 → 模型。
 * - 自己的智能体可自由切换模型并打包插入为单个整体胶囊。
 * - 他人智能体不可修改模型，仅展示图标与模型名称，直接点击即可整体选中。
 */
export function MentionPicker({
  onSelect,
  onClose,
}: {
  onSelect: (mention: MentionEntity) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedMemberIdx, setSelectedMemberIdx] = useState(0);
  const [selectedHandle, setSelectedHandle] = useState<string>("@lin-dev");

  const members = useMemo(() => {
    const q = query.trim().toLowerCase();
    const hits: Array<{ idx: number; m: ReturnType<typeof getMemberAt> }> = [];
    for (let i = 0; i < TOTAL_MEMBERS && hits.length < 16; i++) {
      const m = getMemberAt(i);
      if (q && !m.name.toLowerCase().includes(q) && !m.dept.toLowerCase().includes(q)) continue;
      hits.push({ idx: i, m });
    }
    return hits;
  }, [query]);

  const activeMember = getMemberAt(
    members.some((h) => h.idx === selectedMemberIdx) ? selectedMemberIdx : (members[0]?.idx ?? 0),
  );
  const isSelf = activeMember.id === CURRENT_USER_ID;
  const handles = useMemo(
    () => getHandlesForMember(activeMember.id, activeMember.agentCount),
    [activeMember.id, activeMember.agentCount],
  );
  const currentHandle = handles.includes(selectedHandle) ? selectedHandle : handles[0];

  const pickMember = (idx: number) => {
    setSelectedMemberIdx(idx);
    const m = getMemberAt(idx);
    const list = getHandlesForMember(m.id, m.agentCount);
    setSelectedHandle(list[0]);
  };

  const commit = (handle?: string, modelId?: string) => {
    const chosenModel = modelId ? getModelOption(modelId) : undefined;
    onSelect({
      id: `mn-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
      ownerId: activeMember.id,
      ownerName: activeMember.name,
      ownerInitial: activeMember.initials,
      ownerHue: activeMember.hue,
      isSelf,
      agentHandle: handle,
      modelId: chosenModel?.id,
      modelLabel: chosenModel?.label,
      modelBrand: chosenModel?.brand,
    });
  };

  const otherFixedModels = useMemo(() => {
    const unique = activeMember.models.filter((b, i, a) => a.indexOf(b) === i);
    return unique.map((b) => getModelOption(brandToDefaultModelId(b)));
  }, [activeMember.models]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 6, scale: 0.985 }}
      transition={{ duration: 0.14, ease: "easeOut" }}
      className="absolute bottom-full left-0 z-30 mb-2 w-[620px] max-w-[calc(100vw-32px)] overflow-hidden rounded-[14px] border bg-[var(--bg-surface)] shadow-[var(--shadow-float)]"
      data-trust-zone
    >
      {/* 顶部搜索与快捷池 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-2.5 py-2">
        <div className="flex flex-1 min-w-[180px] items-center gap-1.5 rounded-[8px] border bg-[var(--bg-subtle)]/70 px-2 py-1 focus-within:border-[var(--accent)]">
          <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
            }}
            placeholder="搜 10,500 位成员，再选智能体与模型…"
            className="w-full bg-transparent text-[12px] outline-none placeholder:text-[var(--ink-muted)]"
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onSelect({
                id: `mn-idle-${Date.now()}`,
                ownerId: "pool-idle",
                ownerName: "空闲节点池",
                ownerInitial: "池",
                ownerHue: "#2563eb",
                isSelf: false,
                special: "idle",
              })
            }
            className="rounded-full border bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--accent-ink)] hover:border-[var(--accent)]"
          >
            @idle
          </button>
          <button
            type="button"
            onClick={() =>
              onSelect({
                id: `mn-all-${Date.now()}`,
                ownerId: "pool-all",
                ownerName: "全员",
                ownerInitial: "全",
                ownerHue: "#64748b",
                isSelf: false,
                special: "all",
              })
            }
            className="rounded-full border bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--ink-2)] hover:border-[var(--accent)]"
          >
            @all
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
            title="关闭"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 三栏联动：1.人  2.智能体  3.模型 */}
      <div className="grid grid-cols-3 divide-x divide-[var(--line)] h-[240px]">
        {/* 列 1：人 */}
        <div className="flex flex-col min-h-0">
          <div className="shrink-0 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            1. 选择人
          </div>
          <div className="flex-1 overflow-y-auto px-1.5 pb-1.5 space-y-0.5">
            {members.map(({ idx, m }) => {
              const active = m.id === activeMember.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onMouseEnter={() => pickMember(idx)}
                  onClick={() => pickMember(idx)}
                  className={cn(
                    "flex w-full items-center justify-between gap-1.5 rounded-[8px] px-2 py-1.5 text-left transition-colors",
                    active ? "bg-[var(--accent-soft)] text-[var(--accent-ink)]" : "hover:bg-[var(--bg-subtle)]",
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MemberWithAgentsAvatar initials={m.initials} hue={m.hue} modelBrand={m.models[0]} size={22} />
                    <span className="truncate text-[12px] font-medium">{m.name}</span>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-[var(--ink-muted)] tabular-nums">
                    <Bot className="h-2.5 w-2.5" />
                    {m.agentCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 列 2：该成员名下的智能体 */}
        <div className="flex flex-col min-h-0">
          <div className="shrink-0 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            2. 选择智能体
          </div>
          <div className="flex-1 overflow-y-auto px-1.5 pb-1.5 space-y-0.5">
            <button
              type="button"
              onClick={() => commit(undefined, undefined)}
              className="flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left text-[11.5px] text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]"
            >
              <span>仅提及 {activeMember.name}</span>
              <span className="text-[10px] text-[var(--ink-muted)]">纯人</span>
            </button>
            <div className="my-1 h-px bg-[var(--line)]/60" />
            {handles.map((handle) => {
              const active = handle === currentHandle;
              return (
                <button
                  key={handle}
                  type="button"
                  onMouseEnter={() => setSelectedHandle(handle)}
                  onClick={() => setSelectedHandle(handle)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[8px] px-2 py-1.5 text-left font-mono text-[11.5px] transition-colors",
                    active ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]" : "text-[var(--ink-2)] hover:bg-[var(--bg-subtle)]",
                  )}
                >
                  <span className="truncate">{handle}</span>
                  {active && <Check className="h-3 w-3 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 列 3：模型（自己可选；他人只读仅显示图标+名字） */}
        <div className="flex flex-col min-h-0">
          <div className="flex shrink-0 items-center justify-between px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            <span>3. {isSelf ? "选择模型" : "已接入模型"}</span>
            {!isSelf && (
              <span className="inline-flex items-center gap-0.5 text-[9.5px] normal-case tracking-normal">
                <Lock className="h-2.5 w-2.5" />
                不可改
              </span>
            )}
          </div>
          <div className="flex-1 overflow-y-auto px-1.5 pb-1.5 space-y-0.5">
            {(isSelf ? MODEL_CATALOG : otherFixedModels).map((mo) => {
              const ribbon = getNodeRibbon(mo.brand, "agent");
              return (
                <button
                  key={mo.id}
                  type="button"
                  onClick={() => commit(currentHandle, mo.id)}
                  className="group relative flex w-full items-center gap-2 overflow-hidden rounded-[8px] border border-transparent px-2.5 py-1.5 text-left text-[12px] font-medium text-[var(--ink)] transition-all hover:border-[var(--line-strong)] hover:bg-[var(--bg-elevated)]"
                >
                  <span
                    aria-hidden="true"
                    style={{ background: ribbon.accent }}
                    className="absolute inset-y-1 left-0 w-[2px] rounded-full opacity-0 transition-opacity group-hover:opacity-100"
                  />
                  <AgentIcon brand={mo.brand} size={14} />
                  <span className="truncate">{mo.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 底部预览提示 */}
      <div className="flex items-center justify-between border-t bg-[var(--bg-subtle)]/40 px-3 py-1.5 text-[10.5px] text-[var(--ink-muted)]">
        <span>
          选中后作为整体插入：<strong className="text-[var(--ink-2)]">{activeMember.name} · {currentHandle}</strong>
        </span>
        <span>{isSelf ? "点右侧模型即可切换" : "他人模型只读，点击直接选中"}</span>
      </div>
    </motion.div>
  );
}
