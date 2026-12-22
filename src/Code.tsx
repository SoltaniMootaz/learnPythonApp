import { pythonLanguage } from "@codemirror/lang-python";
import { classHighlighter, highlightCode } from "@lezer/highlight";
import { useState, type ReactNode } from "react";

function highlight(code: string) {
  const parts: ReactNode[] = [];
  highlightCode(
    code,
    pythonLanguage.parser.parse(code),
    classHighlighter,
    (text, classes) => parts.push(classes ? <span key={parts.length} className={classes}>{text}</span> : text),
    () => parts.push("\n"),
  );
  return parts;
}

/** Code to read. Code to run is in Runner. */
export function Code({ code, lang, copy = false }: { code: string; lang: string; copy?: boolean }) {
  const [label, setLabel] = useState("Copy");
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setLabel("Copied");
    } catch {
      setLabel("Select the text to copy it");
    }
    setTimeout(() => setLabel("Copy"), 2000);
  };
  return (
    <div className="code">
      <pre tabIndex={0}><code>{lang === "python" ? highlight(code) : code}</code></pre>
      {copy && lang !== "text" && <button className="quiet" onClick={onCopy}>{label}</button>}
    </div>
  );
}
