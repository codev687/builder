
import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import {
  Bot, Folder, FolderOpen, FileCode, Settings, Plus,
  Send, PanelLeftClose, Terminal, Search,
  Code2, Sparkles, ChevronDown
} from "lucide-react";
import "./App.css";

type Project = { id: string; name: string };
type ChatMessage = { role: "user" | "assistant"; content: string };

const API = "http://localhost:3000";

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Welcome to ADK Code Studio. Describe the application you want to build, and I can help you create it."
    }
  ]);
  const [prompt, setPrompt] = useState("");
  const [fileContent, setFileContent] = useState("// Select a project file to begin.");
  const [fileName] = useState("Welcome.tsx");
  const [backendStatus, setBackendStatus] = useState("Checking");
  const [sending, setSending] = useState(false);
  const [showTerminal, setShowTerminal] = useState(true);
  const [terminalOutput, setTerminalOutput] = useState("ADK Code Studio ready.");
  const [explorerOpen, setExplorerOpen] = useState(true);

  useEffect(() => {
    fetch(`${API}/api/health`)
      .then(r => {
        if (!r.ok) throw new Error("Backend unavailable");
        return r.json();
      })
      .then(() => setBackendStatus("Connected"))
      .catch(() => setBackendStatus("Offline"));

    fetch(`${API}/api/projects`)
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.projects)) {
          setProjects(data.projects);
          if (data.projects.length) setSelectedProject(data.projects[0].id);
        }
      })
      .catch(() => setTerminalOutput("Could not load projects."));
  }, []);

  async function sendMessage() {
    const text = prompt.trim();
    if (!text || sending) return;

    setMessages(prev => [...prev, { role: "user", content: text }]);
    setPrompt("");
    setSending(true);
    setTerminalOutput("Sending request to Google ADK...");

    try {
      const response = await fetch(`${API}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          projectId: selectedProject || undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || "Chat request failed");
      }

      const answer =
        data.response || data.message || data.text ||
        JSON.stringify(data, null, 2);

      setMessages(prev => [
        ...prev,
        { role: "assistant", content: String(answer) }
      ]);

      setTerminalOutput("Agent response received.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: `Request error: ${message}` }
      ]);
      setTerminalOutput(`Error: ${message}`);
    } finally {
      setSending(false);
    }
  }

  async function createProject() {
    const name = window.prompt("Project name:");
    if (!name?.trim()) return;

    setTerminalOutput(
      "Project creation endpoint is not implemented yet."
    );
  }

  return (
    <div className="studio">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon"><Code2 size={21} /></div>
          <span>ADK <strong>Code Studio</strong></span>
        </div>

        <div className="topbar-center">
          <span className="workspace-label">WORKSPACE</span>
          <span className="workspace-name">
            {selectedProject || "No project selected"}
          </span>
        </div>

        <div className="topbar-actions">
          <span className={`connection ${backendStatus === "Connected" ? "online" : "offline"}`}>
            <span className="status-dot" />
            {backendStatus}
          </span>
          <button className="icon-button" title="Settings">
            <Settings size={18} />
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="activitybar">
          <button className="activity active" title="Explorer">
            <Folder size={21} />
          </button>
          <button className="activity" title="AI Assistant">
            <Bot size={21} />
          </button>
          <button className="activity" title="Search">
            <Search size={21} />
          </button>
          <div className="activity-spacer" />
          <button className="activity" title="Settings">
            <Settings size={21} />
          </button>
        </aside>

        <aside className={`sidebar ${explorerOpen ? "" : "sidebar-hidden"}`}>
          <div className="sidebar-heading">
            <span>EXPLORER</span>
            <button className="icon-button small" onClick={() => setExplorerOpen(false)}>
              <PanelLeftClose size={16} />
            </button>
          </div>

          <button className="section-heading">
            <ChevronDown size={15} />
            PROJECTS
          </button>

          <button className="new-project" onClick={createProject}>
            <Plus size={15} /> New project
          </button>

          <div className="project-list">
            {projects.map(project => (
              <button
                key={project.id}
                className={`project-item ${selectedProject === project.id ? "selected" : ""}`}
                onClick={() => setSelectedProject(project.id)}
              >
                <FolderOpen size={16} />
                {project.name}
              </button>
            ))}
            {!projects.length && (
              <p className="empty-note">No projects yet.</p>
            )}
          </div>

          <div className="sidebar-bottom">
            <div className="agent-card">
              <Sparkles size={17} />
              <div>
                <strong>Google ADK</strong>
                <span>Agent framework</span>
              </div>
            </div>
          </div>
        </aside>

        <main className="editor-area">
          <div className="editor-toolbar">
            <button
              className="icon-button small"
              onClick={() => setExplorerOpen(!explorerOpen)}
              title="Toggle explorer"
            >
              <PanelLeftClose size={16} />
            </button>
            <div className="editor-tab">
              <FileCode size={15} />
              {fileName}
            </div>
            <div className="editor-actions">
              <span className="language-label">TypeScript</span>
            </div>
          </div>

          <div className="editor-container">
            <Editor
              height="100%"
              theme="vs-dark"
              language="typescript"
              value={fileContent}
              onChange={value => setFileContent(value || "")}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 20 }
              }}
            />
          </div>

          <div className={`terminal ${showTerminal ? "" : "terminal-hidden"}`}>
            <div className="terminal-heading">
              <div>
                <button className="terminal-title active">
                  <Terminal size={14} /> OUTPUT
                </button>
                <button className="terminal-title">PROBLEMS</button>
              </div>
              <button
                className="icon-button small"
                onClick={() => setShowTerminal(false)}
              >
                <ChevronDown size={16} />
              </button>
            </div>
            {showTerminal && (
              <pre className="terminal-content">{terminalOutput}</pre>
            )}
          </div>

          {!showTerminal && (
            <button className="show-terminal" onClick={() => setShowTerminal(true)}>
              <Terminal size={14} /> Show output
            </button>
          )}
        </main>

        <aside className="chat-panel">
          <div className="chat-heading">
            <div className="chat-heading-title">
              <Bot size={19} />
              <strong>AI Assistant</strong>
            </div>
            <span className="adk-label">ADK</span>
          </div>

          <div className="model-info">
            <Sparkles size={15} />
            Google ADK Coding Agent
            <ChevronDown size={14} />
          </div>

          <div className="messages">
            {messages.map((message, index) => (
              <div className={`message ${message.role}`} key={index}>
                <div className="message-avatar">
                  {message.role === "assistant" ? <Bot size={16} /> : "U"}
                </div>
                <div className="message-body">
                  <strong>{message.role === "assistant" ? "Assistant" : "You"}</strong>
                  <p>{message.content}</p>
                </div>
              </div>
            ))}
            {sending && (
              <div className="thinking">
                <Sparkles size={15} /> Agent is processing...
              </div>
            )}
          </div>

          <div className="chat-composer">
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Describe what you want to build..."
              rows={4}
            />
            <div className="composer-footer">
              <span>Enter to send · Shift + Enter for new line</span>
              <button
                className="send-button"
                onClick={sendMessage}
                disabled={!prompt.trim() || sending}
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
