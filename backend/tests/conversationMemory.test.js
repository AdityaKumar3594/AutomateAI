import assert from "node:assert/strict";
import test from "node:test";
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import {
  MemorySaver,
  MessagesAnnotation,
  StateGraph,
} from "@langchain/langgraph";
import {
  buildAgentMemoryKey,
  buildUserScopedThreadId,
} from "../utils/conversationMemory.js";

const getMemoryKey = (userId, threadId, agentId) =>
  buildAgentMemoryKey(buildUserScopedThreadId(userId, threadId), agentId);

test("agent memory keys separate agents, threads, and authenticated users", () => {
  const firstKey = getMemoryKey("user1", "thread123", "agentA");

  assert.equal(firstKey, "user1:thread123:agentA");
  assert.equal(getMemoryKey("user1", "thread123", "agentA"), firstKey);
  assert.notEqual(getMemoryKey("user1", "thread123", "agentB"), firstKey);
  assert.notEqual(getMemoryKey("user1", "thread456", "agentA"), firstKey);
  assert.notEqual(getMemoryKey("user2", "thread123", "agentA"), firstKey);
});

test("agent memory keys reject missing thread and agent identifiers", () => {
  assert.throws(() => buildAgentMemoryKey("", "agentA"), /threadId/);
  assert.throws(() => buildAgentMemoryKey("thread123", " "), /agentId/);
});

test("a reused agent thread retains messages without sharing other thread state", async () => {
  const checkpointer = new MemorySaver();
  const graph = new StateGraph(MessagesAnnotation)
    .addNode("respond", async (state) => ({
      messages: [
        new AIMessage(`Received ${state.messages.length} messages`),
      ],
    }))
    .addEdge("__start__", "respond")
    .addEdge("respond", "__end__")
    .compile({ checkpointer });

  const threadA = getMemoryKey("user1", "threadA", "agentA");
  const threadB = getMemoryKey("user1", "threadB", "agentA");
  const configA = { configurable: { thread_id: threadA } };

  await graph.invoke(
    { messages: [new HumanMessage("first")] },
    configA,
  );
  await graph.invoke(
    { messages: [new HumanMessage("second")] },
    configA,
  );
  await graph.invoke(
    { messages: [new HumanMessage("other thread")] },
    { configurable: { thread_id: threadB } },
  );

  const stateA = await graph.getState(configA);
  const stateB = await graph.getState({
    configurable: { thread_id: threadB },
  });

  assert.equal(stateA.values.messages.length, 4);
  assert.equal(stateB.values.messages.length, 2);
});
