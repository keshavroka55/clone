import { useState, useEffect } from "react";
import { XCircle, CheckCircle, Info, AlertTriangle, X } from "lucide-react";

const Alert = ({ message, type = "info", duration = 5000, onClose }) => {
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        if (duration && duration > 0) {
            const timer = setTimeout(() => {
                setIsVisible(false);
                if (onClose) onClose();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [duration, onClose]);

    if (!isVisible || !message) return null;

    const alertStyles = {
        success: {
            bg: "bg-green-500/10",
            border: "border-green-500/20",
            text: "text-green-400",
            icon: CheckCircle,
        },
        error: {
            bg: "bg-red-500/10",
            border: "border-red-500/20",
            text: "text-red-400",
            icon: XCircle,
        },
        warning: {
            bg: "bg-yellow-500/10",
            border: "border-yellow-500/20",
            text: "text-yellow-400",
            icon: AlertTriangle,
        },
        info: {
            bg: "bg-accent/10",
            border: "border-accent/20",
            text: "text-accent",
            icon: Info,
        },
    };

    const style = alertStyles[type] || alertStyles.info;
    const Icon = style.icon;

    const handleClose = () => {
        setIsVisible(false);
        if (onClose) onClose();
    };

    return (
        <div className={`mb-4 p-4 rounded-xl border ${style.bg} ${style.border} ${style.text} animate-slideDown`}>
            <div className="flex items-start gap-3">
                <Icon className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="flex-1 text-sm">{message}</div>
                <button
                    onClick={handleClose}
                    className="shrink-0 hover:opacity-70 transition"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
};

export default Alert;