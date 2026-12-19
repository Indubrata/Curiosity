
import axios from "axios";
import { Capacitor } from "@capacitor/core";

// A packaged Android app has no same-origin /api reverse proxy.
const apiBase = Capacitor.isNativePlatform()
    ? (import.meta.env.VITE_ANDROID_API_URL || "https://rag-slcm-3az8.onrender.com")
    : "/api";

export const api = axios.create({
    baseURL: apiBase,
    withCredentials: true,
    headers: {"X-Requested-With": "RAG-SLCM"},
});

export const AUTH_TIMEOUT_MS = 90000;
// Authentication must eventually return control to the user if the server
// cannot be reached. Uploads and study requests keep their existing limits.
api.interceptors.request.use(config => {
    if (config.url?.startsWith("/auth/") && !config.timeout) config.timeout = AUTH_TIMEOUT_MS;
    return config;
});

api.interceptors.response.use(response => response, error => {
    if(api.defaults.headers.common["X-User-ID"] && error.response?.status === 401 && !["/auth/login", "/auth/register"].includes(error.config?.url)) {
        window.dispatchEvent(new Event("session-ended"));
    }
    const detail = error.response?.data?.detail;
    if (error.response && !error.config?.url?.startsWith("/auth/")) {
        let message;
        if (typeof detail === "string" && /(?:RESOURCE_EXHAUSTED|rate.?limit|quota|429)/i.test(detail)) {
            message = "EMBEDDING_RATE_LIMIT: The study service is busy. Please try again in a minute.";
        } else if (typeof detail === "string" && /^[A-Z_]+: /.test(detail)) {
            message = detail;
        } else if (error.response.status >= 500) {
            message = "SERVER_ERROR: Something went wrong. Please try again.";
        } else {
            message = `REQUEST_ERROR: ${typeof detail === "string" && detail.length < 160 ? detail : "We could not complete your request."}`;
        }
        error.response.data = { ...error.response.data, detail: message };
    }
    return Promise.reject(error);
});

export async function uploadDocument(file, report) {
    const formData = new FormData();
    formData.append("file", file);

    const job = crypto.randomUUID();
    let active = true;
    const timer = setInterval(async () => {
        try {
            const {data} = await api.get("/processing/"+job);
            if (active && data.stage) report(data.stage);
        } catch { /* Progress is optional while the upload is running. */ }
    }, 350);
    try {
        const response = await api.post("/documents/upload", formData, {
            params: {job},
            onUploadProgress: ({progress}) => {
                if (active && progress != null) report("Uploading "+Math.round(progress*100)+"%");
            }
        });
        return response.data;
    } finally {
        active = false;
        clearInterval(timer);
    }
}

export async function getDocuments() {
    const response = await api.get("/documents");
    return response.data.documents;
}

export async function getDocument(documentId) {
    const response = await api.get(
        `/documents/${documentId}`
    );

    return response.data;
}

export async function deleteDocument(documentId) {
    const response = await api.delete(
        `/documents/${documentId}`
    );

    return response.data;
}

export async function askQuestion(question, documentIds, mode, level, history) {
    const response = await api.post("/chat/ask", {
        question, mode, level, history,
        document_ids: documentIds,
    });

    return response.data;
}
export async function uploadPlan(id,file){
    const form=new FormData();
    form.append("file",file);
    return (await api.put("/course-plans/"+id,form)).data.lines;
}

export async function deletePlan(id) {
    await api.delete("/course-plans/"+id);
}
