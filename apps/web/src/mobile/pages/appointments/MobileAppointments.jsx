
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Clock,
  Plus,
  Search,
  Stethoscope,
  Hospital,
  UserRound,
  Check,
  X,
  Edit3,
  Trash2,
  CheckCircle2,
  CalendarCheck,
  AlertCircle,
} from "lucide-react";

import { useOutletContext } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import api from "../../../services/api";
import "./MobileAppointments.css";

const emptyForm = {
  doctorName: "",
  specialty: "",
  hospital: "",
  contactNumber: "",
  appointmentDate: "",
  appointmentTime: "",
  reason: "",
};

const getLocalDate = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Date(
    date.getTime() + date.getTimezoneOffset() * 60000
  ).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";

  const [hours, minutes] = value.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

export default function MobileAppointments() {
  const { logout } = useAuth();

  const outletContext = useOutletContext() || {};
  const theme = outletContext.theme || "light";

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleUnauthorized = useCallback(() => {
    logout();
    window.location.assign("/");
  }, [logout]);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get("/appointments");

      setAppointments(response.data.appointments || []);
      setError("");
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to load appointments."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  // Lock background scrolling while the modal is open.
  useEffect(() => {
    if (!modalOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [modalOpen]);

  // Escape closes the modal when a save is not in progress.
  useEffect(() => {
    if (!modalOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) {
        closeModal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOpen, saving]);

  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return appointments.filter((appointment) => {
      const matchesFilter =
        activeFilter === "All" ||
        appointment.status === activeFilter;

      const matchesSearch =
        !query ||
        [
          appointment.doctorName,
          appointment.specialty,
          appointment.hospital,
          appointment.reason,
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(query)
          );

      return matchesFilter && matchesSearch;
    });
  }, [appointments, search, activeFilter]);

  const upcomingCount = appointments.filter(
    (item) => item.status === "Upcoming"
  ).length;

  const completedCount = appointments.filter(
    (item) => item.status === "Completed"
  ).length;

  const openAddModal = () => {
    setEditingId(null);

    setForm({
      ...emptyForm,
      appointmentDate: getLocalDate(),
    });

    setError("");
    setModalOpen(true);
  };

  const openEditModal = (appointment) => {
    setEditingId(appointment._id);

    setForm({
      doctorName: appointment.doctorName || "",
      specialty: appointment.specialty || "",
      hospital: appointment.hospital || "",
      contactNumber: appointment.contactNumber || "",
      appointmentDate: appointment.appointmentDate
        ? new Date(appointment.appointmentDate)
            .toISOString()
            .slice(0, 10)
        : "",
      appointmentTime: appointment.appointmentTime || "",
      reason: appointment.reason || "",
    });

    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (
      !form.doctorName.trim() ||
      !form.hospital.trim() ||
      !form.appointmentDate ||
      !form.appointmentTime
    ) {
      setError("Please complete all required fields.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        ...form,
        doctorName: form.doctorName.trim(),
        specialty: form.specialty.trim(),
        hospital: form.hospital.trim(),
        contactNumber: form.contactNumber.trim(),
        reason: form.reason.trim(),
      };

      if (editingId) {
        await api.put(`/appointments/${editingId}`, payload);
        setSuccess("Appointment updated successfully.");
      } else {
        await api.post("/appointments", payload);
        setSuccess("Appointment added successfully.");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      await fetchAppointments();
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to save appointment."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id, status) => {
    try {
      setError("");
      setSuccess("");

      await api.patch(`/appointments/${id}/status`, { status });

      setAppointments((previous) =>
        previous.map((item) =>
          item._id === id ? { ...item, status } : item
        )
      );

      setSuccess(`Appointment marked ${status.toLowerCase()}.`);
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to update appointment."
        );
      }
    }
  };

  const deleteAppointment = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this appointment?"
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await api.delete(`/appointments/${id}`);

      setAppointments((previous) =>
        previous.filter((item) => item._id !== id)
      );

      setSuccess("Appointment deleted successfully.");
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to delete appointment."
        );
      }
    }
  };

  return (
    <main className="mobile-appointments">
      <header className="ma-header">
        <div className="ma-header-copy">
          <span className="ma-eyebrow">HEALTH MANAGEMENT</span>
          <h1>Appointments</h1>
          <p>Manage your doctor visits and consultations.</p>
        </div>

        <button
          type="button"
          className="ma-add-button"
          onClick={openAddModal}
        >
          <Plus size={18} />
          <span>Add</span>
        </button>
      </header>

      {error && !modalOpen && (
        <div className="ma-alert ma-error">
          <AlertCircle size={16} />
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="ma-alert ma-success">
          <CheckCircle2 size={16} />
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <section className="ma-stats">
        <article className="ma-stat">
          <div className="ma-stat-icon blue">
            <CalendarDays size={20} />
          </div>
          <div>
            <strong>{loading ? "—" : appointments.length}</strong>
            <span>Total visits</span>
          </div>
        </article>

        <article className="ma-stat">
          <div className="ma-stat-icon orange">
            <Clock size={20} />
          </div>
          <div>
            <strong>{loading ? "—" : upcomingCount}</strong>
            <span>Upcoming</span>
          </div>
        </article>

        <article className="ma-stat">
          <div className="ma-stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <strong>{loading ? "—" : completedCount}</strong>
            <span>Completed</span>
          </div>
        </article>
      </section>

      <section className="ma-content">
        <div className="ma-section-heading">
          <div>
            <h2>Your appointments</h2>
            <p>Keep your healthcare schedule organized.</p>
          </div>
          <span>{filteredAppointments.length} items</span>
        </div>

        <div className="ma-search">
          <Search size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search doctor, hospital..."
            aria-label="Search appointments"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="ma-filters">
          {["All", "Upcoming", "Completed", "Cancelled"].map(
            (filter) => (
              <button
                type="button"
                key={filter}
                className={
                  activeFilter === filter ? "active" : ""
                }
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            )
          )}
        </div>

        {loading ? (
          <div className="ma-empty">
            <CalendarDays size={25} />
            <p>Loading your appointments...</p>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="ma-empty">
            <CalendarCheck size={38} />

            <h3>
              {search || activeFilter !== "All"
                ? "No matching appointments"
                : "No appointments yet"}
            </h3>

            <p>
              {search || activeFilter !== "All"
                ? "Try changing your search or filter."
                : "Add your next doctor visit to keep your healthcare organized."}
            </p>

            {!search && activeFilter === "All" && (
              <button
                type="button"
                className="ma-add-button"
                onClick={openAddModal}
              >
                <Plus size={17} />
                Add appointment
              </button>
            )}
          </div>
        ) : (
          <div className="ma-list">
            {filteredAppointments.map((appointment) => (
              <article className="ma-card" key={appointment._id}>
                <div className="ma-card-top">
                  <div className="ma-date">
                    <CalendarDays size={16} />

                    <strong>
                      {formatDate(appointment.appointmentDate)}
                    </strong>

                    {appointment.appointmentTime && (
                      <span>
                        {formatTime(appointment.appointmentTime)}
                      </span>
                    )}
                  </div>

                  <span
                    className={`ma-status ${(appointment.status || "")
                      .toLowerCase()}`}
                  >
                    {appointment.status}
                  </span>
                </div>

                <div className="ma-doctor">
                  <div className="ma-doctor-icon">
                    <Stethoscope size={20} />
                  </div>

                  <div>
                    <h3>Dr. {appointment.doctorName}</h3>
                    <p>
                      {appointment.specialty ||
                        "Medical consultation"}
                    </p>
                  </div>
                </div>

                <div className="ma-meta">
                  <span>
                    <Hospital size={15} />
                    {appointment.hospital}
                  </span>

                  {appointment.contactNumber && (
                    <span>
                      <UserRound size={15} />
                      {appointment.contactNumber}
                    </span>
                  )}
                </div>

                {appointment.reason && (
                  <p className="ma-reason">
                    {appointment.reason}
                  </p>
                )}

                <div className="ma-actions">
                  {appointment.status === "Upcoming" && (
                    <>
                      <button
                        type="button"
                        className="ma-complete"
                        onClick={() =>
                          changeStatus(
                            appointment._id,
                            "Completed"
                          )
                        }
                      >
                        <Check size={15} />
                        Complete
                      </button>

                      <button
                        type="button"
                        className="ma-cancel"
                        onClick={() =>
                          changeStatus(
                            appointment._id,
                            "Cancelled"
                          )
                        }
                      >
                        <X size={15} />
                        Cancel
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    className="ma-edit"
                    onClick={() => openEditModal(appointment)}
                  >
                    <Edit3 size={15} />
                    Edit
                  </button>

                  <button
                    type="button"
                    className="ma-delete"
                    onClick={() =>
                      deleteAppointment(appointment._id)
                    }
                    aria-label="Delete appointment"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* PORTAL MODAL — rendered directly under document.body */}
      {modalOpen &&
        createPortal(
          <div
            className="ma-portal-root medivault-mobile mobile-layout"
            data-theme={theme}
          >
            <div
              className="ma-overlay"
              onMouseDown={(event) => {
                if (
                  event.target === event.currentTarget &&
                  !saving
                ) {
                  closeModal();
                }
              }}
            >
              <section
                className="ma-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="ma-modal-title"
              >
                <header className="ma-modal-header">
                  <div>
                    <span className="ma-eyebrow">
                      HEALTH MANAGEMENT
                    </span>

                    <h2 id="ma-modal-title">
                      {editingId
                        ? "Edit appointment"
                        : "Add appointment"}
                    </h2>

                    <p>Enter your doctor visit details.</p>
                  </div>

                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    aria-label="Close"
                  >
                    <X size={20} />
                  </button>
                </header>

                <form onSubmit={handleSubmit}>
                  <div className="ma-form-grid">
                    <label>
                      Doctor name *
                      <input
                        name="doctorName"
                        value={form.doctorName}
                        onChange={handleChange}
                        placeholder="e.g. Anil Kumar"
                        maxLength={120}
                        required
                      />
                    </label>

                    <label>
                      Specialty
                      <input
                        name="specialty"
                        value={form.specialty}
                        onChange={handleChange}
                        placeholder="e.g. Cardiologist"
                        maxLength={120}
                      />
                    </label>

                    <label className="full">
                      Hospital / Clinic *
                      <input
                        name="hospital"
                        value={form.hospital}
                        onChange={handleChange}
                        placeholder="Enter hospital or clinic name"
                        maxLength={150}
                        required
                      />
                    </label>

                    <label>
                      Contact number
                      <input
                        name="contactNumber"
                        value={form.contactNumber}
                        onChange={handleChange}
                        placeholder="Phone number"
                        maxLength={20}
                      />
                    </label>

                    <label>
                      Appointment date *
                      <input
                        type="date"
                        name="appointmentDate"
                        value={form.appointmentDate}
                        onChange={handleChange}
                        required
                      />
                    </label>

                    <label>
                      Appointment time *
                      <input
                        type="time"
                        name="appointmentTime"
                        value={form.appointmentTime}
                        onChange={handleChange}
                        required
                      />
                    </label>

                    <label className="full">
                      Reason for visit
                      <textarea
                        name="reason"
                        value={form.reason}
                        onChange={handleChange}
                        placeholder="Describe the reason for your visit..."
                        rows={3}
                        maxLength={1000}
                      />
                    </label>
                  </div>

                  {error && (
                    <div className="ma-form-error" role="alert">
                      <AlertCircle size={15} />
                      {error}
                    </div>
                  )}

                  <footer className="ma-modal-footer">
                    <button
                      type="button"
                      className="ma-modal-cancel"
                      onClick={closeModal}
                      disabled={saving}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="ma-save"
                      disabled={saving}
                    >
                      {saving
                        ? "Saving..."
                        : editingId
                          ? "Save changes"
                          : "Add appointment"}
                    </button>
                  </footer>
                </form>
              </section>
            </div>
          </div>,
          document.body
        )}
    </main>
  );
}
