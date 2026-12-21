import type { Awareness, UserInfo, Peer } from "./presence";
import { useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { buildPeers } from "./presence";

export function usePublishIdentity(awareness: Awareness, user: UserInfo): void {
  useEffect(() => {
    awareness.setLocalStateField("user", user);
  }, [awareness, user]);
}

function samePeers(a: Peer[], b: Peer[]): boolean {
  return a.length === b.length && a.every((p, i) => 
    p.id === b[i].id && p.name === b[i].name && p.color === b[i].color &&
    p.tabs === b[i].tabs && p.isMe === b[i].isMe)
}

export function usePresence(awareness: Awareness, myId: string): Peer[] {
  const cache = useRef<{
    awareness: Awareness;
    myId: string;
    peers: Peer[];
  } | null>(null);

  const subscribe = useCallback(
    (onChange: () => void) => {
      const handler = () => {
        const next = buildPeers(awareness.getStates(), myId)
        const c = cache.current;
        if(c && c.awareness === awareness && c.myId === myId && samePeers(c.peers, next)) return
        cache.current = { awareness, myId, peers: next}
        onChange();
      };
      awareness.on("change", handler);
      return () => awareness.off("change", handler);
    },
    [awareness, myId],
  );

  const getSnapshot = useCallback(() => {
    let c = cache.current;
    if (!c || c.awareness !== awareness || c.myId !== myId) {
      c = { awareness, myId, peers: buildPeers(awareness.getStates(), myId) };
      cache.current = c;
    }
    return c.peers;
  }, [awareness, myId]);

  return useSyncExternalStore(subscribe, getSnapshot);
}