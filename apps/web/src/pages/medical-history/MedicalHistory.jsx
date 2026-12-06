
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Search,
  FileText,
  Pill,
  CalendarDays,
  Activity,
  Clock,
  Eye,
  RefreshCw,
  Filter,
  Stethoscope,
  MapPin,
  UserRound,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./MedicalHistory.css";

const filters = [
  "All",
  "Records",
  "Medicines",
  "Appointments",
];

const typeConfig = {
  Record: {
    icon: FileText,
    color: "record",
    label: "Medical record",
  },
  Medicine: {
    icon: Pill,
    color: "medicine",
    label: "Medicine",
  },
  Appointment: {
    icon: CalendarDays,
    color: "appointment",
    label: "Appointment",
  },
};

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Date unavailable";

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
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

function getDateValue(date) {
  if (!date) return 0;

  const value = new Date(date).getTime();

  return Number.isNaN(value) ? 0 : value;
}

function MedicalHistory() {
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
      if (err.response?.status === 401) {
        sessionStorage.removeItem("medivault_token");
        logout();
        navigate("/", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
          "Unable to load your medical history. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const timeline = useMemo(() => {
    const recordEvents = records.map((record) => ({
      id: record._id,
      type: "Record",
      date: record.recordDate || record.createdAt,
      title: record.title,
      subtitle: record.category,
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
      title: medicine.name,
      subtitle: medicine.dosage,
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
      title: appointment.doctorName,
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

    return [
      ...recordEvents,
      ...medicineEvents,
      ...appointmentEvents,
    ].sort(
      (a, b) => getDateValue(b.date) - getDateValue(a.date)
    );
  }, [records, medicines, appointments]);

  const filteredTimeline = useMemo(() => {
    const query = search.trim().toLowerCase();

    return timeline.filter((item) => {
      const matchesFilter =
        activeFilter === "All" ||
        (activeFilter === "Records" && item.type === "Record") ||
        (activeFilter === "Medicines" && item.type === "Medicine") ||
        (activeFilter === "Appointments" &&
          item.type === "Appointment");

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

    try {
      const response = await api.get(
        `/records/${recordId}/file`,
        { responseType: "blob" }
      );

      const contentType =
        response.headers["content-type"] || "application/octet-stream";

      const blob = new Blob([response.data], { type: contentType });
      const fileUrl = URL.createObjectURL(blob);

      const newWindow = window.open(fileUrl, "_blank");

      if (!newWindow) {
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = "medical-record";
        link.click();
      }

      setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
    } catch (err) {
      if (err.response?.status === 401) {
        sessionStorage.removeItem("medivault_token");
        logout();
        navigate("/", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
          "Unable to open this medical document."
      );
    } finally {
      setOpeningRecord(null);
    }
  };

  return (
    <div className="history-page">
      <header className="history-header">
        <div className="history-header-left">
          <button
            className="history-back"
            onClick={() => navigate("/dashboard")}
            aria-label="Back to dashboard"
          >
            <ArrowLeft size={20} />
          </button>

          <div className="history-brand">
            <div className="history-brand-icon">
              <Activity size={23} />
            </div>

            <div>
              <h2>MediVault</h2>
              <span>Personal health history</span>
            </div>
          </div>
        </div>

        <button
          className="history-refresh"
          onClick={fetchHistory}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      <main className="history-main">
        <section className="history-intro">
          <div>
            <span className="history-eyebrow">
              YOUR HEALTH JOURNEY
            </span>

            <h1>Medical History</h1>

            <p>
              Your medical records, medicines and appointments in one
              chronological timeline.
            </p>
          </div>

          <div className="history-intro-icon">
            <Activity size={38} />
          </div>
        </section>

        <section className="history-stats">
          <div className="history-stat-card">
            <div className="history-stat-icon record-stat">
              <FileText size={21} />
            </div>
            <div>
              <span>Medical records</span>
              <strong>{counts.records}</strong>
            </div>
          </div>

          <div className="history-stat-card">
            <div className="history-stat-icon medicine-stat">
              <Pill size={21} />
            </div>
            <div>
              <span>Medicines</span>
              <strong>{counts.medicines}</strong>
            </div>
          </div>

          <div className="history-stat-card">
            <div className="history-stat-icon appointment-stat">
              <CalendarDays size={21} />
            </div>
            <div>
              <span>Appointments</span>
              <strong>{counts.appointments}</strong>
            </div>
          </div>
        </section>

        <section className="history-content">
          <div className="history-content-heading">
            <div>
              <h2>Health timeline</h2>
              <p>Everything recorded in your MediVault account</p>
            </div>

            <span className="history-total">
              {timeline.length} events
            </span>
          </div>

          <div className="history-controls">
            <div className="history-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search records, medicines, doctors..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="history-filters">
              <Filter size={16} />

              {filters.map((filter) => (
                <button
                  key={filter}
                  className={
                    activeFilter === filter ? "active" : ""
                  }
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="history-error">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button onClick={fetchHistory}>Retry</button>
            </div>
          )}

          {loading ? (
            <div className="history-loading">
              <div className="history-spinner" />
              <p>Loading your health history...</p>
            </div>
          ) : filteredTimeline.length === 0 ? (
            <div className="history-empty">
              <div className="history-empty-icon">
                <Activity size={32} />
              </div>

              <h3>
                {timeline.length === 0
                  ? "Your timeline is empty"
                  : "No matching history found"}
              </h3>

              <p>
                {timeline.length === 0
                  ? "Your medical records, medicines and appointments will appear here when added."
                  : "Try changing your search or selecting another filter."}
              </p>

              {timeline.length === 0 && (
                <button onClick={() => navigate("/medical-records")}>
                  <FileText size={16} />
                  Add medical record
                </button>
              )}
            </div>
          ) : (
            <div className="history-timeline">
              {filteredTimeline.map((item) => {
                const config = typeConfig[item.type];
                const Icon = config.icon;

                return (
                  <article
                    className="history-event"
                    key={`${item.type}-${item.id}`}
                  >
                    <div className={`history-event-marker ${config.color}`}>
                      <Icon size={19} />
                    </div>

                    <div className="history-event-card">
                      <div className="history-event-top">
                        <span className={`history-type ${config.color}`}>
                          {config.label}
                        </span>

                        <span
                          className={`history-status ${String(
                            item.status
                          )
                            .toLowerCase()
                            .replace(/\s+/g, "-")}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <h3>{item.title}</h3>
                      <div className="history-event-subtitle">
                        {item.subtitle}
                      </div>

                      {item.description && (
                        <p className="history-event-description">
                          {item.description}
                        </p>
                      )}

                      <div className="history-event-footer">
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
                            <span className="history-location">
                              <MapPin size={14} />
                              {item.original.hospital}
                            </span>
                          )}

                        {item.type === "Medicine" &&
                          item.original.prescribingDoctor && (
                            <span className="history-location">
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

        <footer className="history-footer">
          <Stethoscope size={16} />
          Your health information is private and accessible through your
          authenticated MediVault account.
        </footer>
      </main>
    </div>
  );
}

export default MedicalHistory;
