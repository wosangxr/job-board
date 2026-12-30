import { Link } from "react-router";
import { t } from "./words.js";

export default function Message({ text, children }) {
  return <div className="message"><p>{text}</p>{children || <Link to="/" className="button light">{t("back")}</Link>}</div>;
}
