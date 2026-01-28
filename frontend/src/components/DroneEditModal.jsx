import { useEffect, useMemo, useState } from "react";
import Toast from "./Toast";

const STATUS_OPTIONS = ["AVAILABLE", "OFFLINE", "CHARGING"];

export default function DroneEditModal({
  open,
  onClose,
  drone,
  onSubmit,
  isSaving,
}) {
  const [status, setStatus] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const coords = useMemo(
    () => drone?.lastLocation?.coordinates || null,
    [drone],
  );

  useEffect(() => {
    if (!drone) return;
    setStatus(drone.status || "AVAILABLE");

    const dLng = coords?.[0];
    const dLat = coords?.[1];

    setLat(dLat != null ? String(dLat) : "");
    setLng(dLng != null ? String(dLng) : "");
  }, [drone, coords]);

  if (!open) return null;

  const disabled = !drone || isSaving;

  return (
    <>
      <Toast
        message={toastMessage}
        type="error"
        onClose={() => setToastMessage("")}
      />
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* overlay */}
        <div
          className="absolute inset-0 bg-black/40"
          onClick={disabled ? undefined : onClose}
        />

        {/* modal */}
        <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl border p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xl font-semibold">Edit Drone</div>
              <div className="text-sm text-gray-600">
                Update status and location
              </div>
            </div>
            <button
              className="px-3 py-1.5 rounded-lg border text-sm bg-white"
              onClick={onClose}
              disabled={disabled}
            >
              Close
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3">
            <div className="border rounded-xl p-3 bg-gray-50">
              <div className="text-sm text-gray-600">Drone</div>
              <div className="font-semibold">{drone?.name || "—"}</div>
            </div>

            <div>
              <label className="text-sm text-gray-600">Status</label>
              <select
                className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={disabled}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-gray-600">Latitude</label>
                <input
                  className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="12.9716"
                  disabled={disabled}
                />
              </div>
              <div>
                <label className="text-sm text-gray-600">Longitude</label>
                <input
                  className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="77.5946"
                  disabled={disabled}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-2">
              <button
                className="px-3 py-2 rounded-lg border bg-white text-sm"
                onClick={onClose}
                disabled={disabled}
              >
                Cancel
              </button>

              <button
                className="px-3 py-2 rounded-lg bg-gray-900 text-white text-sm disabled:opacity-50"
                disabled={disabled}
                onClick={() => {
                  const payload = {};

                  if (status) payload.status = status;

                  // Only send location if both present
                  const latNum = lat === "" ? null : Number(lat);
                  const lngNum = lng === "" ? null : Number(lng);

                  if (lat !== "" || lng !== "") {
                    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
                      setToastMessage(
                        "Latitude/Longitude must be valid numbers.",
                      );
                      return;
                    }
                    payload.lastLocation = { lat: latNum, lng: lngNum };
                  }

                  onSubmit(payload);
                }}
              >
                {isSaving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
