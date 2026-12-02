import { create } from 'zustand';
import {
  DEFAULT_THEME,
  PAGE_DIMENSIONS,
  type BulletinPage,
  type BulletinTheme,
  type BulletinWidget,
  type PageSize,
  type WidgetConfig,
  type WidgetType,
} from '@/types/bulletin';
import { createDefaultWidget } from '@/lib/presets/defaultWidgets';

const MAX_HISTORY = 20;

export interface EditorSnapshot {
  templateName: string;
  pageSize: PageSize;
  theme: BulletinTheme;
  pages: BulletinPage[];
  activePageId: string;
}

export interface LoadTemplatePayload {
  templateId?: string | null;
  templateName: string;
  pageSize: PageSize;
  theme?: BulletinTheme;
  pages: BulletinPage[];
  activePageId?: string;
}

export interface EditorState {
  templateId: string | null;
  templateName: string;
  pageSize: PageSize;
  theme: BulletinTheme;
  pages: BulletinPage[];
  activePageId: string;
  selectedWidgetId: string | null;
  selectedWidgetIds: string[];
  zoom: number;
  clipboard: BulletinWidget[];
  isDirty: boolean;
  history: {
    past: EditorSnapshot[];
    future: EditorSnapshot[];
  };

  loadTemplate: (payload: LoadTemplatePayload) => void;
  markClean: () => void;
  commitHistorySnapshot: () => void;
  setTemplateName: (name: string) => void;
  setPageSize: (pageSize: PageSize) => void;
  setTheme: (themePatch: Partial<BulletinTheme>) => void;
  setZoom: (zoom: number) => void;
  addPage: () => void;
  updatePage: (
    pageId: string,
    patch: Partial<Pick<BulletinPage, 'title' | 'markerPrefix' | 'backgroundColor'>>
  ) => void;
  duplicatePage: (pageId: string) => void;
  deletePage: (pageId: string) => void;
  reorderPages: (fromIndex: number, toIndex: number) => void;
  setActivePage: (pageId: string) => void;
  addWidget: (type: WidgetType) => void;
  selectWidget: (
    widgetId: string | null,
    options?: { additive?: boolean; ignoreGroup?: boolean }
  ) => void;
  selectWidgets: (widgetIds: string[]) => void;
  updateWidget: (
    widgetId: string,
    patch: Partial<Omit<BulletinWidget, 'id' | 'type'>>,
    options?: { skipHistory?: boolean }
  ) => void;
  moveWidgets: (updates: Array<{ id: string; x: number; y: number }>) => void;
  resizeWidgets: (
    updates: Array<{ id: string; x: number; y: number; width: number; height: number }>
  ) => void;
  groupSelectedWidgets: () => void;
  ungroupSelectedWidgets: () => void;
  alignSelectedWidgets: (
    mode: 'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'
  ) => void;
  distributeSelectedWidgets: (axis: 'horizontal' | 'vertical') => void;
  reorderWidgetLayer: (
    widgetId: string,
    direction: 'up' | 'down' | 'top' | 'bottom'
  ) => void;
  updateWidgetConfig: (widgetId: string, configPatch: Partial<WidgetConfig>) => void;
  updateWidgetsConfig: (widgetIds: string[], configPatch: Partial<WidgetConfig>) => void;
  deleteWidget: (widgetId: string) => void;
  selectAllWidgets: () => void;
  copySelectedWidgets: () => void;
  pasteWidgets: () => void;
  duplicateSelectedWidgets: () => void;
  deleteSelectedWidgets: () => void;
  undo: () => void;
  redo: () => void;
}

function createInitialPage(): BulletinPage {
  return {
    id: 'page-1',
    title: 'Página 1',
    order: 0,
    backgroundColor: '#FFFFFF',
    widgets: [],
  };
}

function clonePages(pages: BulletinPage[]): BulletinPage[] {
  return structuredClone(pages);
}

function takeSnapshot(state: EditorState): EditorSnapshot {
  return {
    templateName: state.templateName,
    pageSize: state.pageSize,
    theme: { ...state.theme },
    pages: clonePages(state.pages),
    activePageId: state.activePageId,
  };
}

function pushHistory(state: EditorState): EditorState['history'] {
  const snapshot = takeSnapshot(state);
  const past = [...state.history.past, snapshot].slice(-MAX_HISTORY);
  return {
    past,
    future: [],
  };
}

