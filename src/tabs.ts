// Tells the other tabs of this browser about changes, so a match open in two
// tabs shows the same scores without a reload.
import { REMOTE_UPDATED, type RemoteUpdate } from './firebase-sync';
import { scopedName } from './storage';

type Detail = RemoteUpdate & { fromTab?: true };

const announce = (movedMatches: RemoteUpdate['movedMatches'] = new Map()): void => {
  window.dispatchEvent(new CustomEvent<Detail>(REMOTE_UPDATED, { detail: { movedMatches, restored: [], fromTab: true } }));
};

export function connectTabs(): void {
  // Phones pause hidden pages, which then miss messages: catch up on return
  document.addEventListener('visibilitychange', () => { if (!document.hidden) announce(); });

  if (!('BroadcastChannel' in window)) return;
  const channel = new BroadcastChannel(scopedName('scorekeeper_changes'));
  channel.onmessage = e => announce(e.data as RemoteUpdate['movedMatches']);
  window.addEventListener('scorekeeper:datachanged', () => channel.postMessage(new Map()));
  window.addEventListener(REMOTE_UPDATED, e => {
    const { fromTab, movedMatches } = (e as CustomEvent<Detail>).detail;
    if (!fromTab) channel.postMessage(movedMatches);
  });
}
