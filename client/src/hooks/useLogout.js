import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { authService } from "../services/auth.service";

export default function useLogout() {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await authService.logout();
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            logout(); // This already navigates to /login via AuthContext
            navigate("/login"); // Ensure navigation happens
        }
    };

    return handleLogout;
}
