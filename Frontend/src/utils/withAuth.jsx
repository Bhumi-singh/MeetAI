import ProtectedRoute from "../components/ProtectedRoute";

const withAuth = (Component) => {
    return function AuthenticatedComponent(props) {
        return (
            <ProtectedRoute>
                <Component {...props} />
            </ProtectedRoute>
        );
    };
};

export default withAuth;