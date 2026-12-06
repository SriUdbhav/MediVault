
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  Hospital,
  LogOut,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./Appointments.css";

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
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const formatDate = (value) => {
  if (!value) return "Date not available";

  return new Date(value).toLocaleDateString("en-IN", {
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

function Appointments() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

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
    navigate("/");
  }, [logout, navigate]);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get("/appointments");
      setAppointments(response.data.appointments || []);
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
      } else {
        setError(
          err.response?.data?.message || "Unable to load appointments."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const filteredAppointments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return appointments.filter((appointment) => {
      const matchesFilter =
        activeFilter === "All" || appointment.status === activeFilter;

      const matchesSearch =
        !query ||
        [
          appointment.doctorName,
          appointment.specialty,
          appointment.hospital,
          appointment.reason,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));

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
        ? new Date(appointment.appointmentDate).toISOString().slice(0, 10)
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
    setForm((previous) => ({ ...previous, [name]: value }));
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
          err.response?.data?.message || "Unable to save appointment."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (id, status) => {
    try {
      setError("");
      await api.patch(`/appointments/${id}/status`, { status });
      setAppointments((previous) =>
        previous.map((item) =>
          item._id === id ? { ...item, status } : item
        )
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
      } else {
        setError(
          err.response?.data?.message || "Unable to update appointment."
        );
      }
    }
  };

  const deleteAppointment = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this appointment?"
    );

    if (!confirmed) return;

    try {
      setError("");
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
          err.response?.data?.message || "Unable to delete appointment."
        );
      }
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="appointments-page">
      <aside className="appointments-sidebar">
        <div className="appointments-brand">
          <div className="appointments-brand-icon">
            <Activity size={23} />
          </div>
          <div>
            <h2>MediVault</h2>
            <span>Personal Health Space</span>
          </div>
        </div>

        <div className="appointments-nav-label">WORKSPACE</div>

        <button
          className="appointments-nav-item"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          <span>Dashboard</span>
        </button>

        <button
          className="appointments-nav-item"
          onClick={() => navigate("/medical-records")}
        >
          <Hospital size={18} />
          <span>Medical Records</span>
        </button>

        <button
          className="appointments-nav-item"
          onClick={() => navigate("/medicines")}
        >
          <Activity size={18} />
          <span>Medicines</span>
        </button>

        <button className="appointments-nav-item active">
          <CalendarDays size={18} />
          <span>Appointments</span>
        </button>

        <div className="appointments-sidebar-bottom">
          <div className="appointments-user">
            <div className="appointments-user-avatar">
              <UserRound size={18} />
            </div>
            <div className="appointments-user-info">
              <strong>{user?.fullName || "Your Account"}</strong>
              <span>Personal account</span>
            </div>
          </div>

          <button
            className="appointments-logout"
            onClick={handleLogout}
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="appointments-main">
        <header className="appointments-header">
          <div>
            <span className="appointments-eyebrow">HEALTH MANAGEMENT</span>
            <h1>Appointments</h1>
            <p>Keep track of your doctor visits and consultations.</p>
          </div>

          <button
            className="appointments-primary-btn"
            onClick={openAddModal}
          >
            <Plus size={18} />
            Add appointment
          </button>
        </header>

        {error && !modalOpen && (
          <div className="appointments-alert error">
            {error}
            <button onClick={() => setError("")}>
              <X size={15} />
            </button>
          </div>
        )}

        {success && (
          <div className="appointments-alert success">
            <CheckCircle2 size={16} />
            {success}
            <button onClick={() => setSuccess("")}>
              <X size={15} />
            </button>
          </div>
        )}

        <section className="appointments-stats">
          <div className="appointments-stat-card">
            <div className="appointments-stat-icon blue">
              <CalendarDays size={20} />
            </div>
            <div>
              <span>Total appointments</span>
              <strong>{appointments.length}</strong>
            </div>
          </div>

          <div className="appointments-stat-card">
            <div className="appointments-stat-icon orange">
              <Clock size={20} />
            </div>
            <div>
              <span>Upcoming</span>
              <strong>{upcomingCount}</strong>
            </div>
          </div>

          <div className="appointments-stat-card">
            <div className="appointments-stat-icon green">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <span>Completed</span>
              <strong>{completedCount}</strong>
            </div>
          </div>
        </section>

        <section className="appointments-content-card">
          <div className="appointments-content-heading">
            <div>
              <h2>Your appointments</h2>
              <p>Manage your scheduled doctor visits.</p>
            </div>
          </div>

          <div className="appointments-toolbar">
            <div className="appointments-search">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search doctor, hospital or reason..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="appointments-filters">
              {["All", "Upcoming", "Completed", "Cancelled"].map(
                (filter) => (
                  <button
                    key={filter}
                    className={activeFilter === filter ? "selected" : ""}
                    onClick={() => setActiveFilter(filter)}
                  >
                    {filter}
                  </button>
                )
              )}
            </div>
          </div>

          {loading ? (
            <div className="appointments-loading">
              <div className="appointments-spinner" />
              <p>Loading your appointments...</p>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="appointments-empty">
              <div className="appointments-empty-icon">
                <CalendarDays size={30} />
              </div>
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
                  className="appointments-primary-btn"
                  onClick={openAddModal}
                >
                  <Plus size={17} />
                  Add your first appointment
                </button>
              )}
            </div>
          ) : (
            <div className="appointments-list">
              {filteredAppointments.map((appointment) => (
                <article
                  className="appointment-card"
                  key={appointment._id}
                >
                  <div className="appointment-date-block">
                    <CalendarDays size={19} />
                    <strong>{formatDate(appointment.appointmentDate)}</strong>
                    <span>{formatTime(appointment.appointmentTime)}</span>
                  </div>

                  <div className="appointment-details">
                    <div className="appointment-doctor-heading">
                      <div className="appointment-doctor-icon">
                        <Stethoscope size={19} />
                      </div>
                      <div>
                        <h3>Dr. {appointment.doctorName}</h3>
                        <p>
                          {appointment.specialty || "Medical consultation"}
                        </p>
                      </div>
                    </div>

                    <div className="appointment-meta">
                      <span>
                        <Hospital size={14} />
                        {appointment.hospital}
                      </span>

                      {appointment.contactNumber && (
                        <span>
                          <UserRound size={14} />
                          {appointment.contactNumber}
                        </span>
                      )}
                    </div>

                    {appointment.reason && (
                      <p className="appointment-reason">
                        {appointment.reason}
                      </p>
                    )}
                  </div>

                  <div className="appointment-actions">
                    <span
                      className={`appointment-status ${appointment.status.toLowerCase()}`}
                    >
                      {appointment.status}
                    </span>

                    <div className="appointment-action-buttons">
                      {appointment.status === "Upcoming" && (
                        <button
                          title="Mark completed"
                          onClick={() =>
                            changeStatus(appointment._id, "Completed")
                          }
                        >
                          <Check size={16} />
                        </button>
                      )}

                      {appointment.status === "Upcoming" && (
                        <button
                          title="Cancel appointment"
                          onClick={() =>
                            changeStatus(appointment._id, "Cancelled")
                          }
                        >
                          <X size={16} />
                        </button>
                      )}

                      <button
                        title="Edit appointment"
                        onClick={() => openEditModal(appointment)}
                      >
                        <Edit3 size={16} />
                      </button>

                      <button
                        title="Delete appointment"
                        className="delete"
                        onClick={() => deleteAppointment(appointment._id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {modalOpen && (
        <div
          className="appointment-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="appointment-modal">
            <div className="appointment-modal-header">
              <div>
                <span>HEALTH MANAGEMENT</span>
                <h2>
                  {editingId ? "Edit appointment" : "Add appointment"}
                </h2>
                <p>Enter the details of your doctor visit.</p>
              </div>

              <button
                className="appointment-modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="appointment-form-grid">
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
                <div className="appointment-form-error">{error}</div>
              )}

              <div className="appointment-modal-footer">
                <button
                  type="button"
                  className="appointment-cancel-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="appointments-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save changes"
                      : "Add appointment"}
                  {!saving && <ChevronRight size={17} />}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Appointments;
