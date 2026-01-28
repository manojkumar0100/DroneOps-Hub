import StatusBadge from "./StatusBadge";
import BatteryBar from "./BatteryBar";

function formatTimeAgo(dateStr) {
  if (!dateStr) return "—";
  const dt = new Date(dateStr);
  const sec = Math.floor((Date.now() - dt.getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return `${day}d ago`;
}

export default function DronesTable({ drones, onEdit }) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
        <h3 className="font-semibold text-gray-900">Drones</h3>
        <span className="text-sm text-gray-600">{drones.length} shown</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-6 py-3 font-semibold text-gray-700">
                Name
              </th>
              <th className="text-left px-6 py-3 font-semibold text-gray-700">
                Status
              </th>
              <th className="text-left px-6 py-3 font-semibold text-gray-700">
                Battery
              </th>
              <th className="text-left px-6 py-3 font-semibold text-gray-700">
                Last Seen
              </th>
              <th className="text-left px-6 py-3 font-semibold text-gray-700">
                Location
              </th>
              <th className="text-left px-6 py-3 font-semibold text-gray-700">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {drones.map((d) => {
              const coords = d?.lastLocation?.coordinates;
              const loc =
                Array.isArray(coords) && coords.length === 2
                  ? `${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}`
                  : "—";

              return (
                <tr key={d._id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 font-medium text-gray-900">
                    {d.name}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={d.status} />
                  </td>
                  <td className="px-6 py-4">
                    <BatteryBar value={d.batteryPct} />
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {formatTimeAgo(d.lastSeenAt)}
                  </td>
                  <td className="px-6 py-4">
                    {loc !== "—" ? (
                      <div className="text-xs text-gray-600 space-y-1">
                        <div><span className="font-medium text-gray-700">Lat:</span> {coords[1].toFixed(4)}</div>
                        <div><span className="font-medium text-gray-700">Lng:</span> {coords[0].toFixed(4)}</div>
                      </div>
                    ) : (
                      <span className="text-gray-600">—</span>
                    )}
                  </td>
                  <td><button
                    className="px-3 py-1.5 rounded-lg border bg-white text-sm disabled:opacity-50"
                    disabled={d.status === "IN_MISSION"}
                    title={
                      d.status === "IN_MISSION"
                        ? "Cannot edit while in mission"
                        : "Edit drone"
                    }
                    onClick={() => onEdit(d)}
                  >
                    Edit
                  </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {drones.length === 0 && (
        <div className="px-6 py-12 text-center text-gray-500">
          No drones found
        </div>
      )}
    </div>
  );
}
