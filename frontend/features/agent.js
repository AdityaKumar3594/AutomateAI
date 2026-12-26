import api from "../api.js";


export const createAgent = async (name,knowledgeBase,instructions,tools) => {
    try{
        const { data } = await api.post("/api/agent/create", { name,knowledgeBase,instructions,tools });
        return data;
    } catch (error) {
        console.log("Error creating agent:", error);
        throw error;
    }
}

export const getAllAgents = async () => {
    try {
        const { data } = await api.get("/api/agent/all");
        return data;
    } catch (error) {
        console.log("Error fetching agents:", error);
    }
};

export const getAgentById = async (id) => {
    try {
        const { data } = await api.get(`/api/agent/${id}`);
        return data;
    } catch (error) {
        console.log("Error fetching agent:", error);
        throw error;
    }
};

export const updateAgent = async (id, payload) => {
    try {
        const { data } = await api.put(`/api/agent/${id}`, payload);
        return data;
    } catch (error) {
        console.log("Error updating agent:", error);
        throw error;
    }
};

export const deleteAgent = async (id) => {
    try {
        const { data } = await api.delete(`/api/agent/${id}`);
        return data;
    } catch (error) {
        console.log("Error deleting agent:", error);
    }
};

