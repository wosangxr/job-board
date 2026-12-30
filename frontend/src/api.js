import { useEffect, useReducer, useState } from "react";

export async function api(path, { method = "GET", body, key, signal } = {}) {
  let r;
  try {
    r = await fetch("/api/" + path, { method, signal, headers: { ...(body && { "Content-Type": "application/json" }), ...(key && { "X-Manage-Key": key }) }, body: body && JSON.stringify(body) });
  } catch { throw Object.assign(new Error("offline"), { code: "offline" }); }
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(data?.error), { code: data?.error || "server_error", fields: data?.fields });
  return data;
}

/** อ่านข้อมูลตาม path คำตอบของ path เก่าที่มาช้าถูกทิ้ง ส่ง null เพื่อไม่อ่าน */
export function useApi(path) {
  const [state, setState] = useState({});
  const [round, retry] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    if (path === null) return;
    const stop = new AbortController();
    api(path, { signal: stop.signal }).then(
      (data) => !stop.signal.aborted && setState({ path, data }),
      (e) => !stop.signal.aborted && setState({ path, error: e.code }));
    return () => stop.abort();
  }, [path, round]);
  return { data: state.data, error: state.path === path ? state.error : null, loading: path !== null && state.path !== path, retry, setData: (data) => setState({ path, data }) };
}
