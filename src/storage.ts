// Every name this app uses for browser storage goes through here.
//
// A preview build is served from the same origin as the live app, so it must
// use different names for everything it saves. The names of a production build
// must never change: people would lose their data.

/** True in builds made by the preview workflow (PREVIEW_BUILD=true). */
export const IS_PREVIEW: boolean = __PREVIEW__;

/** The name to use in this build for a database, storage key or channel. */
export function scopedName(name: string): string {
  return IS_PREVIEW ? `preview:${name}` : name;
}

function scoped(area: () => Storage) {
  return {
    getItem: (key: string): string | null => area().getItem(scopedName(key)),
    setItem: (key: string, value: string): void => area().setItem(scopedName(key), value),
    removeItem: (key: string): void => area().removeItem(scopedName(key)),
  };
}

/** Use instead of localStorage. */
export const storage = scoped(() => localStorage);
/** Use instead of sessionStorage. */
export const tabStorage = scoped(() => sessionStorage);
