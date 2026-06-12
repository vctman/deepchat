import type { Message, AgentConfig } from "./types.js";

export function buildDivergePrompt(topic: string): string {
  return [
    `## Discussion Topic`,
    ``,
    `${topic}`,
    ``,
    `## Your Task`,
    ``,
    `This is the **diverge phase** of a multi-agent discussion. You are one of several independent thinkers exploring this topic.`,
    ``,
    `Please provide your unique perspective on this topic. Be thorough but focused:`,
    `- Share your key insights, observations, and arguments`,
    `- Propose specific ideas or approaches`,
    `- Identify potential risks, trade-offs, or blind spots`,
    `- Support your points with reasoning`,
    ``,
    `Write in a clear, structured format. Be opinionated — this is the time for bold, diverse thinking.`,
  ].join("\n");
}

export function buildConvergePrompt(
  topic: string,
  myPreviousMessages: Message[],
  otherMessages: Message[],
  agents: AgentConfig[],
  round: number,
  totalRounds: number
): string {
  const agentNames = new Map(agents.map((a) => [a.id, a.name]));

  const othersText = otherMessages
    .map((m) => {
      const name = agentNames.get(m.agentId) ?? m.agentId;
      return `### ${name} (${m.phase}, round ${m.round})\n\n${m.content}`;
    })
    .join("\n\n---\n\n");

  const myPrevText = myPreviousMessages.length
    ? myPreviousMessages
        .map((m) => `### Your previous response (${m.phase}, round ${m.round})\n\n${m.content}`)
        .join("\n\n---\n\n")
    : "None yet.";

  return [
    `## Discussion Topic`,
    ``,
    `${topic}`,
    ``,
    `## Converge Phase — Round ${round}/${totalRounds}`,
    ``,
    `You are now in the **converge phase**. Other agents have shared their perspectives. Your job is to:`,
    ``,
    `1. **Engage** with the other agents' ideas — agree, disagree, or build upon them`,
    `2. **Critique** weak arguments constructively`,
    `3. **Refine** your own position based on what you've learned`,
    `4. **Identify** emerging consensus and remaining disagreements`,
    ``,
    `### Other agents' responses:`,
    ``,
    othersText,
    ``,
    `### Your previous contributions:`,
    ``,
    myPrevText,
    ``,
    `Now provide your updated analysis. Be specific about what you agree/disagree with and why.`,
  ].join("\n");
}

export function buildSynthesisPrompt(
  topic: string,
  allMessages: Message[],
  agents: AgentConfig[]
): string {
  const agentNames = new Map(agents.map((a) => [a.id, a.name]));

  const transcript = allMessages
    .map((m) => {
      const name = agentNames.get(m.agentId) ?? m.agentId;
      return `### ${name} — ${m.phase} (round ${m.round})\n\n${m.content}`;
    })
    .join("\n\n---\n\n");

  return [
    `## Discussion Synthesis Task`,
    ``,
    `**Topic**: ${topic}`,
    ``,
    `You have access to the full transcript of a multi-agent discussion. Your task is to produce a comprehensive **synthesis report** that:`,
    ``,
    `1. **Summarizes** the key perspectives and arguments from all participants`,
    `2. **Identifies** points of consensus — where agents agreed`,
    `3. **Highlights** remaining disagreements and their core tensions`,
    `4. **Extracts** the most actionable insights and recommendations`,
    `5. **Provides** a clear conclusion with concrete next steps`,
    ``,
    `Write in a structured, professional format. Be balanced — represent all viewpoints fairly.`,
    ``,
    `## Full Discussion Transcript`,
    ``,
    transcript,
    ``,
    `## Now produce the synthesis report.`,
  ].join("\n");
}
