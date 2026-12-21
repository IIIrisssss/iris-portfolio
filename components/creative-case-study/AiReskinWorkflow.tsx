"use client";

import Link from "next/link";
import { getCreativeProjectNeighbors } from "@/lib/creativeCaseStudies/navigation";
import { useCaseText } from "./useCaseText";
import { memo, useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";

import { positionNodes, getWorkflowGroups } from "./AiReskinWorkflowData";
import styles from "./AiReskinCaseStudy.module.css";

const minScale = 1;
const maxScale = 10;
const zoomStep = 1.25;

type Point = { x: number; y: number };
type Camera = Point & { scale: number };

const centeredCamera: Camera = { x: 0, y: 0, scale: 1 };

function midpoint(first: Point, second: Point): Point {
  return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
}

function distance(first: Point, second: Point) {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

function zoomAt(camera: Camera, nextScale: number, previous: Point, next = previous): Camera {
  const scale = Math.min(maxScale, Math.max(minScale, nextScale));
  const ratio = scale / camera.scale;
  return {
    scale,
    x: next.x - (previous.x - camera.x) * ratio,
    y: next.y - (previous.y - camera.y) * ratio,
  };
}

const WorkflowDiagram = memo(function WorkflowDiagram() {
  const t = useCaseText();
  const boardTitle = t("智能换肤平台与智能素材工作流", "AI Reskin Platform and AIGC Asset Workflow");
  const workflowGroups = getWorkflowGroups(t);
  const markerId = useId();
  const [firstReview] = positionNodes(workflowGroups.review);
  const touchpoints = positionNodes(workflowGroups.touchpoints);
  const reskin = positionNodes(workflowGroups.reskin);
  const branches = [
    { sources: touchpoints.slice(2), y: 128 },
    { sources: [reskin[1], reskin[4]], y: 268 },
  ];
  const junctionX = firstReview.x - 13;
  const reviewY = firstReview.y + firstReview.height / 2;

  return (
    <svg className={styles.workflowDiagram} viewBox="0 0 1474 576" aria-label={boardTitle}>
      <defs>
        <marker id={markerId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 8 4 0 8Z" fill="#343736" />
        </marker>
      </defs>

      {Object.entries(workflowGroups).map(([key, group]) => {
        const nodes = positionNodes(group);
        return (
          <g key={key} role="group" aria-label={group.title}>
            <rect x={group.x} y={group.y} width={group.width} height={group.height}
              rx="10" fill={"color" in group ? group.color : "#f8f7f3"} stroke="#dedfe5"
              className={key === "reskin" ? styles.workflowMainLane : undefined} />
            <text x={group.x + group.width / 2} y={group.y + 17} className={styles.workflowGroupTitle}>
              {group.title}
            </text>
            {"subtitle" in group && (
              <text x={group.x + group.width / 2} y={group.y + 32} className={styles.workflowSubtitle}>
                {group.subtitle}
              </text>
            )}

            {"flow" in group && nodes.slice(1).map((node, index) => {
              const previous = nodes[index];
              const isRow = group.layout === "row";
              const x1 = isRow ? previous.x + previous.width + 2 : previous.x + previous.width / 2;
              const y1 = isRow ? previous.y + previous.height / 2 : previous.y + previous.height + 2;
              const x2 = isRow ? node.x - 3 : x1;
              const y2 = isRow ? y1 : node.y - 3;
              return <path key={node.title} d={`M${x1} ${y1} L${x2} ${y2}`}
                className={styles.workflowConnector} markerEnd={`url(#${markerId})`} />;
            })}

            {nodes.map((node) => {
              const centerX = node.x + node.width / 2;
              const firstLine = node.y + node.height / 2 - node.notes.length * 6 + 4;
              return (
                <g key={node.title} className={node.width < 120 ? styles.workflowNarrowNode : undefined}>
                  <rect x={node.x} y={node.y} width={node.width} height={node.height}
                    rx="6" fill="#fff" stroke="#b7bbc9" strokeWidth="0.9" />
                  <text x={centerX} y={firstLine} className={styles.workflowNodeTitle}>
                    {node.title}
                  </text>
                  {node.notes.map((note, index) => (
                    <text key={note} x={centerX} y={firstLine + 13 + index * 12}
                      className={styles.workflowNote}>
                      {note}
                    </text>
                  ))}
                </g>
              );
            })}
          </g>
        );
      })}

      {branches.map(({ sources, y }) => {
        const start = sources[0];
        const startX = start.x + start.width / 2;
        const startY = start.y + start.height + 2;
        return (
          <g key={y} className={styles.workflowConnector} aria-hidden="true">
            <path d={`M${startX} ${startY} V${y - 5} Q${startX} ${y} ${startX + 5} ${y} H${junctionX}`} />
            {sources.slice(1).map((node) => {
              const x = node.x + node.width / 2;
              return <path key={node.title} d={`M${x} ${node.y + node.height + 2} V${y - 5} Q${x} ${y} ${x + 5} ${y}`} />;
            })}
          </g>
        );
      })}
      <path d={`M${junctionX} 268 V${reviewY + 6} Q${junctionX} ${reviewY} ${junctionX + 6} ${reviewY} H${firstReview.x - 3}`}
        className={styles.workflowConnector} markerEnd={`url(#${markerId})`} aria-hidden="true" />
    </svg>
  );
});

function WorkflowBoard({ expanded = false, onToggle }: { expanded?: boolean; onToggle: () => void }) {
  const t = useCaseText();
  const [view, setView] = useState({ camera: centeredCamera, animate: false });
  const [dragging, setDragging] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const camera = useRef(centeredCamera);
  const pointers = useRef(new Map<number, Point>());

  const updateCamera = useCallback((next: Camera, animate = false) => {
    const element = viewport.current;
    const diagram = stage.current;
    if (!element || !diagram) return;

    const panLimit = (viewportSize: number, diagramSize: number) =>
      Math.max(0, (diagramSize * next.scale - viewportSize) / 2);
    const limitX = panLimit(element.clientWidth, diagram.offsetWidth);
    const limitY = panLimit(element.clientHeight, diagram.offsetHeight);

    camera.current = {
      scale: next.scale,
      x: Math.min(limitX, Math.max(-limitX, next.x)),
      y: Math.min(limitY, Math.max(-limitY, next.y)),
    };
    setView({ camera: camera.current, animate });
  }, []);

  useEffect(() => {
    const diagram = stage.current;
    if (!diagram) return;
    // Start the enlarged view on the two main paths at a readable type size.
    if (expanded && diagram.offsetWidth) {
      const scale = Math.min(maxScale, Math.max(1, 1950 / diagram.offsetWidth));
      const unit = (scale * diagram.offsetWidth) / 1474;
      updateCamera({ scale, x: Math.max(0, 435 * unit - diagram.offsetWidth / 2), y: 140 * unit });
    }
    const observer = new ResizeObserver(() => updateCamera(camera.current));
    observer.observe(diagram);
    return () => observer.disconnect();
  }, [expanded, updateCamera]);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;

    function handleWheel(event: WheelEvent) {
      if (!event.deltaY || !element || (!expanded && !event.ctrlKey && !event.metaKey)) return;

      event.preventDefault();
      const bounds = element.getBoundingClientRect();
      const anchor = {
        x: event.clientX - bounds.left - bounds.width / 2,
        y: event.clientY - bounds.top - bounds.height / 2,
      };
      const delta = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1);
      const zoomDelta = event.ctrlKey || event.metaKey
        ? delta * 0.007
        : Math.max(-120, Math.min(120, delta)) * 0.0015;
      updateCamera(zoomAt(camera.current, camera.current.scale * Math.exp(-zoomDelta), anchor));
    }

    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [expanded, updateCamera]);

  function changeZoom(factor: number) {
    updateCamera(zoomAt(camera.current, camera.current.scale * factor, { x: 0, y: 0 }), true);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (camera.current.scale === minScale && !expanded && event.pointerType !== "touch") return;
    if (event.button !== 0 || pointers.current.size >= 2) return;

    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const active = pointers.current;
    const previous = active.get(event.pointerId);
    if (!previous) return;

    const next = { x: event.clientX, y: event.clientY };
    active.set(event.pointerId, next);
    const other = [...active].find(([id]) => id !== event.pointerId)?.[1];

    if (!other) {
      updateCamera({
        ...camera.current,
        x: camera.current.x + next.x - previous.x,
        y: camera.current.y + next.y - previous.y,
      });
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const relative = (point: Point) => ({
      x: point.x - bounds.left - bounds.width / 2,
      y: point.y - bounds.top - bounds.height / 2,
    });
    const ratio = distance(next, other) / Math.max(1, distance(previous, other));
    updateCamera(zoomAt(
      camera.current,
      camera.current.scale * ratio,
      relative(midpoint(previous, other)),
      relative(midpoint(next, other)),
    ));
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    setDragging(pointers.current.size > 0);
  }

  function moveWithKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "+" || event.key === "=" || event.key === "-" || event.key === "0") {
      event.preventDefault();
      if (event.key === "0") updateCamera(centeredCamera, true);
      else changeZoom(event.key === "-" ? 1 / zoomStep : zoomStep);
      return;
    }
    if (camera.current.scale === minScale) return;
    const offsets: Record<string, Point> = {
      ArrowLeft: { x: 40, y: 0 },
      ArrowRight: { x: -40, y: 0 },
      ArrowUp: { x: 0, y: 40 },
      ArrowDown: { x: 0, y: -40 },
    };
    const offset = offsets[event.key];
    if (!offset) return;

    event.preventDefault();
    updateCamera({
      ...camera.current,
      x: camera.current.x + offset.x,
      y: camera.current.y + offset.y,
    }, true);
  }

  return (
    <div className={styles.boardPanel}>
      <div ref={viewport} className={styles.boardViewport} tabIndex={0}
        role="region" aria-label={t("工作流程图。用加减键缩放，方向键平移，按 0 复位", "Workflow map. Use plus or minus to zoom, arrow keys to pan and 0 to reset.")}
        data-interactive={expanded || view.camera.scale > minScale}
        data-dragging={dragging}
        onPointerDown={startDrag} onPointerMove={moveDrag}
        onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
        onKeyDown={moveWithKeys}>
        <div ref={stage} className={styles.boardStage} data-animate={view.animate && !dragging}
          style={{ transform: `translate3d(${view.camera.x}px, ${view.camera.y}px, 0) scale(${view.camera.scale})` }}>
          <WorkflowDiagram />
        </div>
      </div>
      <div className={styles.boardToolbar}>
        <span className={styles.boardHint}>
          {expanded ? t("滚轮缩放，拖动平移", "Scroll to zoom · Drag to pan") : t("放大后可拖动查看细节", "Zoom in, then drag to explore")}
        </span>
        <div className={styles.boardControls} role="group" aria-label={t("画板缩放", "Diagram zoom")}>
          <button type="button" aria-label={t("缩小画板", "Zoom out")} disabled={view.camera.scale <= minScale}
            onClick={() => changeZoom(1 / zoomStep)}>−</button>
          <button type="button" aria-label={t("恢复适宽并居中", "Fit and centre")} title={t("恢复适宽并居中", "Fit and centre")}
            onClick={() => updateCamera(centeredCamera, true)}>
            <span aria-live="polite">{Math.round(view.camera.scale * 100)}%</span>
          </button>
          <button type="button" aria-label={t("放大画板", "Zoom in")} disabled={view.camera.scale >= maxScale}
            onClick={() => changeZoom(zoomStep)}>＋</button>
        </div>
        <button type="button" className={styles.expandMap} onClick={onToggle}
          aria-haspopup={expanded ? undefined : "dialog"}>
          <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d={expanded ? "M4 4l12 12M16 4 4 16" : "M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"} />
          </svg>
          {expanded ? t("关闭", "Close") : t("放大查看", "Expand")}
        </button>
      </div>
    </div>
  );
}

