import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { checkJob, today, TYPES } from "../../../shared/job.js";
import { api, useApi } from "../api.js";
import Message from "../Message.jsx";
import { notice, setKey, store, stored, useMine } from "../store.js";
import { t } from "../words.js";

const EMPTY = { title: "", company: "", location: "", type: "", salary_min: "", salary_max: "", description: "", requirements: "", contact: "", closes_on: "" };

export default function JobForm() {
  const { id } = useParams(), key = useMine()[id];
  const { data, error, loading, retry } = useApi(id && key ? `jobs/${encodeURIComponent(id)}` : null);
  if (!id) return <Fields start={{ ...EMPTY, ...stored("draft", {}) }} />;
  if (!key) return <Message text={t("need_link")} />;
  if (error) return <Message text={t(error === "not_found" ? "job_gone" : error)}>{error !== "not_found" && <button type="button" className="light" onClick={retry}>{t("retry")}</button>}</Message>;
  if (loading || !data) return <Message text={t("loading")}><span /></Message>;
  return <Fields key={id} id={id} manageKey={key} start={Object.fromEntries(Object.keys(EMPTY).map((k) => [k, data[k] === null ? "" : String(data[k])]))} />;
}

function Fields({ id, manageKey, start }) {
  const [form, setForm] = useState(start), [errors, setErrors] = useState({}), [problem, setProblem] = useState(""), [busy, setBusy] = useState(false);
  const places = useApi("jobs/places").data || [], navigate = useNavigate(), el = useRef(null);
  useEffect(() => { document.title = t(id ? "edit_title" : "post_title"); }, [id]);

  function change(e) {
    const next = { ...form, [e.target.name]: e.target.value };
    setForm(next);
    setErrors(({ [e.target.name]: _fixed, ...rest }) => rest);
    if (!id) store("draft", next);
  }
  function reject(fields) {
    setErrors(fields);
    setProblem(t("invalid"));
    el.current.elements[Object.keys(EMPTY).find((k) => fields[k])]?.focus();
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setProblem("");
    const { errors: wrong } = checkJob(form);
    if (Object.keys(wrong).length) return reject(wrong);
    setBusy(true);  // ค้างไว้จนเปลี่ยนหน้า กดซ้ำจึงไม่ได้ประกาศสองใบ
    try {
      const job = await api(id ? `jobs/${id}` : "jobs", { method: id ? "PUT" : "POST", key: manageKey, body: form });
      if (id) notice(t("changes_saved"));
      else { setKey(job.id, job.manage_key); store("draft", {}); }
      navigate(`/jobs/${job.id}`, { replace: true, state: { posted: !id } });
    } catch (e) {
      setBusy(false);
      if (e.fields) reject(e.fields); else setProblem(t(e.code || "server_error"));
    }
  }

  const field = (name, { tag: Tag = "input", help, children, ...props } = {}) => (
    <div className="field">
      <label htmlFor={name}>{t(name)}</label>
      <Tag id={name} name={name} value={form[name]} onChange={change} aria-invalid={Boolean(errors[name])} aria-describedby={`${name}-note`} {...props}>{children}</Tag>
      <small id={`${name}-note`} className={errors[name] ? "wrong" : ""}>{errors[name] ? t(errors[name]) : help && t(help)}</small>
    </div>
  );
  return (
    <form ref={el} className={`narrow sheet form ${form.type}`} onSubmit={submit} noValidate>
      <div className="page">
        <h1>{t(id ? "edit_title" : "post_title")}</h1>
        {!id && <p>{t("post_help")}</p>}
        <fieldset disabled={busy}>
          {field("title", { maxLength: 150, autoComplete: "off" })}
          <div className="pair">{field("company", { maxLength: 150, autoComplete: "organization" })}{field("location", { maxLength: 150, list: "places", autoComplete: "off", help: "location_help" })}</div>
          <datalist id="places">{places.map((p) => <option key={p.location} value={p.location} />)}</datalist>
          {field("type", { tag: "select", children: ["", ...TYPES].map((x) => <option key={x} value={x} disabled={!x}>{x && t(x)}</option>) })}
          <div className="pair">{field("salary_min", { inputMode: "numeric", autoComplete: "off", help: "salary_help" })}{field("salary_max", { inputMode: "numeric", autoComplete: "off", help: "salary_help" })}</div>
          {field("description", { tag: "textarea", rows: 6, maxLength: 10000 })}
          {field("requirements", { tag: "textarea", rows: 4, maxLength: 5000, help: "requirements_help" })}
          <div className="pair">{field("contact", { maxLength: 300, autoComplete: "off", help: "contact_help" })}{field("closes_on", { type: "date", min: today(), help: "closes_help" })}</div>
        </fieldset>
        <p className="wrong" role="alert">{problem}</p>
        <button className="dark" disabled={busy}>{t(busy ? "saving" : id ? "save" : "submit")}</button>
      </div>
    </form>
  );
}
