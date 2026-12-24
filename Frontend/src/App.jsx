import "./App.css";
import {
    Route,
    BrowserRouter as Router,
    Routes
} from "react-router-dom";

import LandingPage from "./pages/landing.jsx";
import Authentication from "./pages/authentication.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import VideoMeet from "./pages/VideoMeet.jsx";
import ProtectedRoute from "./components/ProtectedRoute";
import HomeComponent from "./pages/home";
import History from "./pages/history.jsx";

function App() {
    return (
        <div className="App">
            <Router>
                <AuthProvider>
                    
<Routes>
    <Route
        path="/"
        element={<LandingPage />}
    />

    <Route
        path="/auth"
        element={<Authentication />}
    />

    <Route
        path="/home"
        element={
            <ProtectedRoute>
                <HomeComponent />
            </ProtectedRoute>
        }
    />

    <Route
        path="/:url"
        element={
            <ProtectedRoute>
                <VideoMeet />
            </ProtectedRoute>
        }
    />

    <Route 
        path="/history" 
        element={
            <ProtectedRoute>
                <History />
            </ProtectedRoute>
        } 
    />
</Routes>

                </AuthProvider>
            </Router>
        </div>
    );
}

export default App;