export const useEditorStore = create<EditorState>((set) => ({
  templateId: null,
  templateName: 'Novo Boletim',
  pageSize: 'A4_LANDSCAPE',
  theme: { ...DEFAULT_THEME },
  pages: [createInitialPage()],
  activePageId: 'page-1',
  selectedWidgetId: null,
  selectedWidgetIds: [],
  zoom: 1,
  clipboard: [],
  isDirty: false,
  history: {
    past: [],
    future: [],
  },

  loadTemplate: (payload) =>
    set(() => {
      const normalizedPages =
        payload.pages.length > 0 ? clonePages(payload.pages) : [createInitialPage()];
      const activePageId =
        payload.activePageId &&
        normalizedPages.some((p) => p.id === payload.activePageId)
          ? payload.activePageId
          : normalizedPages[0].id;

      return {
        templateId: payload.templateId ?? null,
        templateName: payload.templateName,
        pageSize: payload.pageSize,
        theme: payload.theme ? { ...payload.theme } : { ...DEFAULT_THEME },
        pages: normalizedPages,
        activePageId,
        selectedWidgetId: null,
        selectedWidgetIds: [],
        isDirty: false,
        history: { past: [], future: [] },
      };
    }),

  markClean: () => set({ isDirty: false }),

  commitHistorySnapshot: () =>
    set((state) => ({
      history: pushHistory(state),
      isDirty: true,
    })),

  setTemplateName: (name) =>
    set((state) => ({
      history: pushHistory(state),
      templateName: name,
      isDirty: true,
    })),

  setPageSize: (pageSize) =>
    set((state) => ({
      history: pushHistory(state),
      pageSize,
      isDirty: true,
    })),

  setTheme: (themePatch) =>
    set((state) => ({
      history: pushHistory(state),
      theme: { ...state.theme, ...themePatch },
      isDirty: true,
    })),

  setZoom: (zoom) =>
    set(() => ({
      zoom: Math.min(2, Math.max(0.25, Number(zoom.toFixed(2)))),
    })),

  addPage: () =>
    set((state) => {
      const nextOrder = state.pages.length;
      const newPage: BulletinPage = {
        id: `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title: `Página ${nextOrder + 1}`,
        order: nextOrder,
        backgroundColor: '#FFFFFF',
        widgets: [],
      };
      return {
        history: pushHistory(state),
        pages: [...state.pages, newPage],
        activePageId: newPage.id,
        selectedWidgetId: null,
        selectedWidgetIds: [],
        isDirty: true,
      };
    }),

  updatePage: (pageId, patch) =>
    set((state) => ({
      history: pushHistory(state),
      pages: state.pages.map((p) => (p.id === pageId ? { ...p, ...patch } : p)),
      isDirty: true,
    })),

  duplicatePage: (pageId) =>
    set((state) => {
      const idx = state.pages.findIndex((p) => p.id === pageId);
      if (idx === -1) return state;
      const source = clonePages([state.pages[idx]])[0];
      const newPageId = `page-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const clonedWidgets = source.widgets.map((w, wIdx) => ({
        ...w,
        id: `w-${Date.now().toString(36)}-${wIdx}-${Math.random().toString(36).slice(2, 5)}`,
      }));
      const duplicated: BulletinPage = {
        ...source,
        id: newPageId,
        title: `${source.title} (Cópia)`,
        widgets: clonedWidgets,
      };
      const nextPages = [...state.pages];
      nextPages.splice(idx + 1, 0, duplicated);
      return {
        history: pushHistory(state),
        pages: nextPages.map((p, i) => ({ ...p, order: i })),
        activePageId: newPageId,
        selectedWidgetId: null,
        selectedWidgetIds: [],
        isDirty: true,
      };
    }),

  deletePage: (pageId) =>
    set((state) => {
      if (state.pages.length <= 1) return state;

      const filtered = state.pages
        .filter((p) => p.id !== pageId)
        .map((p, idx) => ({ ...p, order: idx }));

      const nextActivePageId =
        state.activePageId === pageId ? filtered[0].id : state.activePageId;

      const activeWidgets =
        filtered.find((p) => p.id === nextActivePageId)?.widgets ?? [];
      const validIds = new Set(activeWidgets.map((w) => w.id));
      const nextSelectedIds = state.selectedWidgetIds.filter((id) => validIds.has(id));

      return {
        history: pushHistory(state),
        pages: filtered,
        activePageId: nextActivePageId,
        selectedWidgetIds: nextSelectedIds,
        selectedWidgetId: nextSelectedIds[0] ?? null,
        isDirty: true,
      };
    }),

  reorderPages: (fromIndex, toIndex) =>
    set((state) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= state.pages.length ||
        toIndex >= state.pages.length ||
        fromIndex === toIndex
      ) {
        return state;
      }
      const nextPages = [...state.pages];
      const [moved] = nextPages.splice(fromIndex, 1);
      nextPages.splice(toIndex, 0, moved);
      return {
        history: pushHistory(state),
        pages: nextPages.map((p, i) => ({ ...p, order: i })),
        isDirty: true,
      };
    }),

  setActivePage: (pageId) =>
    set((state) => {
      if (!state.pages.some((p) => p.id === pageId)) return state;
      return {
        activePageId: pageId,
        selectedWidgetId: null,
        selectedWidgetIds: [],
      };
    }),

  addWidget: (type) =>
    set((state) => {
      const activeIndex = state.pages.findIndex((p) => p.id === state.activePageId);
      if (activeIndex === -1) return state;

      const activePage = state.pages[activeIndex];
      const newWidget = createDefaultWidget(type, activePage.widgets.length);

      const updatedPages = state.pages.map((page, idx) =>
        idx === activeIndex
          ? { ...page, widgets: [...page.widgets, newWidget] }
          : page
      );

      return {
        history: pushHistory(state),
        pages: updatedPages,
        selectedWidgetId: newWidget.id,
        selectedWidgetIds: [newWidget.id],
        isDirty: true,
      };
    }),

  selectWidget: (widgetId, options) =>
    set((state) => {
      if (widgetId === null) {
        return {
          selectedWidgetIds: [],
          selectedWidgetId: null,
        };
      }

      if (options?.additive) {
        const exists = state.selectedWidgetIds.includes(widgetId);
        const nextIds = exists
          ? state.selectedWidgetIds.filter((id) => id !== widgetId)
          : [...state.selectedWidgetIds, widgetId];
        return {
          selectedWidgetIds: nextIds,
          selectedWidgetId: nextIds[0] ?? null,
        };
      }

      const activeWidgets =
        state.pages.find((p) => p.id === state.activePageId)?.widgets ?? [];
      const target = activeWidgets.find((w) => w.id === widgetId);

      if (target?.groupId && !options?.ignoreGroup) {
        const groupIds = activeWidgets
          .filter((w) => w.groupId === target.groupId)
          .map((w) => w.id);
        const nextIds = groupIds.length > 0 ? groupIds : [widgetId];
        return {
          selectedWidgetIds: nextIds,
          selectedWidgetId: nextIds[0] ?? null,
        };
      }

      return {
        selectedWidgetIds: [widgetId],
        selectedWidgetId: widgetId,
      };
    }),

  updateWidget: (widgetId, patch, options) =>
    set((state) => {
      let changed = false;
      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          if (widget.id !== widgetId) return widget;
          changed = true;
          return {
            ...widget,
            ...patch,
            config: patch.config ? { ...widget.config, ...patch.config } : widget.config,
          };
        });
        return changed ? { ...page, widgets: nextWidgets } : page;
      });

      if (!changed) return state;

      return {
        ...(options?.skipHistory ? {} : { history: pushHistory(state) }),
        pages: updatedPages,
        isDirty: true,
      };
    }),

  updateWidgetsConfig: (widgetIds, configPatch) =>
    set((state) => {
      if (widgetIds.length === 0) return state;
      const targetSet = new Set(widgetIds);
      let changed = false;
      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          if (!targetSet.has(widget.id)) return widget;
          changed = true;
          return {
            ...widget,
            config: {
              ...widget.config,
              ...configPatch,
            },
          };
        });
        return changed ? { ...page, widgets: nextWidgets } : page;
      });

      if (!changed) return state;

      return {
        history: pushHistory(state),
        pages: updatedPages,
        isDirty: true,
      };
    }),

  updateWidgetConfig: (widgetId, configPatch) =>
    set((state) => {
      let changed = false;
      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          if (widget.id !== widgetId) return widget;
          changed = true;
          return {
            ...widget,
            config: {
              ...widget.config,
              ...configPatch,
            },
          };
        });
        return changed ? { ...page, widgets: nextWidgets } : page;
      });

      if (!changed) return state;

      return {
        history: pushHistory(state),
        pages: updatedPages,
        isDirty: true,
      };
    }),


  selectWidgets: (widgetIds) =>
    set(() => ({
      selectedWidgetIds: widgetIds,
      selectedWidgetId: widgetIds[0] ?? null,
    })),

  moveWidgets: (updates) =>
    set((state) => {
      if (updates.length === 0) return state;
      const updateMap = new Map(updates.map((u) => [u.id, u]));
      let changed = false;

      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          const nextPos = updateMap.get(widget.id);
          if (!nextPos) return widget;
          if (widget.x === nextPos.x && widget.y === nextPos.y) return widget;
          changed = true;
          return {
            ...widget,
            x: nextPos.x,
            y: nextPos.y,
          };
        });
        return changed ? { ...page, widgets: nextWidgets } : page;
      });

      if (!changed) return state;
      return { pages: updatedPages, isDirty: true };
    }),

  resizeWidgets: (updates) =>
    set((state) => {
      if (updates.length === 0) return state;
      const updateMap = new Map(updates.map((u) => [u.id, u]));
      let changed = false;

      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          const next = updateMap.get(widget.id);
          if (!next) return widget;
          if (
            widget.x === next.x &&
            widget.y === next.y &&
            widget.width === next.width &&
            widget.height === next.height
          ) {
            return widget;
          }
          changed = true;
          return {
            ...widget,
            x: next.x,
            y: next.y,
            width: next.width,
            height: next.height,
          };
        });
        return changed ? { ...page, widgets: nextWidgets } : page;
      });

      if (!changed) return state;
      return { pages: updatedPages, isDirty: true };
    }),

  groupSelectedWidgets: () =>
    set((state) => {
      if (state.selectedWidgetIds.length < 2) return state;
      const selectedSet = new Set(state.selectedWidgetIds);
      const groupId = `grp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      let count = 0;

      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          if (!selectedSet.has(widget.id)) return widget;
          count += 1;
          return { ...widget, groupId };
        });
        return count >= 2 ? { ...page, widgets: nextWidgets } : page;
      });

      if (count < 2) return state;

      return {
        history: pushHistory(state),
        pages: updatedPages,
        isDirty: true,
      };
    }),

  ungroupSelectedWidgets: () =>
    set((state) => {
      if (state.selectedWidgetIds.length === 0) return state;
      const selectedSet = new Set(state.selectedWidgetIds);
      let changed = false;

      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          if (!selectedSet.has(widget.id) || widget.groupId === undefined) {
            return widget;
          }
          changed = true;
          const { groupId: _removed, ...rest } = widget;
          return rest;
        });
        return changed ? { ...page, widgets: nextWidgets } : page;
      });

      if (!changed) return state;

      return {
        history: pushHistory(state),
        pages: updatedPages,
        isDirty: true,
      };
    }),


  alignSelectedWidgets: (mode) =>
    set((state) => {
      const activePage = state.pages.find((p) => p.id === state.activePageId);
      if (!activePage) return state;

      const dims = PAGE_DIMENSIONS[state.pageSize];
      const selectedSet = new Set(state.selectedWidgetIds);
      const targetWidgets =
        state.selectedWidgetIds.length === 0
          ? activePage.widgets.filter((w) => !w.locked)
          : activePage.widgets.filter((w) => selectedSet.has(w.id) && !w.locked);

      if (targetWidgets.length === 0) return state;

      const unitMap = new Map<string, BulletinWidget[]>();
      for (const w of targetWidgets) {
        const uKey = w.groupId ? `grp:${w.groupId}` : `w:${w.id}`;
        if (!unitMap.has(uKey)) unitMap.set(uKey, []);
        unitMap.get(uKey)!.push(w);
      }

      const units = Array.from(unitMap.entries()).map(([key, members]) => {
        const minX = Math.min(...members.map((m) => m.x));
        const minY = Math.min(...members.map((m) => m.y));
        const maxX = Math.max(...members.map((m) => m.x + m.width));
        const maxY = Math.max(...members.map((m) => m.y + m.height));
        return {
          key,
          members,
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        };
      });

      const hasMultiUnits = state.selectedWidgetIds.length > 0 && units.length >= 2;
      const firstId = state.selectedWidgetIds[0];
      const anchorUnit = hasMultiUnits
        ? units.find((u) => u.members.some((m) => m.id === firstId)) ?? units[0]
        : null;

      const refX = anchorUnit ? anchorUnit.x : 0;
      const refY = anchorUnit ? anchorUnit.y : 0;
      const refW = anchorUnit ? anchorUnit.width : dims.width;
      const refH = anchorUnit ? anchorUnit.height : dims.height;

      const deltaMap = new Map<string, { dx: number; dy: number }>();
      for (const unit of units) {
        let nextX = unit.x;
        let nextY = unit.y;
        if (mode === 'left') nextX = refX;
        else if (mode === 'right') nextX = refX + refW - unit.width;
        else if (mode === 'centerX') nextX = Math.round(refX + (refW - unit.width) / 2);
        else if (mode === 'top') nextY = refY;
        else if (mode === 'bottom') nextY = refY + refH - unit.height;
        else if (mode === 'centerY') nextY = Math.round(refY + (refH - unit.height) / 2);

        const dx = nextX - unit.x;
        const dy = nextY - unit.y;
        if (dx !== 0 || dy !== 0) {
          for (const m of unit.members) {
            deltaMap.set(m.id, { dx, dy });
          }
        }
      }

      if (deltaMap.size === 0) return state;

      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        return {
          ...page,
          widgets: page.widgets.map((widget) => {
            const delta = deltaMap.get(widget.id);
            if (!delta) return widget;
            return {
              ...widget,
              x: widget.x + delta.dx,
              y: widget.y + delta.dy,
            };
          }),
        };
      });

      return {
        history: pushHistory(state),
        pages: updatedPages,
        isDirty: true,
      };
    }),

  distributeSelectedWidgets: (axis) =>
    set((state) => {
      if (state.selectedWidgetIds.length < 2) return state;
      const activePage = state.pages.find((p) => p.id === state.activePageId);
      if (!activePage) return state;

      const dims = PAGE_DIMENSIONS[state.pageSize];
      const selectedSet = new Set(state.selectedWidgetIds);
      const selectedWidgets = activePage.widgets.filter(
        (w) => selectedSet.has(w.id) && !w.locked
      );
      if (selectedWidgets.length === 0) return state;

      const unitMap = new Map<string, BulletinWidget[]>();
      for (const w of selectedWidgets) {
        const uKey = w.groupId ? `grp:${w.groupId}` : `w:${w.id}`;
        if (!unitMap.has(uKey)) unitMap.set(uKey, []);
        unitMap.get(uKey)!.push(w);
      }

      const units = Array.from(unitMap.entries()).map(([key, members]) => {
        const minX = Math.min(...members.map((m) => m.x));
        const minY = Math.min(...members.map((m) => m.y));
        const maxX = Math.max(...members.map((m) => m.x + m.width));
        const maxY = Math.max(...members.map((m) => m.y + m.height));
        return {
          key,
          members,
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        };
      });

      if (units.length < 2) return state;

      const sorted = [...units].sort((a, b) =>
        axis === 'horizontal' ? a.x - b.x : a.y - b.y
      );

      const unitDeltaMap = new Map<string, number>();
      if (sorted.length === 2) {
        if (axis === 'horizontal') {
          const gap = (dims.width - sorted[0].width - sorted[1].width) / 3;
          unitDeltaMap.set(sorted[0].key, Math.round(gap) - sorted[0].x);
          unitDeltaMap.set(
            sorted[1].key,
            Math.round(gap * 2 + sorted[0].width) - sorted[1].x
          );
        } else {
          const gap = (dims.height - sorted[0].height - sorted[1].height) / 3;
          unitDeltaMap.set(sorted[0].key, Math.round(gap) - sorted[0].y);
          unitDeltaMap.set(
            sorted[1].key,
            Math.round(gap * 2 + sorted[0].height) - sorted[1].y
          );
        }
      } else if (axis === 'horizontal') {
        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        const totalSpan = last.x + last.width - first.x;
        const totalWidths = sorted.reduce((sum, u) => sum + u.width, 0);
        const gap = (totalSpan - totalWidths) / (sorted.length - 1);
        let cursor = first.x + first.width + gap;
        for (let i = 1; i < sorted.length - 1; i += 1) {
          unitDeltaMap.set(sorted[i].key, Math.round(cursor) - sorted[i].x);
          cursor += sorted[i].width + gap;
        }
      } else {
        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        const totalSpan = last.y + last.height - first.y;
        const totalHeights = sorted.reduce((sum, u) => sum + u.height, 0);
        const gap = (totalSpan - totalHeights) / (sorted.length - 1);
        let cursor = first.y + first.height + gap;
        for (let i = 1; i < sorted.length - 1; i += 1) {
          unitDeltaMap.set(sorted[i].key, Math.round(cursor) - sorted[i].y);
          cursor += sorted[i].height + gap;
        }
      }

      const memberDeltaMap = new Map<string, number>();
      for (const unit of sorted) {
        const d = unitDeltaMap.get(unit.key);
        if (d) {
          for (const m of unit.members) {
            memberDeltaMap.set(m.id, d);
          }
        }
      }

      if (memberDeltaMap.size === 0) return state;

      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        return {
          ...page,
          widgets: page.widgets.map((widget) => {
            const d = memberDeltaMap.get(widget.id);
            if (!d) return widget;
            return axis === 'horizontal'
              ? { ...widget, x: widget.x + d }
              : { ...widget, y: widget.y + d };
          }),
        };
      });

      return {
        history: pushHistory(state),
        pages: updatedPages,
        isDirty: true,
      };
    }),


  reorderWidgetLayer: (widgetId, direction) =>
    set((state) => {
      const activePage = state.pages.find((p) => p.id === state.activePageId);
      if (!activePage) return state;

      const sorted = [...activePage.widgets].sort(
        (a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0)
      );
      const currentIdx = sorted.findIndex((w) => w.id === widgetId);
      if (currentIdx === -1) return state;

      let targetIdx = currentIdx;
      if (direction === 'up') targetIdx = Math.min(sorted.length - 1, currentIdx + 1);
      else if (direction === 'down') targetIdx = Math.max(0, currentIdx - 1);
      else if (direction === 'top') targetIdx = sorted.length - 1;
      else if (direction === 'bottom') targetIdx = 0;

      const reordered = [...sorted];
      const [moved] = reordered.splice(currentIdx, 1);
      reordered.splice(targetIdx, 0, moved);

      const zIndexMap = new Map<string, number>();
      reordered.forEach((w, idx) => {
        zIndexMap.set(w.id, idx + 1);
      });

      let changed = false;
      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.map((widget) => {
          const nextZ = zIndexMap.get(widget.id) ?? widget.zIndex;
          if (widget.zIndex === nextZ) return widget;
          changed = true;
          return { ...widget, zIndex: nextZ };
        });
        return changed ? { ...page, widgets: nextWidgets } : page;
      });

      if (!changed) return state;

      return {
        history: pushHistory(state),
        pages: updatedPages,
        isDirty: true,
      };
    }),


  deleteWidget: (widgetId) =>
    set((state) => {
      let changed = false;
      const updatedPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const nextWidgets = page.widgets.filter((w) => w.id !== widgetId);
        if (nextWidgets.length !== page.widgets.length) {
          changed = true;
          return { ...page, widgets: nextWidgets };
        }
        return page;
      });

      if (!changed) return state;

      const nextSelectedIds = state.selectedWidgetIds.filter((id) => id !== widgetId);

      return {
        history: pushHistory(state),
        pages: updatedPages,
        selectedWidgetIds: nextSelectedIds,
        selectedWidgetId: nextSelectedIds[0] ?? null,
        isDirty: true,
      };
    }),

  selectAllWidgets: () =>
    set((state) => {
      const page = state.pages.find((p) => p.id === state.activePageId);
      if (!page) return state;
      const ids = page.widgets.filter((w) => w.visible !== false).map((w) => w.id);
      return {
        selectedWidgetIds: ids,
        selectedWidgetId: ids[0] ?? null,
      };
    }),

  copySelectedWidgets: () =>
    set((state) => {
      const page = state.pages.find((p) => p.id === state.activePageId);
      if (!page || state.selectedWidgetIds.length === 0) return state;
      const copied = clonePages([
        {
          ...page,
          widgets: page.widgets.filter((w) =>
            state.selectedWidgetIds.includes(w.id)
          ),
        },
      ])[0].widgets;
      return { clipboard: copied };
    }),

  pasteWidgets: () =>
    set((state) => {
      if (state.clipboard.length === 0) return state;
      const page = state.pages.find((p) => p.id === state.activePageId);
      if (!page) return state;
      const maxZ = page.widgets.reduce((m, w) => Math.max(m, w.zIndex), 0);
      const cloned = clonePages([{ ...page, widgets: state.clipboard }])[0].widgets;
      const newIds: string[] = [];
      const pasted = cloned.map((w, idx) => {
        const newId = `w-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
        newIds.push(newId);
        return {
          ...w,
          id: newId,
          x: w.x + 16,
          y: w.y + 16,
          zIndex: maxZ + idx + 1,
          groupId: undefined,
        };
      });
      return {
        history: pushHistory(state),
        pages: state.pages.map((p) =>
          p.id === state.activePageId
            ? { ...p, widgets: [...p.widgets, ...pasted] }
            : p
        ),
        selectedWidgetIds: newIds,
        selectedWidgetId: newIds[0] ?? null,
        isDirty: true,
      };
    }),

  duplicateSelectedWidgets: () =>
    set((state) => {
      const page = state.pages.find((p) => p.id === state.activePageId);
      if (!page || state.selectedWidgetIds.length === 0) return state;
      const targets = clonePages([
        {
          ...page,
          widgets: page.widgets.filter((w) =>
            state.selectedWidgetIds.includes(w.id)
          ),
        },
      ])[0].widgets;
      const maxZ = page.widgets.reduce((m, w) => Math.max(m, w.zIndex), 0);
      const newIds: string[] = [];
      const duplicated = targets.map((w, idx) => {
        const newId = `w-${Date.now().toString(36)}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
        newIds.push(newId);
        return {
          ...w,
          id: newId,
          name: `${w.name} (Cópia)`,
          x: w.x + 16,
          y: w.y + 16,
          zIndex: maxZ + idx + 1,
          groupId: undefined,
        };
      });
      return {
        history: pushHistory(state),
        pages: state.pages.map((p) =>
          p.id === state.activePageId
            ? { ...p, widgets: [...p.widgets, ...duplicated] }
            : p
        ),
        selectedWidgetIds: newIds,
        selectedWidgetId: newIds[0] ?? null,
        isDirty: true,
      };
    }),

  deleteSelectedWidgets: () =>
    set((state) => {
      const page = state.pages.find((p) => p.id === state.activePageId);
      if (!page || state.selectedWidgetIds.length === 0) return state;
      const toDelete = new Set(
        page.widgets
          .filter((w) => state.selectedWidgetIds.includes(w.id) && !w.locked)
          .map((w) => w.id)
      );
      if (toDelete.size === 0) return state;
      return {
        history: pushHistory(state),
        pages: state.pages.map((p) =>
          p.id === state.activePageId
            ? { ...p, widgets: p.widgets.filter((w) => !toDelete.has(w.id)) }
            : p
        ),
        selectedWidgetIds: [],
        selectedWidgetId: null,
        isDirty: true,
      };
    }),

  undo: () =>
    set((state) => {
      if (state.history.past.length === 0) return state;

      const previous = state.history.past[state.history.past.length - 1];
      const nextPast = state.history.past.slice(0, -1);
      const currentSnapshot = takeSnapshot(state);
      const nextFuture = [currentSnapshot, ...state.history.future].slice(0, MAX_HISTORY);

      return {
        templateName: previous.templateName,
        pageSize: previous.pageSize,
        theme: { ...previous.theme },
        pages: clonePages(previous.pages),
        activePageId: previous.activePageId,
        selectedWidgetId: null,
        selectedWidgetIds: [],
        isDirty: true,
        history: {
          past: nextPast,
          future: nextFuture,
        },
      };
    }),

  redo: () =>
    set((state) => {
      if (state.history.future.length === 0) return state;

      const next = state.history.future[0];
      const nextFuture = state.history.future.slice(1);
      const currentSnapshot = takeSnapshot(state);
      const nextPast = [...state.history.past, currentSnapshot].slice(-MAX_HISTORY);

      return {
        templateName: next.templateName,
        pageSize: next.pageSize,
        theme: { ...next.theme },
        pages: clonePages(next.pages),
        activePageId: next.activePageId,
        selectedWidgetId: null,
        selectedWidgetIds: [],
        isDirty: true,
        history: {
          past: nextPast,
          future: nextFuture,
        },
      };
    }),
}));
