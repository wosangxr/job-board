import { Link } from "react-router";
import Phrases from "./Phrases.jsx";
import { ago, day, salary, t } from "./words.js";

/** ใบประกาศบนบอร์ด สีกระดาษบอกประเภทงาน */
export default function Notice({ job }) {
  return (
    <li className={`paper ${job.type}`}>
      <h2><Link to={`/jobs/${job.id}`}><Phrases text={job.title} /></Link></h2>
      <p>{job.company}</p>
      <p className="pay">{salary(job)}</p>
      <p>{t(job.type)}, {job.location}</p>
      <p className="soft">{!job.is_open ? <strong className="stamp">{t("closed")}</strong> : job.closes_on ? t("closes", day(job.closes_on)) : t("posted", ago(job.created_at))}</p>
    </li>
  );
}
