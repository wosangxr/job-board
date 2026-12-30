// ค่าที่เก็บในเบราว์เซอร์: งานที่เก็บไว้ กุญแจประกาศของฉัน ภาษา และร่างประกาศ
import { useSyncExternalStore } from "react";

const cache = new Map(), listeners = new Set();
export function stored(name, otherwise) {
  if (!cache.has(name)) {
    let value;
    try { value = JSON.parse(localStorage.getItem("board." + name)); } catch { /* ปิดที่เก็บข้อมูลไว้ หรือข้อมูลเสีย */ }
    cache.set(name, value ?? otherwise);
  }
  return cache.get(name);
}
export function store(name, value) {
  cache.set(name, value);
  try { localStorage.setItem("board." + name, JSON.stringify(value)); } catch { /* ยังใช้ได้จนกว่าจะปิดหน้า */ }
  for (const tell of listeners) tell();
}
const listen = (tell) => {
  const other = () => { cache.clear(); tell(); };  // แท็บอื่นเปลี่ยนค่า
  listeners.add(tell);
  addEventListener("storage", other);
  return () => { listeners.delete(tell); removeEventListener("storage", other); };
};
export const useStored = (name, otherwise) => useSyncExternalStore(listen, () => stored(name, otherwise));

const NONE = [], NO_KEYS = {};
export const useSaved = () => useStored("saved", NONE);
export const useMine = () => useStored("mine", NO_KEYS);
export const toggleSaved = (id) => { const now = stored("saved", NONE); store("saved", now.includes(id) ? now.filter((x) => x !== id) : [id, ...now]); };
export const setKey = (id, key) => { const { [id]: _old, ...rest } = stored("mine", NO_KEYS); store("mine", key ? { ...rest, [id]: key } : rest); };

/** ข้อความชั่วคราวด้านล่างจอ */
let say = () => {};
export const onNotice = (show) => { say = show; };
export const notice = (message) => say(message);
export async function copy(text, done, failed) {
  try { await navigator.clipboard.writeText(text); notice(done); } catch { notice(failed); }
}
