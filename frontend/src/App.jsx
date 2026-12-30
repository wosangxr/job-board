import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router";
import Message from "./Message.jsx";
import Board from "./pages/Board.jsx";
import Job from "./pages/Job.jsx";
import JobForm from "./pages/JobForm.jsx";
import { Mine, Saved } from "./pages/Shelf.jsx";
import { onNotice, store, useMine, useSaved, useStored } from "./store.js";
import { lang, t } from "./words.js";

export default function App() {
  useStored("lang", "th");
  const saved = useSaved(), mine = useMine(), { pathname } = useLocation(), main = useRef(null), first = useRef(true);
  const now = lang();
  useEffect(() => { document.documentElement.lang = now; }, [now]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    scrollTo(0, 0);
    main.current.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <>
      <header>
        <Link to="/" className="logo">{t("app")}</Link>
        <nav aria-label={t("app")}>
          <NavLink to="/saved">{t("saved")}{saved.length > 0 && <b>{saved.length}</b>}</NavLink>
          {Object.keys(mine).length > 0 && <NavLink to="/mine">{t("mine")}</NavLink>}
          <button type="button" className="plain" onClick={() => store("lang", now === "en" ? "th" : "en")}>{t("other_language")}</button>
        </nav>
        <Link to="/post" className="button light">{t("post")}</Link>
      </header>
      <main ref={main} tabIndex={-1} key={now}>
        <Routes>
          <Route path="/" element={<Board />} />
          <Route path="/jobs/:id" element={<Job />} />
          <Route path="/jobs/:id/edit" element={<JobForm />} />
          <Route path="/post" element={<JobForm />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/mine" element={<Mine />} />
          <Route path="*" element={<Message text={t("not_found")} />} />
        </Routes>
      </main>
      <Notices />
    </>
  );
}

function Notices() {
  const [message, show] = useState("");
  useEffect(() => {
    let timer;
    onNotice((text) => { show(text); clearTimeout(timer); timer = setTimeout(() => show(""), 5000); });
    return () => clearTimeout(timer);
  }, []);
  return <div className="notice" role="status">{message && <p>{message}</p>}</div>;
}
