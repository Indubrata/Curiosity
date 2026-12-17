export function uploadFailure(file, error) {
    const detail = error.response?.data?.detail;
    const message = typeof detail === "string" && detail.trim() ? detail.trim() :
        error.response ? "The server could not process this file." : "Cannot connect to the server.";
    const match = message.match(/^([A-Z][A-Z0-9_]+):\s*(.*)$/s);
    return {
        file: file.name,
        code: match ? match[1] : error.response?.status ? `HTTP ${error.response.status}` : "CONNECTION_ERROR",
        message: match ? match[2] : message,
    };
}
