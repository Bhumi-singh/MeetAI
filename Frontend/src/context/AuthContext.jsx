
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

import { useNavigate } from "react-router-dom";

import api, {
    authApi,
    setAccessToken,
    refreshAccessToken
} from "../services/api";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [userData, setUserData] = useState(null);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();

    useEffect(() => {
        let active = true;

        const initializeAuth = async () => {
            try {
                await refreshAccessToken();

                const { data } = await api.get("/me");

                if (active) {
                    setUserData(data.user);
                }
            } catch {
                if (active) {
                    setUserData(null);
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        const handleExpired = () => {
            setUserData(null);
            setAccessToken(null);
            navigate("/auth");
        };

        window.addEventListener(
            "auth:expired",
            handleExpired
        );

        initializeAuth();

        return () => {
            active = false;

            window.removeEventListener(
                "auth:expired",
                handleExpired
            );
        };
    }, [navigate]);

    const handleRegister = async (
        name,
        username,
        password
    ) => {
        const { data } = await authApi.post("/register", {
            name,
            username,
            password
        });

        return data.message;
    };

    const handleLogin = async (username, password) => {
        const { data } = await authApi.post("/login", {
            username,
            password
        });

        setAccessToken(data.accessToken);
        setUserData(data.user);

        localStorage.removeItem("token");

        navigate("/home");

        return data;
    };

    const handleLogout = async () => {
        try {
            await api.post("/logout");
        } catch (error) {
            if (error.response?.status !== 401) {
                throw error;
            }
        }

        setAccessToken(null);
        setUserData(null);

        localStorage.removeItem("token");

        navigate("/auth");
    };

    const getHistoryOfUser = async () => {
        const { data } = await api.get("/get_all_activity");
        return data;
    };

    const addToUserHistory = async (meetingCode) => {
        const { data } = await api.post("/add_to_activity", {
            meeting_code: meetingCode
        });

        return data;
    };

    return (
        <AuthContext.Provider value={{
            userData,
            setUserData,
            user: userData,
            loading,
            isAuthenticated: Boolean(userData),
            handleRegister,
            handleLogin,
            handleLogout,
            getHistoryOfUser,
            addToUserHistory
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
