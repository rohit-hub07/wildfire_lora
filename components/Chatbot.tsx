"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Bot,
  User,
  Sparkles,
  Database,
  HelpCircle,
  Loader2,
} from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  sources?: Array<{
    document: string;
    metadata: Record<string, unknown>;
    score?: number;
  }>;
  timestamp: Date;
}

function createMessageId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function getSourceTitle(metadata: Record<string, unknown>, index: number) {
  if (typeof metadata.title === "string") return metadata.title;
  if (typeof metadata.deviceId === "string") return metadata.deviceId;
  return `Document #${index + 1}`;
}

const PRESET_PROMPTS = [
  "Show me the latest ESP32 payload.",
  "What temperature and humidity did it report?",
  "What raw smoke value did it send?",
  "Did the ESP32 detect a flame?",
  "What risk score and level did it report?",
  "What does the reported risk level mean?",
  "What does the smokeRaw value measure?",
];

export const Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "assistant",
      text: "Hello Ranger. I use the latest ESP32 payload from the risk-index API for live readings and ChromaDB for wildfire and hardware knowledge. Ask about the current temperature, humidity, raw smoke reading, flame status, or device-reported risk score.",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || input).trim();
    if (!textToSend || loading) return;

    const userMsg: ChatMessage = {
      id: createMessageId("user"),
      sender: "user",
      text: textToSend,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: textToSend }),
      });

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: createMessageId("assistant"),
        sender: "assistant",
        text: data.answer || "I don't have enough sensor data to answer that.",
        sources: data.sources || [],
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId("error"),
          sender: "assistant",
          text: "I don't have enough sensor data to answer that.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
      {/* Top Header */}
      <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-orange-600/20 text-orange-400 border border-orange-500/30">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-slate-100 text-sm flex items-center gap-2">
              Wildfire RAG Intelligence AI
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Gemini + ChromaDB
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Grounded on the latest ESP32 payload and Chroma knowledge vectors
            </p>
          </div>
        </div>
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div className="px-4 py-2 bg-slate-950/40 border-b border-slate-800 flex gap-2 overflow-x-auto text-xs py-2 scrollbar-none">
        {PRESET_PROMPTS.slice(0, 5).map((prompt, i) => (
          <button
            key={i}
            onClick={() => handleSend(prompt)}
            className="px-3 py-1 rounded-full bg-slate-800/80 hover:bg-orange-600/30 border border-slate-700/80 text-slate-300 hover:text-white whitespace-nowrap transition-colors flex items-center gap-1.5"
          >
            <Sparkles className="w-3 h-3 text-orange-400" />
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Messages Container */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${
              msg.sender === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.sender === "assistant" && (
              <div className="p-2 rounded-xl bg-slate-800 text-orange-400 border border-slate-700 shrink-0 mt-1">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[82%] rounded-2xl p-4 shadow-md text-sm leading-relaxed ${
                msg.sender === "user"
                  ? "bg-orange-600 text-white rounded-tr-none font-medium"
                  : "bg-slate-950/80 border border-slate-800/90 text-slate-200 rounded-tl-none"
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.text}</div>

              {/* Retrieved Sources / RAG Citations */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-orange-400 uppercase tracking-wider">
                    <Database className="w-3.5 h-3.5" />
                    <span>Retrieved Knowledge & Vectors ({msg.sources.length})</span>
                  </div>
                  <div className="space-y-1">
                    {msg.sources.map((src, sIdx) => (
                      <div
                        key={sIdx}
                        className="bg-slate-900/90 p-2 rounded border border-slate-800 text-xs text-slate-300 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span className="font-semibold text-slate-200">
                            {getSourceTitle(src.metadata, sIdx)}
                          </span>
                          {src.score !== undefined && (
                            <span className="font-mono text-emerald-400">
                              Sim: {(src.score * 100).toFixed(0)}%
                            </span>
                          )}
                        </div>
                        <p className="text-slate-400 text-[11px] line-clamp-2">{src.document}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div
                className={`text-[10px] mt-2 flex justify-end ${
                  msg.sender === "user" ? "text-orange-200" : "text-slate-500"
                }`}
              >
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>

            {msg.sender === "user" && (
              <div className="p-2 rounded-xl bg-orange-700 text-white shrink-0 mt-1">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-slate-800 text-orange-400 border border-slate-700 shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-slate-950/80 border border-slate-800 rounded-2xl rounded-tl-none p-4 text-xs text-slate-400 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
              <span>Reading the latest ESP32 payload and searching ChromaDB...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Question Drawer */}
      <div className="px-4 py-2 bg-slate-950/60 border-t border-slate-800/80">
        <details className="text-xs text-slate-400 cursor-pointer">
          <summary className="hover:text-slate-200 flex items-center gap-1 font-medium select-none">
            <HelpCircle className="w-3.5 h-3.5 text-orange-400" />
            <span>More questions about the live payload</span>
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-2 pt-2 border-t border-slate-800/60">
            {PRESET_PROMPTS.map((p, i) => (
              <button
                key={i}
                onClick={() => handleSend(p)}
                className="text-left text-xs p-1.5 rounded hover:bg-slate-800 text-slate-300 hover:text-orange-300 truncate"
              >
                • {p}
              </button>
            ))}
          </div>
        </details>
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about the latest ESP32 reading or wildfire knowledge..."
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-orange-500 transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="p-3 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 disabled:hover:bg-orange-600 text-white rounded-xl transition-all shadow-lg shadow-orange-600/30 flex items-center justify-center cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
