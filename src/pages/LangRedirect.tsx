import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useLang } from "@/context/LangContext";
import NotFound from "./NotFound";

const LANGS = ["uz", "ru", "en"] as const;
type Lang = (typeof LANGS)[number];

/** kudo.uz/ru/, /uz/products, /en/... — tilni o'rnatib, asl sahifaga yo'naltiradi */
const LangRedirect = () => {
  const { lang, "*": rest = "" } = useParams();
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const { setLang } = useLang();
  const valid = LANGS.includes(lang as Lang);

  useEffect(() => {
    if (!valid) return;
    setLang(lang as Lang);
    navigate(`/${rest}${search}${hash}`, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, rest, valid]);

  return valid ? null : <NotFound />;
};

export default LangRedirect;
