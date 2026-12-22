import { indentWithTab } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Prec } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import { minimalSetup } from "codemirror";
import { useEffect, useRef } from "react";

type Props = { code: string; label: string; onChange: (code: string) => void; onRun: () => void };

/** A Python editor. It reads `code` once; give it a new `key` to replace the text. */
export function Editor(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      doc: latest.current.code,
      extensions: [
        Prec.highest(keymap.of([{ key: "Mod-Enter", run: () => (latest.current.onRun(), true) }])),
        minimalSetup,
        keymap.of([indentWithTab]),
        python(),
        indentUnit.of("    "),
        syntaxHighlighting(classHighlighter),
        EditorView.contentAttributes.of({ "aria-label": `${latest.current.label}. Press Escape, then Tab, to leave the editor.` }),
        EditorView.updateListener.of((change) => {
          if (change.docChanged) latest.current.onChange(change.state.doc.toString());
        }),
      ],
    });
    return () => view.destroy();
  }, []);

  return <div className="editor" ref={host} />;
}
