import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import { createMission } from "../api/missions";
import Toast from "../components/Toast";

const DEFAULT_POLYGON = [
  [
    [77.59, 12.97],
    [77.6, 12.97],
    [77.6, 12.98],
    [77.59, 12.98],
    [77.59, 12.97],
  ],
];

export default function NewMissionPage() {
  const nav = useNavigate();

  const [name, setName] = useState("Perimeter Scan - Block A");
  const [pattern, setPattern] = useState("PERIMETER");
  const [altitudeM, setAltitudeM] = useState(60);
  const [overlapPct, setOverlapPct] = useState(70);
  const [speedMps, setSpeedMps] = useState(5);
  const [frequencySec, setFrequencySec] = useState(2);
  const [sensors, setSensors] = useState(["RGB"]);
  const [coordsText, setCoordsText] = useState(
    JSON.stringify(DEFAULT_POLYGON, null, 2),
  );
  const [error, setError] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const mutation = useMutation({
    mutationFn: (payload) => createMission(payload),
    onSuccess: (mission) => nav(`/missions/${mission._id}`),
    onError: () => {
      setToastMessage("Failed to create mission");
      setError("Failed to create mission. Check backend.");
    }
  });

  function toggleSensor(s) {
    setSensors((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
    );
  }

  function submit() {
    setError("");
    setToastMessage("")

    let coordinates;
    try {
      coordinates = JSON.parse(coordsText);
      // should be like: [ [ [lng,lat],... ] ]
      if (!Array.isArray(coordinates) || !Array.isArray(coordinates[0])) {
        throw new Error("Invalid polygon format");
      }
    } catch (e) {
      setError(
        "Polygon coordinates JSON is invalid. Must be [[[lng,lat],...]]",
      );
      setToastMessage("Polygon coordinates JSON is invalid. Must be [[[lng,lat],...]]");
      return;
    }

    const payload = {
      name,
      orgId: "",
      siteId: "site_default",
      pattern,
      area: { coordinates },
      params: {
        altitudeM: Number(altitudeM),
        overlapPct: Number(overlapPct),
        speedMps: Number(speedMps),
        capture: {
          frequencySec: Number(frequencySec),
          sensors,
        },
      },
    };

    mutation.mutate(payload);
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <Toast
        message={toastMessage}
        type="error"
        onClose={() => setToastMessage("")}
      />
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl font-semibold">Create Mission</div>
        </div>

        <Link
          to="/missions"
          className="px-3 py-2 rounded-lg border bg-white text-sm"
        >
          Back
        </Link>
      </div>

      <div className="bg-white border rounded-xl shadow-sm p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm text-gray-600">Mission Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">Pattern</label>
            <select
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 bg-white outline-none focus:ring-2 focus:ring-gray-200"
            >
              <option value="PERIMETER">PERIMETER</option>
              <option value="CROSSHATCH">CROSSHATCH</option>
            </select>
          </div>

          <div>
            <label className="text-sm text-gray-600">Altitude (m)</label>
            <input
              type="number"
              value={altitudeM}
              onChange={(e) => setAltitudeM(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">Overlap (%)</label>
            <input
              type="number"
              value={overlapPct}
              onChange={(e) => setOverlapPct(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">Speed (m/s)</label>
            <input
              type="number"
              value={speedMps}
              onChange={(e) => setSpeedMps(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div>
            <label className="text-sm text-gray-600">
              Capture Frequency (sec)
            </label>
            <input
              type="number"
              value={frequencySec}
              onChange={(e) => setFrequencySec(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-gray-200"
            />
          </div>

          <div className="md:col-span-2">
            <label className="text-sm text-gray-600">Sensors</label>
            <div className="mt-2 flex gap-4">
              {["RGB", "THERMAL", "LIDAR"].map((s) => (
                <label key={s} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={sensors.includes(s)}
                    onChange={() => toggleSensor(s)}
                  />
                  {s}
                </label>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="text-sm text-gray-600">
              Polygon Coordinates (JSON)
            </label>
            <textarea
              value={coordsText}
              onChange={(e) => setCoordsText(e.target.value)}
              rows={10}
              className="mt-1 w-full border rounded-lg px-3 py-2 font-mono text-xs outline-none focus:ring-2 focus:ring-gray-200"
            />
            <div className="text-xs text-gray-500 mt-1">
              Format:{" "}
              <span className="font-mono">[[[lng,lat],[lng,lat],...]]</span>{" "}
             
            </div>
          </div>
        </div>



        <div className="flex gap-2 mt-4">
          <button
            onClick={submit}
            disabled={mutation.isPending}
            className="px-4 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {mutation.isPending ? "Creating..." : "Create Mission"}
          </button>
        </div>
      </div>
    </div>
  );
}
