import { useEffect, useMemo, useState } from "react";
import type { AgentConfig } from "../hooks/useDiscussion";
import {
  DEFAULT_MODELS,
  DEFAULT_ROLES,
  backendLabel,
  buildAgents,
  isApiModel,
  type ModelConfig,
  type RoleConfig,
} from "../config/agents";

interface Props {
  onAgentsChange: (agents: AgentConfig[], valid: boolean) => void;
}

export function DiscussionSetup({ onAgentsChange }: Props) {
  const [models, setModels] = useState<ModelConfig[]>(DEFAULT_MODELS);
  const [roles, setRoles] = useState<RoleConfig[]>(DEFAULT_ROLES);
  const [modalOpen, setModalOpen] = useState(false);

  const enabledModels = useMemo(
    () => models.filter((model) => model.enabled),
    [models]
  );

  const agents = useMemo(
    () => buildAgents(models, roles),
    [models, roles]
  );
  const valid = agents.some((agent) => agent.role !== "synthesizer");

  useEffect(() => {
    onAgentsChange(agents, valid);
  }, [agents, valid, onAgentsChange]);

  useEffect(() => {
    if (!modalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen]);

  const updateModel = (id: string, patch: Partial<ModelConfig>) => {
    setModels((current) =>
      current.map((model) => (model.id === id ? { ...model, ...patch } : model))
    );
  };

  const updateRole = (id: string, patch: Partial<RoleConfig>) => {
    setRoles((current) =>
      current.map((role) => (role.id === id ? { ...role, ...patch } : role))
    );
  };

  return (
    <section className="setup-panel">
      <div className="setup-summary">
        <div>
          <h3>Discussion setup</h3>
          <p>
            {agents.length} roles using {enabledModels.length} models
            {valid ? "" : " - needs at least one participant"}
          </p>
        </div>
        <button
          type="button"
          className="setup-toggle-btn"
          onClick={() => setModalOpen(true)}
        >
          Configure
        </button>
      </div>

      <div className="setup-preview">
        {agents.map((agent) => (
          <span key={agent.id} className="setup-pill">
            {agent.name}
            <span>{backendLabel(agent)}</span>
          </span>
        ))}
      </div>

      {modalOpen && (
        <div
          className="setup-modal-backdrop"
          role="presentation"
          onMouseDown={() => setModalOpen(false)}
        >
          <div
            className="setup-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="setup-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="setup-modal-header">
              <div>
                <h3 id="setup-modal-title">Discussion setup</h3>
                <p>
                  {agents.length} roles using {enabledModels.length} models
                  {valid ? "" : " - needs at least one participant"}
                </p>
              </div>
              <button
                type="button"
                className="setup-close-btn"
                aria-label="Close configuration"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="setup-modal-body">
              <ModelSection
                models={models}
                enabledCount={enabledModels.length}
                onUpdate={updateModel}
              />
              <RoleSection
                roles={roles}
                models={enabledModels}
                activeCount={agents.length}
                onUpdate={updateRole}
              />
            </div>
            <div className="setup-modal-footer">
              <button
                type="button"
                className="setup-done-btn"
                onClick={() => setModalOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {!valid && (
        <p className="setup-warning">Enable at least one participant role.</p>
      )}
    </section>
  );
}

function ModelSection({
  models,
  enabledCount,
  onUpdate,
}: {
  models: ModelConfig[];
  enabledCount: number;
  onUpdate: (id: string, patch: Partial<ModelConfig>) => void;
}) {
  return (
    <div className="setup-section">
      <div className="setup-section-header">
        <h3>Models</h3>
        <span>{enabledCount} enabled</span>
      </div>
      <div className="model-grid">
        {models.map((model) => (
          <div key={model.id} className="config-card">
            <label className="toggle-row">
              <input
                type="checkbox"
                checked={model.enabled}
                onChange={(event) =>
                  onUpdate(model.id, { enabled: event.target.checked })
                }
              />
              <span>{model.name}</span>
            </label>
            <div className="field-row">
              <label>Model</label>
              <input
                value={model.model ?? ""}
                disabled={!isApiModel(model)}
                onChange={(event) =>
                  onUpdate(model.id, { model: event.target.value })
                }
                placeholder={model.backend}
              />
            </div>
            {isApiModel(model) && (
              <>
                <div className="field-row">
                  <label>API Key</label>
                  <input
                    type="password"
                    value={model.apiKey ?? ""}
                    onChange={(event) =>
                      onUpdate(model.id, { apiKey: event.target.value })
                    }
                    placeholder={model.apiKeyEnv ?? "API key"}
                  />
                </div>
                <div className="field-row">
                  <label>Base URL</label>
                  <input
                    value={model.baseURL ?? ""}
                    onChange={(event) =>
                      onUpdate(model.id, { baseURL: event.target.value })
                    }
                    placeholder="Provider default"
                  />
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function RoleSection({
  roles,
  models,
  activeCount,
  onUpdate,
}: {
  roles: RoleConfig[];
  models: ModelConfig[];
  activeCount: number;
  onUpdate: (id: string, patch: Partial<RoleConfig>) => void;
}) {
  return (
    <div className="setup-section">
      <div className="setup-section-header">
        <h3>Roles</h3>
        <span>{activeCount} active</span>
      </div>
      <div className="role-list">
        {roles.map((role) => (
          <div key={role.id} className="config-card role-card">
            <div className="role-card-head">
              <label className="toggle-row">
                <input
                  type="checkbox"
                  checked={role.enabled}
                  onChange={(event) =>
                    onUpdate(role.id, { enabled: event.target.checked })
                  }
                />
                <span>{role.name}</span>
              </label>
              <select
                value={role.modelId}
                disabled={models.length === 0}
                onChange={(event) =>
                  onUpdate(role.id, { modelId: event.target.value })
                }
              >
                {models.length === 0 ? (
                  <option>No enabled models</option>
                ) : (
                  models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name}
                    </option>
                  ))
                )}
              </select>
            </div>
            <textarea
              value={role.systemPrompt}
              onChange={(event) =>
                onUpdate(role.id, { systemPrompt: event.target.value })
              }
              rows={4}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
