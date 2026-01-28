import { useEffect, useState } from "react";

export default function Toast({ message, type = "error", duration = 4000, onClose }) {
  const [isVisible, setIsVisible] = useState(!!message);

  useEffect(() => {
    if (!message) {
      setIsVisible(false);
      return;
    }

    setIsVisible(true);
    const timer = setTimeout(() => {
      setIsVisible(false);
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!isVisible) return null;

  const bgColor = type === "error" ? "bg-red-500" : type === "success" ? "bg-green-500" : "bg-blue-500";
  const icon = type === "error" ? "✕" : type === "success" ? "✓" : "ℹ";

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in fade-in slide-in-from-bottom-5">
      <div className={`${bgColor} text-white px-5 py-3 rounded-lg shadow-lg flex items-center gap-3 max-w-md`}>
        <span className="text-lg font-bold">{icon}</span>
        <span className="text-sm">{message}</span>
        <button
          onClick={() => {
            setIsVisible(false);
            onClose?.();
          }}
          className="ml-2 text-white hover:opacity-75 transition"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
