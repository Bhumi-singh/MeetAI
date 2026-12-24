
import axios from "axios";

const BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8000";

let accessToken = null;
let refreshPromise = null;

export const setAccessToken = (token) => {
    accessToken = token;
};

export const getAccessToken = () => accessToken;

export const authApi = axios.create({
    baseURL: `${BASE_URL}/api/v1/users`,
    withCredentials: true
});

const api = axios.create({
    baseURL: `${BASE_URL}/api/v1/users`,
    withCredentials: true
});

export const refreshAccessToken = async () => {
    if (!refreshPromise) {
        refreshPromise = authApi.post("/refresh")
            .then(({ data }) => {
                setAccessToken(data.accessToken);
                return data.accessToken;
            })
            .catch((error) => {
                setAccessToken(null);
                throw error;
            })
            .finally(() => {
                refreshPromise = null;
            });
    }

    return refreshPromise;
};

api.interceptors.request.use((config) => {
    if (accessToken) {
        config.headers.Authorization =
            `Bearer ${accessToken}`;
    }

    return config;
});

api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        if (
            error.response?.status === 401 &&
            originalRequest &&
            !originalRequest._retry
        ) {
            originalRequest._retry = true;

            try {
                const token = await refreshAccessToken();

                originalRequest.headers.Authorization =
                    `Bearer ${token}`;

                return api(originalRequest);

            } catch (refreshError) {
                setAccessToken(null);

                window.dispatchEvent(
                    new Event("auth:expired")
                );

                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default api;
