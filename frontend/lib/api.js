export const sceneObjects = [{ id: "plinth", label: "Display plinth", x: 48, y: 51 }, { id: "hatch", label: "AV hatch", x: 63, y: 52 }, { id: "alarm", label: "Laptop", x: 22, y: 72 }, { id: "case", label: "Road case", x: 79, y: 77 }, { id: "stream", label: "Notice board", x: 17, y: 30 }, { id: "key", label: "Papers", x: 30, y: 79 }, { id: "repair", label: "Projector", x: 75, y: 24 }, { id: "contract", label: "Folder", x: 39, y: 77 }, { id: "camera", label: "Camera cache", x: 87, y: 19 }];
export function playerId() { if (typeof window === "undefined")
    return ""; let id = localStorage.getItem("plot-twist-player"); if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("plot-twist-player", id);
} return id; }
export const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
export async function api(path, method = "GET", body) { const headers = { "Content-Type": "application/json" }; if (demoMode)
    headers["X-Demo-Player"] = playerId();
else {
    const token = localStorage.getItem("plot-twist-access-token");
    if (token)
        headers.Authorization = `Bearer ${token}`;
} ; const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const request = async () => {
    try {
        return await fetch(`${apiUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: "no-store" });
    } catch {
        throw new Error(demoMode ? "The game API is offline. Run npm.cmd run dev from the project root." : `The game API is unavailable at ${apiUrl}.`);
    }
};
let res = await request(); if (res.status === 401 && !demoMode) {
    const refresh = localStorage.getItem("plot-twist-refresh-token"), url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (refresh && url && key) {
        const auth = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { "Content-Type": "application/json", apikey: key }, body: JSON.stringify({ refresh_token: refresh }) });
        if (auth.ok) {
            const data = await auth.json();
            localStorage.setItem("plot-twist-access-token", data.access_token);
            localStorage.setItem("plot-twist-refresh-token", data.refresh_token);
            headers.Authorization = `Bearer ${data.access_token}`;
            res = await request();
        }
        else {
            localStorage.removeItem("plot-twist-access-token");
            localStorage.removeItem("plot-twist-refresh-token");
        }
    }
} if (!res.ok) {
    let detail = "Request failed";
    try {
        detail = (await res.json()).detail || detail;
    }
    catch { }
    throw new Error(detail);
} return res.json(); }
