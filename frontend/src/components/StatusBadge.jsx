const styles = {
  AVAILABLE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  IN_MISSION: "bg-blue-50 text-blue-700 border-blue-200",
  CHARGING: "bg-amber-50 text-amber-700 border-amber-200",
  OFFLINE: "bg-gray-100 text-gray-600 border-gray-300"
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1.5 rounded-full border text-xs font-medium ${
        styles[status] || "bg-gray-50 text-gray-700 border-gray-200"
      }`}
    >
      {status}
    </span>
  );
}
