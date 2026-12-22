import { SystemMessage } from "@langchain/core/messages";
import { ChatGroq } from "@langchain/groq";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
import { MongoClient } from "mongodb";
import dotenv from "dotenv";
import { limitMessagesContent } from "./messageContent.js";

dotenv.config();

const llm = new ChatGroq({
model: "openai/gpt-oss-120b",
temperature: 0,
maxTokens:undefined,
maxRetries:2,
});


const client = new MongoClient(process.env.MONGODB_URI);
const checkpointer = new MongoDBSaver({client, dbName:"langgraph",});

const chatNode = async (state, config) => {
    const systemPrompt = config?.configurable?.systemPrompt;
    const messages = systemPrompt
        ? [new SystemMessage(systemPrompt), ...limitMessagesContent(state.messages)]
        : limitMessagesContent(state.messages);
    const response = await llm.invoke(messages);

    return {
        messages: [response],
    };
};

const workflow=new StateGraph(MessagesAnnotation).addNode("chatNode",chatNode).addEdge("__start__","chatNode").addEdge("chatNode","__end__")

const chatGraph=workflow.compile({checkpointer})

 export default chatGraph;