const styles = {
  DRAFT: "bg-gray-50 text-gray-700 border-gray-200",
  READY: "bg-green-50 text-green-700 border-green-200",
  IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
  PAUSED: "bg-yellow-50 text-yellow-700 border-yellow-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ABORTED: "bg-red-50 text-red-700 border-red-200"
};

export default function StatusPill({ status }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-1 rounded-md border text-xs font-semibold ${
        styles[status] || "bg-gray-50 text-gray-700 border-gray-200"
      }`}
    >
      {status}
    </span>
  );
}
