import { validate, defaults, people, media } from "./catalog.mjs";
const prefix = "applikado.v2.";
// Store individual records so an edit in one tab cannot replace unrelated records in another.
export function snapshot(seed, storage) {
  const rows = new Map(seed.map((row) => [row.id, row]));
  const state = {
    rows: [],
    saved: [],
    users: new Map(people.map((p) => [p.id, p])),
    session: "",
    submissions: [],
    settings: { ...defaults },
    media: { ...media },
    warning: "",
  };
  const savedByUser = new Map();
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (!key?.startsWith(prefix)) continue;
      try {
        const [kind, id] = key.slice(prefix.length).split(":");
        const value = JSON.parse(storage.getItem(key));
        if (kind === "row" && value === null) rows.delete(id);
        else if (kind === "row") {
          validate([value]);
          if (value.id !== id) throw Error();
          rows.set(id, value);
        } else if (kind === "saved" && value === true) {
          const [user,listing]=id.split("/");
          if(user&&listing){if(!savedByUser.has(user))savedByUser.set(user,[]);savedByUser.get(user).push(listing);}
        }
        else if (
          kind === "user" &&
          value?.id === id &&
          typeof value.name === "string" &&
          ["student", "editor"].includes(value.role)
        )
          state.users.set(id, value);
        else if (
          kind === "submission" &&
          value?.id === id &&
          typeof value.title === "string"
        )
          state.submissions.push(value);
        else if (kind === "session" && typeof value === "string")
          state.session = value;
        else if (
          kind === "setting" &&
          Object.hasOwn(defaults, id) &&
          typeof value === "string"
        )
          state.settings[id] = value;
        else if (
          kind === "media" &&
          Object.hasOwn(media, id) &&
          typeof value === "string"
        )
          state.media[id] = value;
      } catch {
        state.warning =
          "A damaged local record was skipped. Other records are available.";
      }
    }
  } catch {
    state.warning =
      "Browser storage is unavailable. The bundled directory is still available.";
  }
  state.rows = [...rows.values()];
  if (!state.users.get(state.session)?.active) state.session = "";
  state.saved = state.session ? (savedByUser.get(state.session)||[]) : [];
  return state;
}
export function persist(kind, id, value) {
  localStorage.setItem(prefix + kind + ":" + id, JSON.stringify(value));
}
export const isLocalKey = (key) => !key || key.startsWith(prefix);
