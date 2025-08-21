import React, { useEffect, useRef, useState } from "react";
import { Button, Card, GhostButton } from "../App";

/* ========================================================================
   chatSection — thinner compact card + larger, crisper Focus (notes-style)
   ======================================================================== */

export default function ChatSection() {
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hey! What should we work on in Psych 210 today?" },
  ]);
  const [input, setInput] = useState("");
  const [focus, setFocus] = useState(false);

  // compact refs
  const listRef = useRef(null);
  const textareaRef = useRef(null);

  // focus refs
  const listRefFocus = useRef(null);
  const textareaRefFocus = useRef(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    listRefFocus.current?.scrollTo({ top: listRefFocus.current.scrollHeight, behavior: "smooth" });
  }, [messages, focus]);

  // autosize composers
  useEffect(() => {
    [textareaRef.current, textareaRefFocus.current].forEach((el) => {
      if (!el) return;
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 160) + "px";
    });
  }, [input, focus]);

  // Esc closes focus
  useEffect(() => {
    if (!focus) return;
    const onKey = (e) => e.key === "Escape" && setFocus(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus]);

  function send() {
    const text = input.trim();
    if (!text) return;

    const userMsg = { role: "user", text };
    const coachMsg = {
      role: "assistant",
      text: text.toLowerCase().includes("summarize")
        ? "Sure — I’ll summarize your latest file into key bullets and a short paragraph."
        : text.toLowerCase().includes("test")
          ? "Let’s do a 5-question MCQ. I’ll log weak points after."
          : "Got it. I’ll keep track of that in your section memory.",
    };
    setMessages((m) => [...m, userMsg, coachMsg]);
    setInput("");
  }

  function onComposerKey(e) {
    // Enter sends; Shift+Enter = newline
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
    if (e.key === "Tab") e.stopPropagation(); // don’t trigger global shortcuts
  }

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
  
    // Apply a saved height if present
    const saved = Number(localStorage.getItem("chatPaneH") || 0);
    if (saved > 0) el.style.height = saved + "px";
  
    // Watch for manual resizes and save
    const ro = new ResizeObserver(([entry]) => {
      const h = Math.round(entry.contentRect.height);
      // ignore if not actually resizing (e.g., content scroll change)
      if (h >= 160 && h <= window.innerHeight * 0.7) {
        localStorage.setItem("chatPaneH", String(h));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);  

  useEffect(() => {
    const el = document.getElementById("global-focus-backdrop");
    if (!el) return;
    if (focus) el.classList.remove("hidden");
    else el.classList.add("hidden");
    return () => el.classList.add("hidden"); // safety on unmount
  }, [focus]);
  

  return (
    <>
      {/* ===== COMPACT CARD — slimmer height ===== */}
      <Card className="p-0">
        {/* smaller conversation viewport (thinner than before) */}
        <div
          ref={listRef}
          className="h-56 min-h-40 max-h-[70vh] overflow-auto px-5 py-4 resize-y"
        >
          <div className="space-y-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={[
                  "w-fit max-w-[78%] break-words whitespace-pre-wrap",
                  "rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm",
                  m.role === "user"
                    ? "ml-auto bg-indigo-600 text-white"
                    : "bg-slate-800/70 text-slate-100 border border-white/10",
                ].join(" ")}
              >
                {m.text}
                <div className="mt-1 text-[10px] opacity-60">{m.role === "user" ? "You" : "Coach"}</div>
              </div>
            ))}
          </div>
        </div>

        {/* compact composer */}
        <div className="flex items-end gap-2 border-t border-white/10 px-3 py-2">
          <textarea
            ref={textareaRef}
            rows={1}
            className="flex-1 max-h-40 resize-none rounded-2xl border border-white/10 bg-slate-900/60 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
            placeholder="Ask to summarize, generate questions, or explain…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onComposerKey}
          />
          {/* Focus button to the LEFT of Send */}
          <GhostButton onClick={() => setFocus(true)}>Focus</GhostButton>
          <Button onClick={send}>Send</Button>
        </div>
      </Card>

      {/* ===== FOCUS OVERLAY — notes-style size, less transparent, sharper border ===== */}
      {focus && (
  <div
    className="fixed inset-0 z-[250] flex items-center justify-center bg-transparent"
    onClick={(e) => e.target === e.currentTarget && setFocus(false)}
  >
    <div className="w-full max-w-5xl px-4">
      <div className="rounded-2xl ring-1 ring-white/20">
        <Card className="p-0">
          {/* ...your existing focus chat content... */}

                {/* Taller viewport in focus (more expanded) */}
                <div ref={listRefFocus} className="h-[68vh] overflow-auto px-6 py-6">
                  <div className="space-y-4">
                    {messages.map((m, i) => (
                      <div
                        key={i}
                        className={[
                          "w-fit max-w-[90%] break-words whitespace-pre-wrap",
                          "rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm",
                          m.role === "user"
                            ? "ml-auto bg-indigo-600 text-white"
                            : "text-slate-100 border border-white/20 bg-slate-900/85", // less transparent + sharper border
                        ].join(" ")}
                      >
                        {m.text}
                        <div className="mt-1 text-[10px] opacity-70">{m.role === "user" ? "You" : "Coach"}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* focus composer — crisper border + less transparent bg */}
                <div className="flex items-end gap-2 border-t border-white/20 px-4 py-3">
                  <textarea
                    ref={textareaRefFocus}
                    rows={1}
                    className="flex-1 max-h-56 resize-none rounded-2xl border border-white/20 bg-slate-900/85 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none"
                    placeholder="Ask to summarize, generate questions, or explain…"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={onComposerKey}
                  />
                  <GhostButton onClick={() => setFocus(false)}>Close</GhostButton>
                  <Button onClick={send}>Send</Button>
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
