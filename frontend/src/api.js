const isLocal =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
     window.location.hostname === "127.0.0.1" ||
     window.location.hostname === "");

const DEFAULT_PROD_API_URL = "https://a-diva-has-duties.onrender.com";

const RAW_API_URL =
    import.meta.env.VITE_API_URL ||
    (isLocal ? "http://localhost:8000" : DEFAULT_PROD_API_URL);

const API_URL = RAW_API_URL.replace(/\/+$/, "");

async function request(path, options = {}) {
    const headers = { "Content-Type": "application/json" };
    
    try {
        const saved = localStorage.getItem("diva_user");
        if (saved) {
            const user = JSON.parse(saved);
            if (user && user.access_token) {
                headers["Authorization"] = `Bearer ${user.access_token}`;
            }
        }
    } catch (e) {
        console.error("Error reading token from localStorage:", e);
    }

    let res;
    try {
        res = await fetch(`${API_URL}${path}`, {
            headers: headers,
            ...options,
        });
    } catch (err) {
        if (err.message === "Failed to fetch" || err.name === "TypeError") {
            if (API_URL.includes("localhost") || API_URL.includes("127.0.0.1")) {
                throw new Error(
                    `Unable to connect to local backend (${API_URL}). Please ensure your local FastAPI backend is running with: cd backend && uvicorn main:app --reload --port 8000`
                );
            } else {
                throw new Error(
                    `Unable to connect to backend (${API_URL}). If using Render's free tier, the backend sleeps after 15 min of inactivity and takes ~60s to wake up. Try opening ${API_URL}/health in a new tab to wake it up.`
                );
            }
        }
        throw err;
    }

    if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        let errorMsg = `Request to ${path} failed`;
        if (body.detail) {
            errorMsg = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
        }
        throw new Error(errorMsg);
    }
    return res.json();
}

export const api = {
    signup: (name, email, password) =>
        request("/auth/signup", { method: "POST", body: JSON.stringify({ name, email, password }) }),

    login: (email, password) =>
        request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),

    chooseCharacter: (user_id, character) =>
        request("/user/character", { method: "POST", body: JSON.stringify({ user_id, character }) }),

    createTask: (user_id, title) =>
        request("/tasks", { method: "POST", body: JSON.stringify({ user_id, title }) }),

    listTasks: (user_id) =>
        request(`/tasks?user_id=${encodeURIComponent(user_id)}`),

    getTask: (task_id) => request(`/tasks/${task_id}`),

    completeSubtask: (task_id, subtask_index) =>
        request("/tasks/complete_subtask", {
            method: "POST",
            body: JSON.stringify({ task_id, subtask_index }),
        }),
};
