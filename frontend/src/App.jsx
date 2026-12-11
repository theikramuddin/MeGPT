
import { useEffect, useRef, useState } from "react";
import {
  Plus,
  MessageSquare,
  PanelLeftClose,
  PanelLeft,
  Trash2,
  Send,
  Bot,
  User,
  LoaderCircle,
  Sparkles,
  Menu,
} from "lucide-react";

import "./App.css";

const API_URL = import.meta.env.VITE_API_URL;

const STORAGE_KEY = "resume-ai-chats";

function createChat() {
  return {
    id: crypto.randomUUID(),
    title: "New chat",
    messages: [],
    createdAt: Date.now(),
  };
}

function App() {
  const [chats, setChats] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [
        createChat(),
      ];
    } catch {
      return [createChat()];
    }
  });

  const [activeChatId, setActiveChatId] = useState(
    () => chats[0]?.id
  );

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [error, setError] = useState("");

  const bottomRef = useRef(null);
  const textareaRef = useRef(null);

  const activeChat = chats.find(
    (chat) => chat.id === activeChatId
  );

  const messages = activeChat?.messages || [];

  // Save conversations
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  }, [chats]);

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  // Create new chat
  function handleNewChat() {
    const newChat = createChat();

    setChats((prev) => [newChat, ...prev]);
    setActiveChatId(newChat.id);
    setInput("");
    setError("");
  }

  // Delete chat
  function handleDeleteChat(id) {
    const updated = chats.filter((chat) => chat.id !== id);

    if (updated.length === 0) {
      const newChat = createChat();
      setChats([newChat]);
      setActiveChatId(newChat.id);
    } else {
      setChats(updated);

      if (activeChatId === id) {
        setActiveChatId(updated[0].id);
      }
    }
  }

  // Update conversation
  function updateChat(id, callback) {
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === id ? callback(chat) : chat
      )
    );
  }

  // Send message to FastAPI
  async function handleSend() {
    const question = input.trim();

    if (!question || loading || !activeChat) return;

    const chatId = activeChat.id;

    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };

    const previousMessages = activeChat.messages;

    updateChat(chatId, (chat) => ({
      ...chat,
      title:
        chat.messages.length === 0
          ? question.slice(0, 35)
          : chat.title,
      messages: [...chat.messages, userMessage],
    }));

    setInput("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question,
          history: previousMessages.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Server error: ${response.status}`
        );
      }

      // The backend must return StreamingResponse(..., media_type="text/plain").
      if (!response.body) {
        throw new Error("The server did not return a readable response stream.");
      }

      const aiMessageId = crypto.randomUUID();

      // Add an empty assistant message first. We will fill it as chunks arrive.
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: [
          ...chat.messages,
          {
            id: aiMessageId,
            role: "assistant",
            content: "",
            isStreaming: true,
          },
        ],
      }));

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullAnswer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          // Decode each incoming byte chunk. stream:true handles characters
          // that may be split across multiple network chunks.
          fullAnswer += decoder.decode(value, { stream: true });

          updateChat(chatId, (chat) => ({
            ...chat,
            messages: chat.messages.map((message) =>
              message.id === aiMessageId
                ? { ...message, content: fullAnswer }
                : message
            ),
          }));
        }

        // Flush any remaining bytes held by the decoder.
        fullAnswer += decoder.decode();

        updateChat(chatId, (chat) => ({
          ...chat,
          messages: chat.messages.map((message) =>
            message.id === aiMessageId
              ? {
                  ...message,
                  content: fullAnswer,
                  isStreaming: false,
                }
              : message
          ),
        }));
      } finally {
        reader.releaseLock();
      }
    } catch (err) {
      console.error(err);

      updateChat(chatId, (chat) => ({
        ...chat,
        messages: chat.messages.map((message) =>
          message.isStreaming
            ? { ...message, isStreaming: false }
            : message
        ),
      }));

      setError(
        err.message ||
          "Unable to connect to the AI server. Please check your backend."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? "" : "closed"}`}>

        <div className="sidebar-header">
          <div className="brand">
            <div className="brand-icon">
              <Sparkles size={19} />
            </div>
            <span>MeGPT</span>
          </div>

          <button
            className="icon-btn sidebar-toggle"
            onClick={() => setSidebarOpen(false)}
            title="Close sidebar"
          >
            <PanelLeftClose size={19} />
          </button>
        </div>

        <button className="new-chat-btn" onClick={handleNewChat}>
          <Plus size={19} />
          <span>New chat</span>
        </button>

        <div className="history-section">
          <p className="history-label">YOUR CHATS</p>

          <div className="history-list">
            {chats.map((chat) => (
              <div
                key={chat.id}
                className={`history-item ${
                  activeChatId === chat.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveChatId(chat.id);
                  setError("");
                }}
              >
                <MessageSquare size={16} />

                <span className="history-title">
                  {chat.title}
                </span>

                <button
                  className="delete-btn"
                  title="Delete chat"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteChat(chat.id);
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="sidebar-footer">
          <div className="profile-icon">R</div>
          <div>
            <strong>Resume Assistant</strong>
            <p>AI Candidate Interview</p>
          </div>
        </div>

      </aside>

      {/* Main content */}
      <main className="main-content">

        <header className="topbar">
          <button
            className="icon-btn"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? (
              <PanelLeftClose size={20} />
            ) : (
              <Menu size={20} />
            )}
          </button>

          <div className="topbar-title">
            <span>Resume AI</span>
            <span className="online-dot" />
          </div>
        </header>

        {/* Messages */}
        <section className="chat-area">

          {messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-icon">
                <Bot size={32} />
              </div>

              <h1>How can I help you?</h1>

              <p>
                Ask questions about the candidate's resume,
                experience, skills, and projects.
              </p>

              <div className="suggestions">
                {[
                  "Tell me about yourself",
                  "What are your technical skills?",
                  "Explain your work experience",
                  "What projects have you completed?",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => setInput(suggestion)}
                  >
                    <MessageSquare size={16} />
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages-container">

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`message-row ${message.role}`}
                >
                  <div className="message-avatar">
                    {message.role === "user" ? (
                      <User size={19} />
                    ) : (
                      <Bot size={19} />
                    )}
                  </div>

                  <div className="message-content">
                    <strong>
                      {message.role === "user"
                        ? "You"
                        : "Resume AI"}
                    </strong>

                    <p>
                      {message.content ||
                        (message.isStreaming ? "Thinking..." : "")}
                    </p>
                  </div>
                </div>
              ))}

              {loading && messages[messages.length - 1]?.role !== "assistant" && (
                <div className="message-row assistant">
                  <div className="message-avatar">
                    <Bot size={19} />
                  </div>

                  <div className="loading-text">
                    <LoaderCircle className="spinner" size={19} />
                    Thinking...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}

        </section>

        {/* Error */}
        {error && (
          <div className="error-message">
            {error}
            <button onClick={() => setError("")}>×</button>
          </div>
        )}

        {/* Input */}
        <footer className="input-section">
          <div className="input-box">
            <textarea
              ref={textareaRef}
              placeholder="Message Resume AI..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
            />

            <button
              className="send-btn"
              onClick={handleSend}
              disabled={!input.trim() || loading}
              title="Send message"
            >
              <Send size={19} />
            </button>
          </div>

          <p className="disclaimer">
            AI can make mistakes. Verify important information.
          </p>
        </footer>

      </main>
    </div>
  );
}

export default App;
