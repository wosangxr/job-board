import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { TYPES } from "../../../shared/job.js";
import { useApi } from "../api.js";
import Message from "../Message.jsx";
import Notice from "../Notice.jsx";
import { t } from "../words.js";

const FILTERS = ["search", "location", "type", "min_salary"];

export default function Board() {
  const [params, setParams] = useSearchParams(), timer = useRef(0), top = useRef(null);
  const get = (name) => params.get(name) || "", filtered = FILTERS.some(get);
  const query = new URLSearchParams({ limit: 12 });
  for (const name of [...FILTERS, "sort", "page"]) if (get(name)) query.set(name, get(name));
  const { data, error, loading, retry } = useApi(`jobs?${query}`), places = useApi("jobs/places").data || [];
  const page = data?.page || 1;

  // ช่องค้นหาตาม URL เมื่อ URL เปลี่ยนจากทางอื่น เช่น ล้างตัวกรองหรือกดย้อนกลับ แต่ไม่ทับสิ่งที่กำลังพิมพ์
  const search = get("search"), [text, setText] = useState(search), [seen, setSeen] = useState(search), [sent, setSent] = useState(search);
  if (search !== seen) {
    setSeen(search);
    if (search !== sent) { setText(search); setSent(search); }
  }

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { document.title = t("app"); }, []);

  // ตัวกรองอยู่ใน URL จึงกดย้อนกลับหรือส่งลิงก์ผลค้นหาได้
  const set = (name, value, replace = false) => setParams((old) => {
    const next = new URLSearchParams(old);
    if (value) next.set(name, value); else next.delete(name);
    if (name !== "page") next.delete("page");
    return next;
  }, { replace, preventScrollReset: true });
  const typing = (value, wait) => { clearTimeout(timer.current); timer.current = setTimeout(() => { setSent(value.trim()); set("search", value.trim(), true); }, wait); };
  const go = (n) => { set("page", n > 1 ? String(n) : ""); top.current.scrollIntoView(); };
  const clear = () => { clearTimeout(timer.current); setText(""); setSent(""); setParams({}); };
  const choice = (name, label, list) => (
    <label>{label}<select value={get(name)} onChange={(e) => set(name, e.target.value)}>{list.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
  );
  const known = places.map((p) => [p.location, `${p.location} (${p.count})`]);
  if (get("location") && !places.some((p) => p.location === get("location"))) known.unshift([get("location"), get("location")]);

  return (
    <>
      <h1 ref={top} aria-live="polite">{data ? t(filtered ? "matching" : "open_jobs", data.total) : t("app")}</h1>
      <form className="filters" role="search" onSubmit={(e) => { e.preventDefault(); typing(text, 0); }}>
        <input name="q" type="search" value={text} aria-label={t("search")} placeholder={t("search")} maxLength={150} onChange={(e) => { setText(e.target.value); typing(e.target.value, 300); }} />
        {choice("location", t("place"), [["", t("any_place")], ...known])}
        {choice("min_salary", t("min_salary"), [["", t("any_salary")], ...[15000, 25000, 40000, 60000, 80000].map((n) => [String(n), n.toLocaleString("en-US")])])}
        {choice("sort", t("sort"), [["", t("sort_new")], ["salary", t("sort_salary")], ["closing", t("sort_closing")]])}
      </form>
      <div className="types" role="group" aria-label={t("type")}>
        {["", ...TYPES].map((type) => <button key={type} type="button" className={`paper ${type || "any"}`} aria-pressed={get("type") === type} onClick={() => set("type", type)}>{t(type || "all")}</button>)}
        {filtered && <button type="button" className="plain" onClick={clear}>{t("clear")}</button>}
      </div>

      {error ? <Message text={t(error)}><button type="button" className="light" onClick={retry}>{t("retry")}</button></Message>
        : !data ? <Message text={t("loading")}><span /></Message>
        : !data.jobs.length ? <Message text={t(filtered ? "nothing" : "board_empty")}>{filtered ? <button type="button" className="light" onClick={clear}>{t("clear")}</button> : <span />}</Message>
        : <ul className="board" aria-busy={loading}>{data.jobs.map((job) => <Notice key={job.id} job={job} />)}</ul>}

      {!error && data?.totalPages > 1 && (
        <nav className="pages" aria-label={t("pages")}>
          <button type="button" className="light" disabled={page <= 1} onClick={() => go(page - 1)}>{t("previous")}</button>
          <span>{page} / {data.totalPages}</span>
          <button type="button" className="light" disabled={page >= data.totalPages} onClick={() => go(page + 1)}>{t("next")}</button>
        </nav>
      )}
    </>
  );
}
