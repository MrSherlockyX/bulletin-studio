export interface CommentRealtimeEvent {
  type: 'comment_updated' | 'presence_updated';
  bulletinId: string;
  widgetId: string;
  authorName: string;
  teamName?: string;
  content?: string;
  active?: boolean;
  updatedAt: string;
}

type Listener = (event: CommentRealtimeEvent) => void;

interface HubState {
  listeners: Map<string, Set<Listener>>;
  presence: Map<string, Map<string, { authorName: string; teamName: string; updatedAt: number }>>;
}

const globalForHub = globalThis as unknown as {
  __bulletinCommentHub?: HubState;
};

const hub: HubState = globalForHub.__bulletinCommentHub ?? {
  listeners: new Map(),
  presence: new Map(),
};

if (!globalForHub.__bulletinCommentHub) {
  globalForHub.__bulletinCommentHub = hub;
}

export function subscribeBulletinEvents(bulletinId: string, listener: Listener): () => void {
  if (!hub.listeners.has(bulletinId)) {
    hub.listeners.set(bulletinId, new Set());
  }
  const set = hub.listeners.get(bulletinId)!;
  set.add(listener);

  return () => {
    set.delete(listener);
    if (set.size === 0) {
      hub.listeners.delete(bulletinId);
    }
  };
}

export function publishBulletinEvent(event: CommentRealtimeEvent): void {
  if (event.type === 'presence_updated') {
    if (!hub.presence.has(event.bulletinId)) {
      hub.presence.set(event.bulletinId, new Map());
    }
    const pMap = hub.presence.get(event.bulletinId)!;
    if (event.active) {
      pMap.set(event.widgetId, {
        authorName: event.authorName,
        teamName: event.teamName ?? '',
        updatedAt: Date.now(),
      });
    } else {
      pMap.delete(event.widgetId);
    }
  }

  const set = hub.listeners.get(event.bulletinId);
  if (!set) return;
  for (const listener of set) {
    try {
      listener(event);
    } catch {
      // Ignora listeners desconectados
    }
  }
}

export function getActivePresence(bulletinId: string): Record<string, string> {
  const pMap = hub.presence.get(bulletinId);
  if (!pMap) return {};
  const now = Date.now();
  const result: Record<string, string> = {};
  for (const [widgetId, info] of pMap.entries()) {
    if (now - info.updatedAt < 15000) {
      result[widgetId] = info.teamName
        ? `${info.authorName} (${info.teamName})`
        : info.authorName;
    } else {
      pMap.delete(widgetId);
    }
  }
  return result;
}
