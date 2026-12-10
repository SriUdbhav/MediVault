
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Clock,
  Eye,
  FileText,
  Filter,
  MapPin,
  Pill,
  RefreshCw,
  Search,
  Stethoscope,
  UserRound,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import api from "../../../services/api";
import "./MobileMedicalHistory.css";

const filters = ["All", "Records", "Medicines", "Appointments"];

const typeConfig = {
  Record: {
    icon: FileText,
    label: "Medical record",
    color: "record",
  },
  Medicine: {
    icon: Pill,
    label: "Medicine",
    color: "medicine",
  },
  Appointment: {
    icon: CalendarDays,
    label: "Appointment",
    color: "appointment",
  },
};

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(time) {
  if (!time) return "";

  const [hours, minutes] = time.split(":").map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function dateValue(date) {
  if (!date) return 0;
  const value = new Date(date).getTime();
  return Number.isNaN(value) ? 0 : value;
}

export default function MobileMedicalHistory() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [records, setRecords] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [appointments, setAppointments] = useState([]);

  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openingRecord, setOpeningRecord] = useState(null);

  const handleUnauthorized = useCallback(
    (err) => {
      if (err.response?.status === 401) {
        logout();
        navigate("/", { replace: true });
        return true;
      }
      return false;
    },
    [logout, navigate]
  );

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [recordResponse, medicineResponse, appointmentResponse] =
        await Promise.all([
          api.get("/records"),
          api.get("/medicines"),
          api.get("/appointments"),
        ]);

      setRecords(recordResponse.data?.records || []);
      setMedicines(medicineResponse.data?.medicines || []);
      setAppointments(appointmentResponse.data?.appointments || []);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to load your medical history. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const timeline = useMemo(() => {
    const recordEvents = records.map((record) => ({
      id: record._id,
      type: "Record",
      date: record.recordDate || record.createdAt,
      title: record.title || record.recordName || "Medical record",
      subtitle: record.category || record.type || "Medical document",
      description: [
        record.hospital,
        record.doctor ? `Doctor: ${record.doctor}` : "",
        record.description,
      ]
        .filter(Boolean)
        .join(" · "),
      status: "Uploaded",
      original: record,
    }));

    const medicineEvents = medicines.map((medicine) => ({
      id: medicine._id,
      type: "Medicine",
      date: medicine.startDate || medicine.createdAt,
      title: medicine.name || "Medicine",
      subtitle: medicine.dosage || "Dosage not specified",
      description: [
        medicine.frequency,
        medicine.prescribingDoctor
          ? `Prescribed by ${medicine.prescribingDoctor}`
          : "",
        medicine.instructions,
      ]
        .filter(Boolean)
        .join(" · "),
      status: medicine.status || "Active",
      original: medicine,
    }));

    const appointmentEvents = appointments.map((appointment) => ({
      id: appointment._id,
      type: "Appointment",
      date: appointment.appointmentDate,
      title: appointment.doctorName || "Doctor consultation",
      subtitle: appointment.specialty || "Doctor consultation",
      description: [
        appointment.hospital,
        appointment.appointmentTime
          ? formatTime(appointment.appointmentTime)
          : "",
        appointment.reason,
      ]
        .filter(Boolean)
        .join(" · "),
      status: appointment.status || "Upcoming",
      original: appointment,
    }));

    return [...recordEvents, ...medicineEvents, ...appointmentEvents].sort(
      (a, b) => dateValue(b.date) - dateValue(a.date)
    );
  }, [records, medicines, appointments]);

  const filteredTimeline = useMemo(() => {
    const query = search.trim().toLowerCase();

    return timeline.filter((item) => {
      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "Records" && item.type === "Record") ||
        (activeFilter === "Medicines" && item.type === "Medicine") ||
        (activeFilter === "Appointments" && item.type === "Appointment");

      const searchable = [
        item.title,
        item.subtitle,
        item.description,
        item.status,
        item.type,
      ]
        .join(" ")
        .toLowerCase();

      return matchesFilter && (!query || searchable.includes(query));
    });
  }, [timeline, activeFilter, search]);

  const counts = {
    records: records.length,
    medicines: medicines.length,
    appointments: appointments.length,
  };

  const openRecord = async (recordId) => {
    setOpeningRecord(recordId);
    setError("");

    try {
      const response = await api.get(`/records/${recordId}/file`, {
        responseType: "blob",
      });

      const contentType =
        response.headers["content-type"] || "application/octet-stream";

      const blob = new Blob([response.data], { type: contentType });
      const fileUrl = URL.createObjectURL(blob);
      const newWindow = window.open(fileUrl, "_blank");

      if (!newWindow) {
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = "medical-record";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }

      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to open this medical document."
        );
      }
    } finally {
      setOpeningRecord(null);
    }
  };

  return (
    <div className="mmh-page">
      <header className="mmh-header">
        <button
          className="mmh-back"
          onClick={() => navigate("/dashboard")}
          aria-label="Back to dashboard"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="mmh-brand">
          <div className="mmh-brand-icon">
            <Activity size={21} />
          </div>
          <div>
            <strong>MediVault</strong>
            <span>Medical History</span>
          </div>
        </div>

        <button
          className="mmh-refresh"
          onClick={fetchHistory}
          disabled={loading}
          aria-label="Refresh history"
        >
          <RefreshCw size={18} className={loading ? "mmh-spinning" : ""} />
        </button>
      </header>

      <main className="mmh-main">
        <section className="mmh-intro">
          <span className="mmh-eyebrow">YOUR HEALTH JOURNEY</span>
          <h1>Medical History</h1>
          <p>
            Your records, medicines and appointments, organized in one
            chronological timeline.
          </p>
          <div className="mmh-intro-meta">
            <Stethoscope size={15} />
            Your personal health overview
          </div>
        </section>

        <section className="mmh-stats">
          <article className="mmh-stat">
            <div className="mmh-stat-icon record">
              <FileText size={19} />
            </div>
            <div>
              <span>Records</span>
              <strong>{counts.records}</strong>
            </div>
          </article>

          <article className="mmh-stat">
            <div className="mmh-stat-icon medicine">
              <Pill size={19} />
            </div>
            <div>
              <span>Medicines</span>
              <strong>{counts.medicines}</strong>
            </div>
          </article>

          <article className="mmh-stat">
            <div className="mmh-stat-icon appointment">
              <CalendarDays size={19} />
            </div>
            <div>
              <span>Visits</span>
              <strong>{counts.appointments}</strong>
            </div>
          </article>
        </section>

        <section className="mmh-timeline-section">
          <div className="mmh-section-heading">
            <div>
              <h2>Health timeline</h2>
              <p>Your complete activity history</p>
            </div>
            <span className="mmh-event-count">{timeline.length} events</span>
          </div>

          <div className="mmh-search">
            <Search size={18} />
            <input
              type="search"
              placeholder="Search doctors, records, medicines..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="mmh-filter-heading">
            <Filter size={15} />
            <span>Filter by type</span>
          </div>

          <div className="mmh-filters">
            {filters.map((filter) => (
              <button
                key={filter}
                className={activeFilter === filter ? "active" : ""}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          {error && (
            <div className="mmh-error">
              <AlertCircle size={17} />
              <span>{error}</span>
              <button onClick={fetchHistory}>Retry</button>
            </div>
          )}

          {loading ? (
            <div className="mmh-state">
              <div className="mmh-spinner" />
              <p>Loading your health history...</p>
            </div>
          ) : filteredTimeline.length === 0 ? (
            <div className="mmh-state mmh-empty">
              <div className="mmh-empty-icon">
                <Activity size={30} />
              </div>
              <h3>
                {timeline.length === 0
                  ? "Your timeline is empty"
                  : "No matching history"}
              </h3>
              <p>
                {timeline.length === 0
                  ? "Your medical records, medicines and appointments will appear here when added."
                  : "Try another search or select a different filter."}
              </p>
              {timeline.length === 0 && (
                <button onClick={() => navigate("/medical-records")}>
                  <FileText size={16} />
                  View medical records
                </button>
              )}
            </div>
          ) : (
            <div className="mmh-timeline">
              {filteredTimeline.map((item) => {
                const config = typeConfig[item.type];
                const Icon = config.icon;

                return (
                  <article
                    className="mmh-event"
                    key={`${item.type}-${item.id}`}
                  >
                    <div className={`mmh-marker ${config.color}`}>
                      <Icon size={17} />
                    </div>

                    <div className="mmh-event-card">
                      <div className="mmh-event-top">
                        <span className={`mmh-type ${config.color}`}>
                          {config.label}
                        </span>
                        <span
                          className={`mmh-status ${String(item.status)
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <h3>{item.title}</h3>
                      <div className="mmh-subtitle">{item.subtitle}</div>

                      {item.description && (
                        <p className="mmh-description">{item.description}</p>
                      )}

                      <div className="mmh-event-footer">
                        <span>
                          <Clock size={14} />
                          {formatDate(item.date)}
                        </span>

                        {item.type === "Record" && (
                          <button
                            onClick={() => openRecord(item.id)}
                            disabled={openingRecord === item.id}
                          >
                            <Eye size={15} />
                            {openingRecord === item.id
                              ? "Opening..."
                              : "View document"}
                          </button>
                        )}

                        {item.type === "Appointment" &&
                          item.original.hospital && (
                            <span>
                              <MapPin size={14} />
                              {item.original.hospital}
                            </span>
                          )}

                        {item.type === "Medicine" &&
                          item.original.prescribingDoctor && (
                            <span>
                              <UserRound size={14} />
                              {item.original.prescribingDoctor}
                            </span>
                          )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="mmh-footer">
          <Stethoscope size={16} />
          Your health information is available through your authenticated
          MediVault account.
        </footer>
      </main>
    </div>
  );
}
