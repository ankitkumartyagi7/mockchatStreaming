import React, { useState, useRef, useEffect } from "react";

// ---- Mock Streaming API (token batching) ----
// Simulates a streaming API returning tokens in chunks
async function* streamResponse(input) {

  const res = await fetch("https://lorem-api.com/api/lorem");
  const data = await res.text();
  const text = `For your query ${input}. This is my resposne: ${data} `;
  const tokens = text.split(" ");

  let batch = [];
  for (let i = 0; i < tokens.length; i++) {
    batch.push(tokens[i]);

    // Token batching: emit every 3 tokens
    if (batch.length === 3 || i === tokens.length - 1) {
      await new Promise((res) => setTimeout(res, 150));
      yield batch.join(" ") + " ";
      batch = [];
    }
  }
}

export default function ChatUI() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const containerRef = useRef(null);

  // Smooth auto-scroll
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isStreaming) return;

    const userMessage = { role: "user", content: input };
    const botMessage = { role: "assistant", content: "" };

    setMessages((prev) => [...prev, userMessage, botMessage]);
    setInput("");
    setIsStreaming(true);

    let accumulated = "";

    for await (const chunk of streamResponse(input)) {
      accumulated += chunk;

      // Progressive re-render
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          content: accumulated,
        };
        return updated;
      });
    }

    setIsStreaming(false);
  };

  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Chat Window */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`px-4 py-2 rounded-2xl max-w-xl text-sm shadow ${
                msg.role === "user"
                  ? "bg-blue-500 text-white"
                  : "bg-white text-gray-800"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
      </div>

      {/* Input Box */}
      <div className="p-4 bg-white border-t flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          className="flex-1 border rounded-xl px-4 py-2 outline-none"
          placeholder="Type your message..."
        />
        <button
          onClick={sendMessage}
          disabled={isStreaming}
          className="bg-blue-500 text-white px-4 py-2 rounded-xl disabled:opacity-50"
        >
          Send
        </button>
      </div>
    </div>
  );
}
