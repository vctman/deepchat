import { useDiscussion } from "./hooks/useDiscussion";
import { Header } from "./components/Header";
import { PhaseIndicator } from "./components/PhaseIndicator";
import { MessageFlow } from "./components/MessageFlow";
import { TopicInput } from "./components/TopicInput";
import { HistoryList } from "./components/HistoryList";
import "./styles/global.css";

export function App() {
  const { state, submitTopic, loadRecord, goHome } = useDiscussion();

  if (state.view === "home") {
    return (
      <div className="app">
        <header className="header">
          <div className="header-left">
            <h1 className="logo">deepchat</h1>
          </div>
        </header>
        <main className="home-main">
          <div className="home-hero">
            <h2 className="home-title">Multi-Agent Discussion</h2>
            <p className="home-subtitle">Enter a topic and let AI agents explore it through diverge → converge → synthesize.</p>
          </div>
          <TopicInput onSubmit={submitTopic} />
          {state.error && <p className="error-msg">{state.error}</p>}
          <HistoryList items={state.history} onSelect={loadRecord} />
        </main>
      </div>
    );
  }

  if (state.view === "review") {
    return (
      <div className="app">
        <header className="header">
          <div className="header-left">
            <button className="back-btn" onClick={goHome}>← Back</button>
            <h1 className="logo">deepchat</h1>
            <p className="topic">{state.reviewTopic}</p>
          </div>
        </header>
        <main className="main">
          <MessageFlow
            messages={state.reviewMessages}
            agents={state.agents}
            thinking={new Set()}
            phase="complete"
          />
        </main>
        <footer className="footer">Discussion complete</footer>
      </div>
    );
  }

  // discussing view
  return (
    <div className="app">
      <Header topic={state.topic} phase={state.phase} agents={state.agents} />
      <PhaseIndicator current={state.phase} />
      <main className="main">
        <MessageFlow
          messages={state.messages}
          agents={state.agents}
          thinking={state.thinking}
          phase={state.phase}
        />
      </main>
      {state.phase === "complete" && (
        <footer className="footer">
          <button className="back-btn-footer" onClick={goHome}>← New Discussion</button>
        </footer>
      )}
    </div>
  );
}
