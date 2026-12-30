import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { contactLink } from "../../../shared/job.js";
import { api, useApi } from "../api.js";
import Message from "../Message.jsx";
import Phrases from "../Phrases.jsx";
import { copy, notice, setKey, toggleSaved, useMine, useSaved } from "../store.js";
import { ago, day, salary, t } from "../words.js";

export default function Job() {
  const { id } = useParams(), { hash } = useLocation(), navigate = useNavigate();
  const { data: job, error, loading, retry, setData } = useApi(`jobs/${encodeURIComponent(id)}`), key = useMine()[id];

  // เปิดจากลิงก์จัดการ: ตรวจกุญแจ จำไว้ในเครื่องนี้ แล้วเอาออกจากแถบที่อยู่
  useEffect(() => {
    const given = /^#key=([\w-]+)$/.exec(hash)?.[1];
    if (!given) return;
    let gone = false;
    api(`jobs/${encodeURIComponent(id)}/owner`, { key: given }).then(() => { setKey(id, given); notice(t("link_ok")); }, (e) => { if (e.code !== "not_found") notice(t(e.code)); })
      .finally(() => { if (!gone) navigate(`/jobs/${id}`, { replace: true }); });
    return () => { gone = true; };
  }, [hash, id, navigate]);
  useEffect(() => { if (job) document.title = `${job.title} - ${job.company}`; }, [job]);

  if (error) return <Message text={t(error === "not_found" ? "job_gone" : error)}>{error !== "not_found" && <button type="button" className="light" onClick={retry}>{t("retry")}</button>}</Message>;
  if (loading || !job) return <Message text={t("loading")}><span /></Message>;
  return (
    <div className="narrow">
      <Link to="/" className="back" onClick={(e) => { if (history.state?.idx > 0) { e.preventDefault(); navigate(-1); } }}>{t("back")}</Link>
      {key && <Owner job={job} manageKey={key} onChange={setData} />}
      <Sheet job={job} />
      <p className="warning">{t("warning")}</p>
    </div>
  );
}

function Sheet({ job }) {
  const saved = useSaved().includes(job.id), link = contactLink(job.contact);
  const href = link?.kind === "email" ? `${link.href}?subject=${encodeURIComponent(t("email_subject", job.title))}` : link?.href;
  return (
    <article className={`sheet ${job.type}`}>
      <div className="page">
        <p className="hiring">{job.is_open ? t("hiring") : t("closed")}</p>
        <h1><Phrases text={job.title} /></h1>
        <p className="lead">{job.company}, {job.location}</p>
        <p className="pay">{salary(job)}</p>
        <p>{t(job.type)}{job.is_open && job.closes_on && `, ${t("closes", day(job.closes_on))}`}</p>
        <h2>{t("work")}</h2>
        <p className="text">{job.description}</p>
        {job.requirements && <><h2>{t("needs")}</h2><ul>{job.requirements.split("\n").filter((x) => x.trim()).map((x, i) => <li key={i}>{x}</li>)}</ul></>}
        {job.is_open && (
          <div className="apply">
            {link ? <><a className="button dark" href={href} {...(link.kind === "url" && { target: "_blank", rel: "noopener noreferrer nofollow" })}>{t("apply_" + link.kind)}</a><span className="contact">{job.contact}</span></> : <p>{t("no_contact")}</p>}
          </div>
        )}
        <div className="row">
          <button type="button" aria-pressed={saved} onClick={() => toggleSaved(job.id)}>{t(saved ? "kept" : "keep")}</button>
          <button type="button" onClick={() => copy(`${location.origin}/jobs/${job.id}`, t("copied"), t("copy_failed"))}>{t("copy_link")}</button>
          <span className="soft">{t("posted", ago(job.created_at))}</span>
        </div>
      </div>
      <div className={saved ? "tabs torn" : "tabs"} aria-hidden="true" onClick={() => toggleSaved(job.id)}>
        {Array.from({ length: 9 }, (_, i) => <span key={i}><b>{job.title}</b><i>{job.contact || job.company}</i></span>)}
      </div>
    </article>
  );
}

function Owner({ job, manageKey, onChange }) {
  const navigate = useNavigate(), fresh = useLocation().state?.posted, [busy, setBusy] = useState(false), dialog = useRef(null);
  async function run(work) {
    setBusy(true);
    try { await work(); } catch (e) { notice(t(e.code || "server_error")); if (e.code === "wrong_key") setKey(job.id, null); }
    setBusy(false);
  }
  const close = () => run(async () => { onChange(await api(`jobs/${job.id}`, { method: "PATCH", key: manageKey, body: { closed: job.is_open } })); notice(t(job.is_open ? "now_closed" : "now_open")); });
  const remove = () => run(async () => { await api(`jobs/${job.id}`, { method: "DELETE", key: manageKey }); setKey(job.id, null); notice(t("removed")); navigate("/", { replace: true }); });
  return (
    <section className="owner">
      <h2>{t(fresh ? "posted_ok" : "yours")}</h2>
      <p>{t("link_help")}</p>
      <div className="row">
        <button type="button" className={fresh ? "dark" : ""} onClick={() => copy(`${location.origin}/jobs/${job.id}#key=${manageKey}`, t("copied"), t("copy_failed"))}>{t("copy_manage")}</button>
        <Link className="button" to={`/jobs/${job.id}/edit`}>{t("edit")}</Link>
        <button type="button" disabled={busy} onClick={close}>{t(job.is_open ? "close" : "reopen")}</button>
        <button type="button" disabled={busy} onClick={() => dialog.current.showModal()}>{t("remove")}</button>
      </div>
      <dialog ref={dialog} aria-labelledby="ask">
        <h2 id="ask">{t("remove_ask")}</h2>
        <p>{t("remove_note")}</p>
        <form method="dialog" className="row"><button autoFocus>{t("cancel")}</button><button type="submit" className="danger" onClick={remove}>{t("remove")}</button></form>
      </dialog>
    </section>
  );
}
