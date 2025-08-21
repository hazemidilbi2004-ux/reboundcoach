// learningcoachai/src/TalkToLearnWidget.jsx
import React, { useEffect, useRef, useState } from "react";
import { Card, Button, GhostButton } from "./App";

/**
 * TalkToLearnWidget
 * - Click or press "M" to start/stop a mock recording stream
 * - Shows running timer, transcript, coach reflection, follow-up questions
 * - "Play coach" uses speechSynthesis
 * - "Save to notes & plan" is a demo handler (replace with real integration later)
 */
export default function TalkToLearnWidget({ onSave }) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [coach, setCoach] = useState("");
  const [questions, setQuestions] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const timerRef = useRef(null);
  const streamRef = useRef(null);
  const feedRef = useRef(null);

  // Keyboard shortcut: M toggles mic
  useEffect(() => {
    function onKey(e) {
      if (e.key?.toLowerCase() === "m") {
        e.preventDefault();
        isRecording ? stopRec() : startRec();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isRecording]);

  // Auto-scroll feed as content grows
  useEffect(() => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" });
  }, [transcript, coach, questions]);

  function startTimer() {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
  }
  function stopTimer() {
    clearInterval(timerRef.current);
    timerRef.current = null;
  }

  function startRec() {
    setIsRecording(true);
    setElapsed(0);
    setTranscript("");
    setCoach("");
    setQuestions([]);
    startTimer();

    // Demo "stream": append chunks to transcript
    const chunks = [
      "Okay, thinking out loud about extinction in classical conditioning. ",
      "When the conditioned stimulus appears repeatedly without the unconditioned stimulus, ",
      "the conditioned response weakens over time. ",
      "I’m not totally sure how spontaneous recovery fits in though."
    ];
    let i = 0;
    streamRef.current = setInterval(() => {
      setTranscript((t) => t + chunks[i]);
      i++;
      if (i >= chunks.length) {
        clearInterval(streamRef.current);
        streamRef.current = null;
      }
    }, 900);
  }

  function stopRec() {
    setIsRecording(false);
    stopTimer();
    if (streamRef.current) {
      clearInterval(streamRef.current);
      streamRef.current = null;
    }
    // Local "coach" response + follow-ups (mock)
    setCoach(
      "Good start. Where would you draw the line between extinction and spontaneous recovery in a timeline, and what evidence would convince you?"
    );
    setQuestions([
      "Can you give a concrete example from Psych 210 where CR faded without UCS?",
      "What experiment would you run to test spontaneous recovery?",
      "How does generalization complicate measuring extinction?"
    ]);
  }

  function redo() {
    stopTimer();
    if (streamRef.current) clearInterval(streamRef.current);
    setElapsed(0);
    setTranscript("");
    setCoach("");
    setQuestions([]);
    setIsRecording(false);
  }

  function speak(text) {
    try {
      const u = new SpeechSynthesisUtterance(text);
      setIsSpeaking(true);
      u.onend = () => setIsSpeaking(false);
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {
      // no-op if not supported
    }
  }

  function saveToNotes() {
    if (onSave) {
      onSave({ transcript, coach, questions, elapsed });
    } else {
      alert("Saved transcript + reflections to your section memory (demo).");
    }
  }

  function askAnother() {
    const pool = [
      "If extinction is context-dependent, what happens when context changes?",
      "What role does prediction error play in extinction?",
      "How might reinforcement schedules alter the rate of extinction?"
    ];
    const next = pool[Math.floor(Math.random() * pool.length)];
    setQuestions((qs) => [...qs, next]);
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {/* Floating action button */}
      <button
        onClick={() => (isRecording ? stopRec() : startRec())}
        className={`group inline-flex h-12 w-12 items-center justify-center rounded-full text-white shadow-xl ring-2 ring-white/10 ${
          isRecording ? "bg-rose-600 hover:bg-rose-500" : "bg-indigo-600 hover:bg-indigo-500"
        }`}
        aria-label={isRecording ? "Stop recording" : "Start recording"}
        title="Press M to toggle mic"
      >
        {isRecording ? (
          <svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h12v12H6z"/></svg>
        ) : (
          <svg className="h-5 w-5" viewBox="0 0 24 24"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V7a3 3 0 0 0-6 0v4a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 14 0Z"/></svg>
        )}
      </button>

      {/* Panel */}
      <Card className="mt-3 w-[22rem] p-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            {isRecording ? (
              <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-rose-300" />
            ) : (
              <span className="inline-flex h-2 w-2 rounded-full bg-indigo-300" />
            )}
            <span className="font-medium text-white">{isRecording ? "Recording…" : "Talk‑to‑Learn"}</span>
          </div>
          <div className="rounded-full border border-white/10 px-2 py-0.5 text-xs text-indigo-200/90 tabular-nums">
            {mm}:{ss}
          </div>
        </div>

        <div ref={feedRef} className="max-h-64 space-y-3 overflow-auto">
          {transcript && (
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-2 text-sm text-slate-200">
              {transcript}
            </div>
          )}
          {coach && (
            <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-2 text-sm text-indigo-200">
              {coach}
            </div>
          )}
          {questions.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300/80">Follow‑ups</div>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-300">
                {questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          )}
          {!transcript && !isRecording && (
            <div className="text-sm text-slate-400">
              Click the mic to start speaking. Press <kbd className="rounded bg-white/10 px-1">M</kbd> to toggle.
            </div>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <GhostButton onClick={redo} disabled={isRecording}>Redo</GhostButton>
          <GhostButton onClick={saveToNotes} disabled={!transcript}>Save</GhostButton>
          <Button onClick={() => speak(coach || "I'll speak after you stop recording.")} disabled={!coach || isSpeaking}>
            {isSpeaking ? "Speaking…" : "Play coach"}
          </Button>
          <Button onClick={askAnother} disabled={!coach}>Ask another</Button>
        </div>
      </Card>
    </div>
  );
}
