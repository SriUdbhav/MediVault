
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Filter,
  Loader2,
  LogOut,
  MoreVertical,
  Pause,
  Pill,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./Medicines.css";

const initialForm = {
  name: "",
  dosage: "",
  frequency: "Once daily",
  reminderTimes: ["08:00"],
  startDate: new Date().toLocaleDateString("en-CA"),
  endDate: "",
  instructions: "",
  prescribingDoctor: "",
};

const filters = ["All", "Active", "Paused", "Completed"];

function formatDate(date) {
  if (!date) return "Not specified";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function Medicines() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [selectedMenu, setSelectedMenu] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState(initialForm);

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

  const fetchMedicines = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/medicines");
      setMedicines(response.data.medicines || []);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to load your medicines. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  const filteredMedicines = useMemo(() => {
    return medicines.filter((medicine) => {
      const matchesFilter =
        activeFilter === "All" || medicine.status === activeFilter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        medicine.name.toLowerCase().includes(searchText) ||
        medicine.dosage.toLowerCase().includes(searchText) ||
        (medicine.prescribingDoctor || "").toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [medicines, activeFilter, search]);

  const counts = useMemo(
    () => ({
      total: medicines.length,
      active: medicines.filter((m) => m.status === "Active").length,
      paused: medicines.filter((m) => m.status === "Paused").length,
      completed: medicines.filter((m) => m.status === "Completed").length,
    }),
    [medicines]
  );

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const openAddModal = () => {
    setEditingMedicine(null);
    setForm({
      ...initialForm,
      startDate: new Date().toLocaleDateString("en-CA"),
    });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (medicine) => {
    setEditingMedicine(medicine);

    setForm({
      name: medicine.name || "",
      dosage: medicine.dosage || "",
      frequency: medicine.frequency || "Once daily",
      reminderTimes:
        medicine.reminderTimes?.length > 0
          ? medicine.reminderTimes
          : [""],
      startDate: medicine.startDate
        ? new Date(medicine.startDate).toLocaleDateString("en-CA")
        : "",
      endDate: medicine.endDate
        ? new Date(medicine.endDate).toLocaleDateString("en-CA")
        : "",
      instructions: medicine.instructions || "",
      prescribingDoctor: medicine.prescribingDoctor || "",
    });

    setSelectedMenu(null);
    setError("");
    setModalOpen(true);
  };

  const addReminderTime = () => {
    setForm((previous) => ({
      ...previous,
      reminderTimes: [...previous.reminderTimes, ""],
    }));
  };

  const updateReminderTime = (index, value) => {
    setForm((previous) => ({
      ...previous,
      reminderTimes: previous.reminderTimes.map((time, i) =>
        i === index ? value : time
      ),
    }));
  };

  const removeReminderTime = (index) => {
    setForm((previous) => ({
      ...previous,
      reminderTimes: previous.reminderTimes.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.dosage.trim()) {
      setError("Please enter the medicine name and dosage.");
      return;
    }

    const reminderTimes = form.reminderTimes.filter(Boolean);

    if (new Set(reminderTimes).size !== reminderTimes.length) {
      setError("Please remove duplicate reminder times.");
      return;
    }

    if (
      form.endDate &&
      new Date(form.endDate + "T00:00:00") <
        new Date(form.startDate + "T00:00:00")
    ) {
      setError("End date cannot be earlier than start date.");
      return;
    }

    const payload = {
      ...form,
      reminderTimes,
      endDate: form.endDate || null,
    };

    try {
      setSaving(true);

      if (editingMedicine) {
        await api.put(`/medicines/${editingMedicine._id}`, payload);
        setSuccess("Medicine updated successfully.");
      } else {
        await api.post("/medicines", payload);
        setSuccess("Medicine added successfully.");
      }

      setModalOpen(false);
      setEditingMedicine(null);
      await fetchMedicines();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to save medicine. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (medicine, status) => {
    setError("");
    setSuccess("");
    setSelectedMenu(null);

    try {
      await api.patch(`/medicines/${medicine._id}/status`, { status });
      setSuccess(`${medicine.name} marked as ${status.toLowerCase()}.`);
      await fetchMedicines();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message || "Unable to update medicine status."
        );
      }
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      await api.delete(`/medicines/${deleteTarget._id}`);
      setMedicines((previous) =>
        previous.filter((item) => item._id !== deleteTarget._id)
      );
      setSuccess("Medicine deleted successfully.");
      setDeleteTarget(null);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(
          err.response?.data?.message || "Unable to delete medicine."
        );
      }
      setDeleteTarget(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="medicines-page">
      <aside className="medicines-sidebar">
        <div className="medicines-brand">
          <div className="medicines-brand-icon">
            <Activity size={23} />
          </div>
          <div>
            <h2>MediVault</h2>
            <span>Personal Health</span>
          </div>
        </div>

        <div className="medicines-sidebar-label">WORKSPACE</div>

        <button
          className="medicines-nav-item"
          onClick={() => navigate("/dashboard")}
        >
          <Activity size={19} />
          Dashboard
        </button>

        <button
          className="medicines-nav-item"
          onClick={() => navigate("/medical-records")}
        >
          <CalendarDays size={19} />
          Medical Records
        </button>

        <button className="medicines-nav-item active">
          <Pill size={19} />
          Medicines
        </button>

        <div className="medicines-sidebar-bottom">
          <div className="medicines-user">
            <div className="medicines-avatar">
              {getInitials(user?.fullName || "User")}
            </div>
            <div className="medicines-user-info">
              <strong>{user?.fullName || "My Account"}</strong>
              <span>Personal Account</span>
            </div>
          </div>

          <button
            className="medicines-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="medicines-main">
        <header className="medicines-topbar">
          <button
            className="medicines-back"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={18} />
            Dashboard
          </button>

          <div className="medicines-topbar-right">
            <div className="medicines-secure-label">
              <span />
              Your health data is private
            </div>
            <div className="medicines-small-avatar">
              {getInitials(user?.fullName || "User")}
            </div>
          </div>
        </header>

        <section className="medicines-content">
          <div className="medicines-heading">
            <div>
              <div className="medicines-eyebrow">
                <Pill size={15} />
                HEALTH MANAGEMENT
              </div>
              <h1>My Medicines</h1>
              <p>
                Keep track of your medicines, prescribed dosages and
                reminder schedules.
              </p>
            </div>

            <button
              className="medicines-primary-btn"
              onClick={openAddModal}
            >
              <Plus size={19} />
              Add Medicine
            </button>
          </div>

          {error && !modalOpen && (
            <div className="medicines-alert error">
              <X size={17} />
              {error}
              <button onClick={() => setError("")}>
                <X size={16} />
              </button>
            </div>
          )}

          {success && (
            <div className="medicines-alert success">
              <CheckCircle2 size={17} />
              {success}
              <button onClick={() => setSuccess("")}>
                <X size={16} />
              </button>
            </div>
          )}

          <div className="medicines-stats">
            <div className="medicine-stat-card">
              <div className="medicine-stat-icon blue">
                <Pill size={21} />
              </div>
              <div>
                <span>Total medicines</span>
                <strong>{counts.total}</strong>
              </div>
            </div>

            <div className="medicine-stat-card">
              <div className="medicine-stat-icon green">
                <CheckCircle2 size={21} />
              </div>
              <div>
                <span>Active</span>
                <strong>{counts.active}</strong>
              </div>
            </div>

            <div className="medicine-stat-card">
              <div className="medicine-stat-icon orange">
                <Pause size={21} />
              </div>
              <div>
                <span>Paused</span>
                <strong>{counts.paused}</strong>
              </div>
            </div>

            <div className="medicine-stat-card">
              <div className="medicine-stat-icon purple">
                <Check size={21} />
              </div>
              <div>
                <span>Completed</span>
                <strong>{counts.completed}</strong>
              </div>
            </div>
          </div>

          <section className="medicines-list-section">
            <div className="medicines-list-heading">
              <div>
                <h2>Medicine list</h2>
                <p>Manage your prescribed medicines in one place.</p>
              </div>

              <div className="medicines-search">
                <Search size={18} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search medicines..."
                />
              </div>
            </div>

            <div className="medicines-filter-row">
              <div className="medicines-filter-label">
                <Filter size={16} />
                Filter:
              </div>

              {filters.map((filter) => (
                <button
                  key={filter}
                  className={`medicine-filter ${
                    activeFilter === filter ? "selected" : ""
                  }`}
                  onClick={() => setActiveFilter(filter)}
                >
                  {filter}
                  {filter === "All" && (
                    <span>{counts.total}</span>
                  )}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="medicines-loading">
                <Loader2 className="medicine-spinner" size={30} />
                <p>Loading your medicines...</p>
              </div>
            ) : filteredMedicines.length === 0 ? (
              <div className="medicines-empty">
                <div className="medicines-empty-icon">
                  <Pill size={32} />
                </div>
                <h3>
                  {search || activeFilter !== "All"
                    ? "No medicines found"
                    : "No medicines added yet"}
                </h3>
                <p>
                  {search || activeFilter !== "All"
                    ? "Try changing your search or filter."
                    : "Add your prescribed medicines to keep your health information organized."}
                </p>

                {!search && activeFilter === "All" && (
                  <button
                    className="medicines-primary-btn"
                    onClick={openAddModal}
                  >
                    <Plus size={18} />
                    Add your first medicine
                  </button>
                )}
              </div>
            ) : (
              <div className="medicines-grid">
                {filteredMedicines.map((medicine) => (
                  <article
                    className="medicine-card"
                    key={medicine._id}
                  >
                    <div className="medicine-card-top">
                      <div className="medicine-card-icon">
                        <Pill size={23} />
                      </div>

                      <div className="medicine-card-menu-wrap">
                        <span
                          className={`medicine-status ${medicine.status.toLowerCase()}`}
                        >
                          {medicine.status}
                        </span>

                        <button
                          className="medicine-menu-button"
                          onClick={() =>
                            setSelectedMenu(
                              selectedMenu === medicine._id
                                ? null
                                : medicine._id
                            )
                          }
                          aria-label="Medicine actions"
                        >
                          <MoreVertical size={19} />
                        </button>

                        {selectedMenu === medicine._id && (
                          <div className="medicine-menu">
                            <button
                              onClick={() => openEditModal(medicine)}
                            >
                              <Edit3 size={15} />
                              Edit medicine
                            </button>

                            {medicine.status === "Active" && (
                              <button
                                onClick={() =>
                                  changeStatus(medicine, "Paused")
                                }
                              >
                                <Pause size={15} />
                                Pause medicine
                              </button>
                            )}

                            {medicine.status === "Paused" && (
                              <button
                                onClick={() =>
                                  changeStatus(medicine, "Active")
                                }
                              >
                                <CheckCircle2 size={15} />
                                Resume medicine
                              </button>
                            )}

                            {medicine.status !== "Completed" && (
                              <button
                                onClick={() =>
                                  changeStatus(medicine, "Completed")
                                }
                              >
                                <Check size={15} />
                                Mark completed
                              </button>
                            )}

                            <button
                              className="danger"
                              onClick={() => {
                                setDeleteTarget(medicine);
                                setSelectedMenu(null);
                              }}
                            >
                              <Trash2 size={15} />
                              Delete medicine
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <h3>{medicine.name}</h3>
                    <div className="medicine-dosage">
                      {medicine.dosage}
                    </div>

                    <div className="medicine-detail">
                      <Clock size={16} />
                      <span>{medicine.frequency}</span>
                    </div>

                    <div className="medicine-detail">
                      <CalendarDays size={16} />
                      <span>
                        {formatDate(medicine.startDate)}
                        {medicine.endDate
                          ? ` – ${formatDate(medicine.endDate)}`
                          : " – Ongoing"}
                      </span>
                    </div>

                    <div className="medicine-card-divider" />

                    <div className="medicine-reminder-heading">
                      <Bell size={16} />
                      Reminder schedule
                    </div>

                    {medicine.reminderTimes?.length > 0 ? (
                      <div className="medicine-time-list">
                        {medicine.reminderTimes.map((time, index) => (
                          <span key={`${time}-${index}`}>
                            <Clock size={13} />
                            {time}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="medicine-no-reminder">
                        No reminder times added
                      </p>
                    )}

                    {medicine.prescribingDoctor && (
                      <div className="medicine-doctor">
                        <UserRound size={15} />
                        Prescribed by {medicine.prescribingDoctor}
                      </div>
                    )}

                    {medicine.instructions && (
                      <div className="medicine-instructions">
                        <strong>Instructions</strong>
                        <p>{medicine.instructions}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="medicines-disclaimer">
            <Activity size={18} />
            <p>
              MediVault helps you organize your medicine information and
              reminder schedules. Always follow your healthcare
              professional's instructions.
            </p>
          </div>
        </section>
      </main>

      {modalOpen && (
        <div
          className="medicine-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="medicine-modal">
            <div className="medicine-modal-header">
              <div>
                <span>MEDICINE MANAGEMENT</span>
                <h2>
                  {editingMedicine ? "Edit medicine" : "Add new medicine"}
                </h2>
                <p>
                  Enter the details exactly as prescribed by your
                  healthcare professional.
                </p>
              </div>

              <button
                className="medicine-modal-close"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="medicine-form-body">
                {error && (
                  <div className="medicines-alert error">
                    <X size={17} />
                    {error}
                  </div>
                )}

                <div className="medicine-form-group">
                  <label>Medicine name *</label>
                  <input
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="e.g. Paracetamol"
                    maxLength={150}
                    required
                  />
                </div>

                <div className="medicine-form-grid">
                  <div className="medicine-form-group">
                    <label>Prescribed dosage *</label>
                    <input
                      value={form.dosage}
                      onChange={(event) =>
                        updateField("dosage", event.target.value)
                      }
                      placeholder="e.g. 500 mg"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="medicine-form-group">
                    <label>Frequency *</label>
                    <select
                      value={form.frequency}
                      onChange={(event) =>
                        updateField("frequency", event.target.value)
                      }
                    >
                      <option>Once daily</option>
                      <option>Twice daily</option>
                      <option>Three times daily</option>
                      <option>Four times daily</option>
                      <option>As needed</option>
                      <option>Custom</option>
                    </select>
                  </div>
                </div>

                <div className="medicine-form-grid">
                  <div className="medicine-form-group">
                    <label>Start date *</label>
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(event) =>
                        updateField("startDate", event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="medicine-form-group">
                    <label>End date</label>
                    <input
                      type="date"
                      value={form.endDate}
                      min={form.startDate}
                      onChange={(event) =>
                        updateField("endDate", event.target.value)
                      }
                    />
                  </div>
                </div>

                <div className="medicine-form-group">
                  <label>Reminder times</label>
                  <p className="medicine-field-help">
                    Add the times you want to track for this medicine.
                  </p>

                  <div className="medicine-reminder-inputs">
                    {form.reminderTimes.map((time, index) => (
                      <div
                        className="medicine-reminder-input"
                        key={index}
                      >
                        <Clock size={17} />
                        <input
                          type="time"
                          value={time}
                          onChange={(event) =>
                            updateReminderTime(index, event.target.value)
                          }
                        />
                        <button
                          type="button"
                          onClick={() => removeReminderTime(index)}
                          aria-label="Remove reminder time"
                        >
                          <X size={17} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="medicine-add-time"
                    onClick={addReminderTime}
                  >
                    <Plus size={16} />
                    Add another time
                  </button>
                </div>

                <div className="medicine-form-group">
                  <label>Prescribing doctor</label>
                  <input
                    value={form.prescribingDoctor}
                    onChange={(event) =>
                      updateField("prescribingDoctor", event.target.value)
                    }
                    placeholder="Doctor's name"
                    maxLength={120}
                  />
                </div>

                <div className="medicine-form-group">
                  <label>Instructions</label>
                  <textarea
                    value={form.instructions}
                    onChange={(event) =>
                      updateField("instructions", event.target.value)
                    }
                    placeholder="e.g. Take after food, as written in your prescription..."
                    rows={3}
                    maxLength={1000}
                  />
                </div>
              </div>

              <div className="medicine-modal-footer">
                <button
                  type="button"
                  className="medicine-cancel-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="medicines-primary-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 className="medicine-spinner" size={17} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      {editingMedicine ? "Save changes" : "Add medicine"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="medicine-modal-overlay">
          <div className="medicine-delete-modal">
            <div className="medicine-delete-icon">
              <Trash2 size={25} />
            </div>

            <h2>Delete medicine?</h2>
            <p>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.name}</strong>? This action cannot
              be undone.
            </p>

            <div className="medicine-delete-actions">
              <button
                className="medicine-cancel-btn"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>

              <button
                className="medicine-delete-btn"
                onClick={confirmDelete}
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Medicines;