export function AiReskinWorkflow() {
  const t = useCaseText();
  const modal = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const groups = getWorkflowGroups(t);
  const { next } = getCreativeProjectNeighbors("manekineko-meme");
  return (
    <section className={styles.board} aria-labelledby="ai-reskin-workflow">
      <header className={styles.boardIntro}>
        <p className={styles.boardKicker}>{t("两个项目的工作流程图", "Workflow across both projects")}</p>
        <h2 id="ai-reskin-workflow">{t("从整套玩法换肤到单触点量产", "From a full game reskin to variations for one placement")}</h2>
        <p className={styles.boardDescription}>
          {t("换肤平台把一个主题延展到多个场景。智能素材工作流则为同一个入口制作多版素材。两者共用角色设定、品牌规范和验收标准。",
            "The reskin platform carries one theme across a game. The asset workflow creates variations for a single placement. Both use the same character references, brand rules and review criteria.")}
        </p>
      </header>
      <div className={styles.mobilePaths}>
        {[groups.reskin, groups.touchpoints].map((group, index) => (
          <div key={group.title}>
            <h3>{index === 0 ? t("整套玩法换肤", "Game reskin") : t("单触点量产", "One placement")}</h3>
            <ol>{group.nodes.map(([title]) => <li key={title}>{title}</li>)}</ol>
          </div>
        ))}
      </div>
      <WorkflowBoard onToggle={() => {
        modal.current?.showModal();
        setExpanded(true);
      }} />
      <dialog ref={modal} className={styles.diagramDialog} aria-labelledby="ai-reskin-workflow"
        onClose={() => setExpanded(false)}>
        {expanded && <WorkflowBoard expanded onToggle={() => modal.current?.close()} />}
      </dialog>
      {next && (
        <Link className={styles.nextProject} href={`/creative/${next.slug}`}>
          <span>{t("下一个项目", "Next project")}</span>
          <strong>{t("AIGC 智能素材工作流", "AIGC Asset Workflow")}</strong>
          <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  );
}
