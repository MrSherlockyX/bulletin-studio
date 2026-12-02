'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ClipboardPaste,
  Copy,
  EyeOff,
  Group,
  Lock,
  Redo2,
  Trash2,
  Undo2,
  Ungroup,
  Unlock,
} from 'lucide-react';
import { PAGE_DIMENSIONS, type BulletinWidget } from '@/types/bulletin';
import { useEditorStore } from '@/store/editorStore';
import { WidgetRenderer } from '@/components/widgets/WidgetRenderer';
import { resolveMarkerKey } from '@/lib/markers/resolveMarker';

const SNAP = 8;
const snap = (val: number) => Math.round(val / SNAP) * SNAP;

type ResizeDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

const RESIZE_HANDLES: Array<{
  dir: ResizeDir;
  className: string;
  cursor: string;
}> = [
  { dir: 'nw', className: '-top-1.5 -left-1.5', cursor: 'nwse-resize' },
  { dir: 'n', className: '-top-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
  { dir: 'ne', className: '-top-1.5 -right-1.5', cursor: 'nesw-resize' },
  { dir: 'e', className: 'top-1/2 -right-1.5 -translate-y-1/2', cursor: 'ew-resize' },
  { dir: 'se', className: '-bottom-1.5 -right-1.5', cursor: 'nwse-resize' },
  { dir: 's', className: '-bottom-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
  { dir: 'sw', className: '-bottom-1.5 -left-1.5', cursor: 'nesw-resize' },
  { dir: 'w', className: 'top-1/2 -left-1.5 -translate-y-1/2', cursor: 'ew-resize' },
];

function ResizeHandles({
  onStart,
}: {
  onStart: (dir: ResizeDir, e: React.PointerEvent) => void;
}) {
  return (
    <>
      {RESIZE_HANDLES.map((h) => (
        <div
          key={h.dir}
          onPointerDown={(e) => onStart(h.dir, e)}
          style={{ cursor: h.cursor }}
          className={`absolute ${h.className} w-3 h-3 bg-blue-600 border-2 border-white rounded-xs shadow z-30`}
        />
      ))}
    </>
  );
}

interface ContextMenuState {
  x: number;
  y: number;
  widgetId: string | null;
}

interface MarqueeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function CanvasStage() {
  const {
    pages,
    activePageId,
    pageSize,
    theme,
    zoom,
    clipboard,
    history,
    selectedWidgetId,
    selectedWidgetIds,
    selectWidget,
    selectWidgets,
    selectAllWidgets,
    updateWidget,
    moveWidgets,
    resizeWidgets,
    deleteWidget,
    deleteSelectedWidgets,
    copySelectedWidgets,
    pasteWidgets,
    duplicateSelectedWidgets,
    groupSelectedWidgets,
    ungroupSelectedWidgets,
    reorderWidgetLayer,
    commitHistorySnapshot,
    undo,
    redo,
  } = useEditorStore();

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];
  const dims = PAGE_DIMENSIONS[pageSize];
  const pageRef = useRef<HTMLDivElement | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);

  const dragRef = useRef<{
    kind: 'move' | 'resize' | 'group-resize';
    dir?: ResizeDir;
    widget?: BulletinWidget;
    groupBox?: { x: number; y: number; width: number; height: number };
    movingWidgets: Array<{
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }>;
    startX: number;
    startY: number;
    axisLock?: 'x' | 'y' | null;
    moved: boolean;
    historyCommitted: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const toggledInPointerDownRef = useRef(false);

  // Atalhos de teclado globais no Editor
  useEffect(() => {
    const isInputFocused = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputFocused(e.target)) return;

      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (key === 'escape') {
        setContextMenu(null);
        selectWidget(null);
        return;
      }

      if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
        return;
      }
      if ((mod && key === 'y') || (mod && e.shiftKey && key === 'z')) {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && key === 'a') {
        e.preventDefault();
        selectAllWidgets();
        return;
      }
      if (mod && key === 'c') {
        if (selectedWidgetIds.length > 0) {
          e.preventDefault();
          copySelectedWidgets();
        }
        return;
      }
      if (mod && key === 'v') {
        if (clipboard.length > 0) {
          e.preventDefault();
          pasteWidgets();
        }
        return;
      }
      if (mod && key === 'd') {
        if (selectedWidgetIds.length > 0) {
          e.preventDefault();
          duplicateSelectedWidgets();
        }
        return;
      }
      if (mod && key === 'g' && !e.shiftKey) {
        if (selectedWidgetIds.length >= 2) {
          e.preventDefault();
          groupSelectedWidgets();
        }
        return;
      }
      if (mod && e.shiftKey && key === 'g') {
        if (selectedWidgetIds.length > 0) {
          e.preventDefault();
          ungroupSelectedWidgets();
        }
        return;
      }
      if (key === 'delete' || key === 'backspace') {
        if (selectedWidgetIds.length > 0) {
          e.preventDefault();
          deleteSelectedWidgets();
        }
        return;
      }

      if (
        selectedWidgetIds.length > 0 &&
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key) &&
        activePage
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 8 : 1;
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
        const updates = activePage.widgets
          .filter((w) => selectedWidgetIds.includes(w.id) && !w.locked)
          .map((w) => ({
            id: w.id,
            x: Math.max(0, Math.min(dims.width - w.width, w.x + dx)),
            y: Math.max(0, Math.min(dims.height - w.height, w.y + dy)),
          }));
        if (updates.length > 0) {
          commitHistorySnapshot();
          moveWidgets(updates);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePage,
    clipboard.length,
    commitHistorySnapshot,
    copySelectedWidgets,
    deleteSelectedWidgets,
    dims.height,
    dims.width,
    duplicateSelectedWidgets,
    groupSelectedWidgets,
    moveWidgets,
    pasteWidgets,
    redo,
    selectAllWidgets,
    selectWidget,
    selectedWidgetIds,
    undo,
    ungroupSelectedWidgets,
  ]);

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [contextMenu]);

  if (!activePage) return null;

  const computeResizedBox = (
    box: { x: number; y: number; width: number; height: number },
    dir: ResizeDir,
    dx: number,
    dy: number,
    minW: number,
    minH: number
  ) => {
    let left = box.x;
    let top = box.y;
    let right = box.x + box.width;
    let bottom = box.y + box.height;

    if (dir.includes('w')) {
      left = Math.max(0, Math.min(right - minW, snap(box.x + dx)));
    }
    if (dir.includes('e')) {
      right = Math.min(dims.width, Math.max(left + minW, snap(box.x + box.width + dx)));
    }
    if (dir.includes('n')) {
      top = Math.max(0, Math.min(bottom - minH, snap(box.y + dy)));
    }
    if (dir.includes('s')) {
      bottom = Math.min(dims.height, Math.max(top + minH, snap(box.y + box.height + dy)));
    }

    return {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    };
  };

  const attachDragListeners = () => {
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const dx = (ev.clientX - dragRef.current.startX) / zoom;
      const dy = (ev.clientY - dragRef.current.startY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragRef.current.moved = true;
        if (!dragRef.current.historyCommitted) {
          commitHistorySnapshot();
          dragRef.current.historyCommitted = true;
        }
      }
      if (!dragRef.current.moved) return;

      if (dragRef.current.kind === 'move' && dragRef.current.widget) {
        let effectiveDx = dx;
        let effectiveDy = dy;

        if (ev.shiftKey) {
          if (!dragRef.current.axisLock && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
            dragRef.current.axisLock =
              Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          }
          if (dragRef.current.axisLock === 'x') {
            effectiveDy = 0;
          } else if (dragRef.current.axisLock === 'y') {
            effectiveDx = 0;
          }
        } else {
          dragRef.current.axisLock = null;
        }

        const w = dragRef.current.widget;
        const anchorSnappedX = Math.max(
          0,
          Math.min(dims.width - w.width, snap(w.x + effectiveDx))
        );
        const anchorSnappedY = Math.max(
          0,
          Math.min(dims.height - w.height, snap(w.y + effectiveDy))
        );
        const appliedDx = anchorSnappedX - w.x;
        const appliedDy = anchorSnappedY - w.y;

        if (dragRef.current.movingWidgets.length > 1) {
          moveWidgets(
            dragRef.current.movingWidgets.map((item) => ({
              id: item.id,
              x: Math.max(0, Math.min(dims.width - item.width, item.x + appliedDx)),
              y: Math.max(0, Math.min(dims.height - item.height, item.y + appliedDy)),
            }))
          );
        } else {
          updateWidget(w.id, { x: anchorSnappedX, y: anchorSnappedY }, { skipHistory: true });
        }
      } else if (dragRef.current.kind === 'resize' && dragRef.current.widget && dragRef.current.dir) {
        const w = dragRef.current.widget;
        const nextBox = computeResizedBox(
          { x: w.x, y: w.y, width: w.width, height: w.height },
          dragRef.current.dir,
          dx,
          dy,
          32,
          24
        );
        updateWidget(w.id, nextBox, { skipHistory: true });
      } else if (
        dragRef.current.kind === 'group-resize' &&
        dragRef.current.groupBox &&
        dragRef.current.dir
      ) {
        const orig = dragRef.current.groupBox;
        const nextBox = computeResizedBox(orig, dragRef.current.dir, dx, dy, 48, 32);
        const scaleX = orig.width > 0 ? nextBox.width / orig.width : 1;
        const scaleY = orig.height > 0 ? nextBox.height / orig.height : 1;

        resizeWidgets(
          dragRef.current.movingWidgets.map((item) => ({
            id: item.id,
            x: Math.round(nextBox.x + (item.x - orig.x) * scaleX),
            y: Math.round(nextBox.y + (item.y - orig.y) * scaleY),
            width: Math.max(24, Math.round(item.width * scaleX)),
            height: Math.max(20, Math.round(item.height * scaleY)),
          }))
        );
      }
    };

    const onUp = () => {
      if (dragRef.current?.moved) {
        suppressClickRef.current = true;
      }
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startMove = (e: React.PointerEvent, widget: BulletinWidget) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setContextMenu(null);

    const stateBefore = useEditorStore.getState();
    const alreadySelected = stateBefore.selectedWidgetIds.includes(widget.id);
    const ignoreGroup = e.ctrlKey || e.metaKey;
    toggledInPointerDownRef.current = false;

    if (e.shiftKey && !alreadySelected) {
      selectWidget(widget.id, { additive: true, ignoreGroup });
      toggledInPointerDownRef.current = true;
    } else if (!e.shiftKey && ignoreGroup) {
      selectWidget(widget.id, { ignoreGroup: true });
    } else if (!e.shiftKey && !alreadySelected) {
      selectWidget(widget.id);
    }

    if (widget.locked) return;

    const activeIds =
      e.shiftKey || ignoreGroup || !alreadySelected
        ? useEditorStore.getState().selectedWidgetIds
        : stateBefore.selectedWidgetIds;

    const movingWidgets = activePage.widgets
      .filter((w) => activeIds.includes(w.id) && !w.locked)
      .map((w) => ({
        id: w.id,
        x: w.x,
        y: w.y,
        width: w.width,
        height: w.height,
      }));

    if (movingWidgets.length === 0) return;

    dragRef.current = {
      kind: 'move',
      widget,
      movingWidgets,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      historyCommitted: false,
    };
    attachDragListeners();
  };

  const startSingleResize = (
    dir: ResizeDir,
    e: React.PointerEvent,
    widget: BulletinWidget
  ) => {
    if (e.button !== 0 || widget.locked) return;
    e.stopPropagation();
    setContextMenu(null);

    dragRef.current = {
      kind: 'resize',
      dir,
      widget,
      movingWidgets: [],
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      historyCommitted: false,
    };
    attachDragListeners();
  };

  const startGroupResize = (
    dir: ResizeDir,
    e: React.PointerEvent,
    groupBox: { x: number; y: number; width: number; height: number },
    widgetsToScale: BulletinWidget[]
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setContextMenu(null);

    const unlocked = widgetsToScale.filter((w) => !w.locked);
    if (unlocked.length === 0) return;

    dragRef.current = {
      kind: 'group-resize',
      dir,
      groupBox,
      movingWidgets: unlocked.map((w) => ({
        id: w.id,
        x: w.x,
        y: w.y,
        width: w.width,
        height: w.height,
      })),
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      historyCommitted: false,
    };
    attachDragListeners();
  };

  const startMarquee = (e: React.PointerEvent) => {
    if (e.button !== 0 || !pageRef.current) return;
    setContextMenu(null);

    const rect = pageRef.current.getBoundingClientRect();
    const startX = (e.clientX - rect.left) / zoom;
    const startY = (e.clientY - rect.top) / zoom;
    const baseSelection = e.shiftKey ? [...selectedWidgetIds] : [];
    let didDrag = false;

    const onMove = (ev: PointerEvent) => {
      const curX = (ev.clientX - rect.left) / zoom;
      const curY = (ev.clientY - rect.top) / zoom;
      if (Math.abs(curX - startX) > 4 || Math.abs(curY - startY) > 4) {
        didDrag = true;
      }
      if (!didDrag) return;

      const box: MarqueeRect = {
        x: Math.min(startX, curX),
        y: Math.min(startY, curY),
        width: Math.abs(curX - startX),
        height: Math.abs(curY - startY),
      };
      setMarquee(box);

      const hitIds = activePage.widgets
        .filter((w) => {
          if (w.visible === false) return false;
          return (
            w.x < box.x + box.width &&
            w.x + w.width > box.x &&
            w.y < box.y + box.height &&
            w.y + w.height > box.y
          );
        })
        .map((w) => w.id);

      const merged = Array.from(new Set([...baseSelection, ...hitIds]));
      selectWidgets(merged);
    };

    const onUp = () => {
      if (didDrag) {
        suppressClickRef.current = true;
      }
      setMarquee(null);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const contextWidget = contextMenu?.widgetId
    ? activePage.widgets.find((w) => w.id === contextMenu.widgetId) ?? null
    : null;
  const selectedWidgets = activePage.widgets.filter((w) =>
    selectedWidgetIds.includes(w.id)
  );
  const anyGrouped = selectedWidgets.some((w) => Boolean(w.groupId));

  const groupBoundingBox =
    selectedWidgets.length >= 2
      ? (() => {
          const minX = Math.min(...selectedWidgets.map((w) => w.x));
          const minY = Math.min(...selectedWidgets.map((w) => w.y));
          const maxX = Math.max(...selectedWidgets.map((w) => w.x + w.width));
          const maxY = Math.max(...selectedWidgets.map((w) => w.y + w.height));
          return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
        })()
      : null;

  return (
    <main
      onPointerDown={startMarquee}
      onClick={() => {
        setContextMenu(null);
        if (suppressClickRef.current) {
          suppressClickRef.current = false;
          return;
        }
        selectWidget(null);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY, widgetId: null });
      }}
      className="flex-1 overflow-auto bg-slate-100 p-8 flex items-start justify-center relative select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle, #cbd5e1 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <div
        style={{
          width: dims.width * zoom,
          height: dims.height * zoom,
        }}
        className="relative shrink-0"
      >
        <div
          ref={pageRef}
          style={{
            width: dims.width,
            height: dims.height,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            backgroundColor: activePage.backgroundColor || '#FFFFFF',
          }}
          className="relative shadow-lg border border-slate-300 overflow-hidden"
        >
          {activePage.widgets.map((widget) => {
            const isSelected = selectedWidgetIds.includes(widget.id);
            const isPrimarySelected = widget.id === selectedWidgetId;
            const isLocked = Boolean(widget.locked);
            const isHidden = widget.visible === false;

            return (
              <div
                key={widget.id}
                onPointerDown={(e) => startMove(e, widget)}
                onClick={(e) => {
                  e.stopPropagation();
                  setContextMenu(null);
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    toggledInPointerDownRef.current = false;
                    return;
                  }
                  if (toggledInPointerDownRef.current) {
                    toggledInPointerDownRef.current = false;
                    return;
                  }
                  if (e.shiftKey) {
                    selectWidget(widget.id, {
                      additive: true,
                      ignoreGroup: e.ctrlKey || e.metaKey,
                    });
                  } else {
                    selectWidget(widget.id, { ignoreGroup: e.ctrlKey || e.metaKey });
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!selectedWidgetIds.includes(widget.id)) {
                    selectWidget(widget.id);
                  }
                  setContextMenu({ x: e.clientX, y: e.clientY, widgetId: widget.id });
                }}
                style={{
                  position: 'absolute',
                  left: widget.x,
                  top: widget.y,
                  width: widget.width,
                  height: widget.height,
                  zIndex: widget.zIndex,
                }}
                className={`group select-none ${
                  isLocked ? 'cursor-not-allowed' : 'cursor-move'
                } ${isHidden ? 'opacity-20' : ''} ${
                  isSelected
                    ? isLocked
                      ? 'ring-2 ring-amber-500 ring-offset-1'
                      : 'ring-2 ring-blue-600 ring-offset-1'
                    : isLocked
                      ? 'ring-1 ring-amber-400/60 border border-dashed border-amber-400/70'
                      : 'hover:ring-1 hover:ring-blue-400'
                }`}
              >
                <div className="w-full h-full pointer-events-none">
                  <WidgetRenderer
                    widget={widget}
                    theme={theme}
                    mode="editor"
                    pageMarkerPrefix={activePage.markerPrefix}
                  />
                </div>

                {isLocked && (
                  <div
                    title="Módulo bloqueado"
                    className="absolute top-1.5 right-1.5 p-1 rounded bg-amber-50/90 border border-amber-200 text-amber-600 pointer-events-none shadow-2xs"
                  >
                    <Lock className="w-3 h-3" />
                  </div>
                )}

                {isSelected && isPrimarySelected && (
                  <div
                    className={`absolute left-0 flex items-center gap-1.5 whitespace-nowrap bg-slate-900 text-white text-[10px] font-medium px-2 py-0.5 rounded shadow-sm z-40 ${
                      widget.y < 36 ? 'top-full mt-2' : 'bottom-full mb-2'
                    }`}
                  >
                    {isLocked && <Lock className="w-2.5 h-2.5 text-amber-300 shrink-0" />}
                    <span className="max-w-[120px] truncate">{widget.name}</span>
                    {widget.markerKey && (
                      <span className="text-blue-300 font-mono max-w-[160px] truncate">
                        [{resolveMarkerKey(widget.markerKey, activePage.markerPrefix)}]
                      </span>
                    )}
                    {selectedWidgetIds.length > 1 && (
                      <span className="text-slate-300 shrink-0">
                        (+{selectedWidgetIds.length - 1})
                      </span>
                    )}
                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteWidget(widget.id);
                      }}
                      title="Remover módulo"
                      className="ml-0.5 text-red-300 hover:text-red-100 shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {isSelected && !isLocked && selectedWidgetIds.length === 1 && (
                  <ResizeHandles
                    onStart={(dir, e) => startSingleResize(dir, e, widget)}
                  />
                )}
              </div>
            );
          })}

          {/* Bounding box conjunto para escalonar múltiplos módulos juntos */}
          {groupBoundingBox && (
            <div
              style={{
                position: 'absolute',
                left: groupBoundingBox.x,
                top: groupBoundingBox.y,
                width: groupBoundingBox.width,
                height: groupBoundingBox.height,
                zIndex: 999,
              }}
              className="pointer-events-none border border-dashed border-blue-500"
            >
              <div className="pointer-events-auto">
                <ResizeHandles
                  onStart={(dir, e) =>
                    startGroupResize(dir, e, groupBoundingBox, selectedWidgets)
                  }
                />
              </div>
            </div>
          )}

          {/* Caixa de seleção (Marquee) */}
          {marquee && (
            <div
              style={{
                position: 'absolute',
                left: marquee.x,
                top: marquee.y,
                width: marquee.width,
                height: marquee.height,
                zIndex: 1000,
              }}
              className="pointer-events-none border border-blue-500 bg-blue-500/15"
            />
          )}

          {activePage.widgets.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 pointer-events-none">
              <p className="text-sm font-medium">Página em branco</p>
              <p className="text-xs mt-1">
                Clique nos módulos à esquerda para montar seu boletim
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Menu de Contexto Customizado (Botão Direito) */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: 'fixed',
            left: Math.min(contextMenu.x, window.innerWidth - 220),
            top: Math.min(contextMenu.y, window.innerHeight - 300),
          }}
          className="z-50 w-52 rounded-xl border border-slate-200 bg-white py-1.5 shadow-xl text-xs text-slate-800"
        >
          {contextWidget ? (
            <>
              <button
                type="button"
                onClick={() => {
                  duplicateSelectedWidgets();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100"
              >
                <span className="inline-flex items-center gap-2">
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  Duplicar
                </span>
                <span className="text-[10px] text-slate-400">Ctrl+D</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  copySelectedWidgets();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100"
              >
                <span className="inline-flex items-center gap-2">
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  Copiar
                </span>
                <span className="text-[10px] text-slate-400">Ctrl+C</span>
              </button>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  reorderWidgetLayer(contextWidget.id, 'top');
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100"
              >
                <ArrowUpToLine className="w-3.5 h-3.5 text-slate-500" />
                Trazer para frente
              </button>

              <button
                type="button"
                onClick={() => {
                  reorderWidgetLayer(contextWidget.id, 'bottom');
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100"
              >
                <ArrowDownToLine className="w-3.5 h-3.5 text-slate-500" />
                Enviar para trás
              </button>

              {selectedWidgetIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => {
                    groupSelectedWidgets();
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100"
                >
                  <span className="inline-flex items-center gap-2">
                    <Group className="w-3.5 h-3.5 text-slate-500" />
                    Agrupar
                  </span>
                  <span className="text-[10px] text-slate-400">Ctrl+G</span>
                </button>
              )}

              {anyGrouped && (
                <button
                  type="button"
                  onClick={() => {
                    ungroupSelectedWidgets();
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100"
                >
                  <span className="inline-flex items-center gap-2">
                    <Ungroup className="w-3.5 h-3.5 text-slate-500" />
                    Desagrupar
                  </span>
                  <span className="text-[10px] text-slate-400">Ctrl+Shift+G</span>
                </button>
              )}

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  updateWidget(contextWidget.id, { locked: !contextWidget.locked });
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100"
              >
                {contextWidget.locked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-amber-600" />
                    Desbloquear
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    Bloquear
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  updateWidget(contextWidget.id, {
                    visible: contextWidget.visible === false,
                  });
                  setContextMenu(null);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-slate-100"
              >
                <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                {contextWidget.visible === false ? 'Mostrar camada' : 'Ocultar camada'}
              </button>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                onClick={() => {
                  deleteSelectedWidgets();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 text-red-600 hover:bg-red-50"
              >
                <span className="inline-flex items-center gap-2">
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir
                </span>
                <span className="text-[10px] text-red-400">Del</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={clipboard.length === 0}
                onClick={() => {
                  pasteWidgets();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40"
              >
                <span className="inline-flex items-center gap-2">
                  <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" />
                  Colar
                </span>
                <span className="text-[10px] text-slate-400">Ctrl+V</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  selectAllWidgets();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100"
              >
                <span>Selecionar tudo</span>
                <span className="text-[10px] text-slate-400">Ctrl+A</span>
              </button>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                disabled={history.past.length === 0}
                onClick={() => {
                  undo();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40"
              >
                <span className="inline-flex items-center gap-2">
                  <Undo2 className="w-3.5 h-3.5 text-slate-500" />
                  Desfazer
                </span>
                <span className="text-[10px] text-slate-400">Ctrl+Z</span>
              </button>

              <button
                type="button"
                disabled={history.future.length === 0}
                onClick={() => {
                  redo();
                  setContextMenu(null);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40"
              >
                <span className="inline-flex items-center gap-2">
                  <Redo2 className="w-3.5 h-3.5 text-slate-500" />
                  Refazer
                </span>
                <span className="text-[10px] text-slate-400">Ctrl+Y</span>
              </button>
            </>
          )}
        </div>
      )}
    </main>
  );
}
