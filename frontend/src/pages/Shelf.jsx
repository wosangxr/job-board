import { useEffect } from "react";
import { useApi } from "../api.js";
import Message from "../Message.jsx";
import Notice from "../Notice.jsx";
import { useMine, useSaved } from "../store.js";
import { t } from "../words.js";

function Shelf({ ids, title, empty }) {
  const { data, error, retry } = useApi(ids.length ? `jobs?ids=${ids.join(",")}` : null), jobs = ids.length ? data?.jobs : [];
  useEffect(() => { document.title = title; }, [title]);
  return (
    <>
      <h1>{title}</h1>
      <p>{t("this_device")}</p>
      {error ? <Message text={t(error)}><button type="button" className="light" onClick={retry}>{t("retry")}</button></Message>
        : !jobs ? <Message text={t("loading")}><span /></Message>
        : !jobs.length ? <Message text={empty} />
        : <ul className="board">{jobs.map((job) => <Notice key={job.id} job={job} />)}</ul>}
    </>
  );
}
export const Saved = () => <Shelf ids={useSaved()} title={t("saved_title")} empty={t("saved_empty")} />;
export const Mine = () => <Shelf ids={Object.keys(useMine())} title={t("mine")} empty={t("mine_empty")} />;
