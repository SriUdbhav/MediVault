
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Pill, Plus, Search, Clock, CalendarDays, Bell, UserRound,
  MoreVertical, Edit3, Trash2, Pause, Check, CheckCircle2,
  X, Loader2, RefreshCw, Activity, Sun, Sunrise, Sunset, Moon,
  ChevronRight
} from "lucide-react";

import { useAuth } from "../../../context/AuthContext";
import api from "../../../services/api";
import "./MobileMedicines.css";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const initialForm = {
  name: "",
  dosage: "",
  frequency: "Once daily",
  reminderTimes: ["08:00"],
  startDate: today(),
  endDate: "",
  instructions: "",
  prescribingDoctor: "",
};

const filters = ["All", "Active", "Paused", "Completed"];

const dateValue = (value) => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(String(value))) {
    return String(value).slice(0, 10);
  }

  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatDate = (value) => {
  if (!value) return "Not specified";

  const d = new Date(`${dateValue(value)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return "Not specified";

  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!/^\d{2}:\d{2}$/.test(String(value))) return value;

  const [hours, minutes] = value.split(":").map(Number);
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);

  return d.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
};

const getTimePeriod = (time) => {
  if (!/^\d{2}:\d{2}$/.test(String(time))) return "Other";

  const hour = Number(time.split(":")[0]);

  if (hour >= 5 && hour < 12) return "Morning";
  if (hour >= 12 && hour < 17) return "Afternoon";
  if (hour >= 17 && hour < 21) return "Evening";
  return "Night";
};

const periodConfig = {
  Morning: { icon: Sunrise, subtitle: "Start your day" },
  Afternoon: { icon: Sun, subtitle: "Midday schedule" },
  Evening: { icon: Sunset, subtitle: "Evening schedule" },
  Night: { icon: Moon, subtitle: "Before bedtime" },
  Other: { icon: Clock, subtitle: "Other reminder times" },
};

const safeText = (value) => String(value || "").toLowerCase();

export default function MobileMedicines() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [menuId, setMenuId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(initialForm);

  const handleUnauthorized = useCallback((err) => {
    if (err.response?.status === 401) {
      logout();
      navigate("/", { replace: true });
      return true;
    }
    return false;
  }, [logout, navigate]);

  const fetchMedicines = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/medicines");
      setMedicines(response.data.medicines || []);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.response?.data?.message || "Unable to load medicines.");
      }
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  const counts = useMemo(() => ({
    total: medicines.length,
    active: medicines.filter(m => m.status === "Active").length,
    paused: medicines.filter(m => m.status === "Paused").length,
    completed: medicines.filter(m => m.status === "Completed").length,
  }), [medicines]);

  const schedule = useMemo(() => {
    const periods = ["Morning", "Afternoon", "Evening", "Night", "Other"];
    const todayDate = today();

    const entries = medicines
      .filter(medicine => {
        if (medicine.status !== "Active") return false;

        const start = dateValue(medicine.startDate);
        const end = dateValue(medicine.endDate);

        if (start && start > todayDate) return false;
        if (end && end < todayDate) return false;

        return true;
      })
      .flatMap(medicine =>
        (medicine.reminderTimes || [])
          .filter(time => /^\d{2}:\d{2}$/.test(String(time)))
          .map(time => ({
            medicineId: medicine._id,
            name: medicine.name,
            dosage: medicine.dosage,
            time,
            period: getTimePeriod(time),
          }))
      );

    return periods
      .map(period => ({
        period,
        entries: entries
          .filter(entry => entry.period === period)
          .sort((a, b) => a.time.localeCompare(b.time)),
      }))
      .filter(group => group.entries.length > 0);
  }, [medicines]);

  const scheduleCount = useMemo(
    () => schedule.reduce((total, group) => total + group.entries.length, 0),
    [schedule]
  );

  const currentDate = useMemo(
    () => new Date().toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
    []
  );

  const filtered = useMemo(() => medicines.filter(m => {
    const matchesFilter = activeFilter === "All" || m.status === activeFilter;
    const q = search.toLowerCase().trim();

    const matchesSearch = [
      m.name,
      m.dosage,
      m.prescribingDoctor,
      m.frequency,
    ].some(value => safeText(value).includes(q));

    return matchesFilter && matchesSearch;
  }), [medicines, activeFilter, search]);

  const updateField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const openAdd = () => {
    setEditingMedicine(null);
    setForm({ ...initialForm, startDate: today() });
    setError("");
    setMenuId(null);
    setModalOpen(true);
  };

  const openEdit = (medicine) => {
    setEditingMedicine(medicine);

    setForm({
      name: medicine.name || "",
      dosage: medicine.dosage || "",
      frequency: medicine.frequency || "Once daily",
      reminderTimes: medicine.reminderTimes?.length
        ? [...medicine.reminderTimes]
        : [""],
      startDate: dateValue(medicine.startDate),
      endDate: dateValue(medicine.endDate),
      instructions: medicine.instructions || "",
      prescribingDoctor: medicine.prescribingDoctor || "",
    });

    setMenuId(null);
    setError("");
    setModalOpen(true);
  };

  const addReminder = () => {
    setForm(prev => ({
      ...prev,
      reminderTimes: [...prev.reminderTimes, ""],
    }));
  };

  const updateReminder = (index, value) => {
    setForm(prev => ({
      ...prev,
      reminderTimes: prev.reminderTimes.map(
        (time, i) => i === index ? value : time
      ),
    }));
  };

  const removeReminder = (index) => {
    setForm(prev => ({
      ...prev,
      reminderTimes: prev.reminderTimes.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.name.trim() || !form.dosage.trim()) {
      setError("Enter the medicine name and prescribed dosage.");
      return;
    }

    const reminderTimes = form.reminderTimes.filter(Boolean);

    if (new Set(reminderTimes).size !== reminderTimes.length) {
      setError("Please remove duplicate reminder times.");
      return;
    }

    if (form.endDate && form.endDate < form.startDate) {
      setError("End date cannot be earlier than start date.");
      return;
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      dosage: form.dosage.trim(),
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
        setError(err.response?.data?.message || "Unable to save medicine.");
      }
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (medicine, status) => {
    setError("");
    setSuccess("");
    setMenuId(null);
    setBusyId(medicine._id);

    try {
      await api.patch(`/medicines/${medicine._id}/status`, { status });
      setSuccess(`${medicine.name} marked as ${status.toLowerCase()}.`);
      await fetchMedicines();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.response?.data?.message || "Unable to update status.");
      }
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    setBusyId(deleteTarget._id);

    try {
      await api.delete(`/medicines/${deleteTarget._id}`);

      setMedicines(prev =>
        prev.filter(m => m._id !== deleteTarget._id)
      );

      setSuccess("Medicine deleted successfully.");
      setDeleteTarget(null);
    } catch (err) {
      if (!handleUnauthorized(err)) {
        setError(err.response?.data?.message || "Unable to delete medicine.");
      }
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mm-page">
      <header className="mm-header">
        <div className="mm-header-copy">
          <span className="mm-eyebrow">
            <Activity size={13} />
            MEDICATION MANAGEMENT
          </span>
          <h1>My medicines</h1>
          <p>Your medication schedule, organized in one place.</p>
        </div>

        <button type="button" className="mm-add-button" onClick={openAdd}>
          <Plus size={18} />
          <span>Add medicine</span>
        </button>
      </header>

      {error && !modalOpen && (
        <div className="mm-alert mm-error">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} aria-label="Dismiss">
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="mm-alert mm-success">
          <CheckCircle2 size={17} />
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")} aria-label="Dismiss">
            <X size={17} />
          </button>
        </div>
      )}

      <section className="mm-overview">
        <div className="mm-overview-top">
          <div>
            <span className="mm-section-kicker">YOUR MEDICATIONS</span>
            <h2>{loading ? "—" : counts.total}</h2>
            <p>Medicines in your health record</p>
          </div>
          <div className="mm-overview-icon">
            <Pill size={23} />
          </div>
        </div>

        <div className="mm-overview-stats">
          <div><i className="mm-dot active" /><span>Active</span><strong>{counts.active}</strong></div>
          <div><i className="mm-dot paused" /><span>Paused</span><strong>{counts.paused}</strong></div>
          <div><i className="mm-dot completed" /><span>Completed</span><strong>{counts.completed}</strong></div>
        </div>
      </section>

      <section className="mm-schedule">
        <div className="mm-schedule-heading">
          <div>
            <span className="mm-section-kicker">DAILY ROUTINE</span>
            <h2>Today's schedule</h2>
            <p>{currentDate}</p>
          </div>
          <div className="mm-schedule-count">
            <Bell size={15} />
            <span>{scheduleCount} reminders</span>
          </div>
        </div>

        {loading ? (
          <div className="mm-schedule-empty">
            <Loader2 size={20} className="mm-spinning" />
            <span>Preparing your schedule...</span>
          </div>
        ) : schedule.length === 0 ? (
          <div className="mm-schedule-empty">
            <div className="mm-schedule-empty-icon"><Clock size={21} /></div>
            <div>
              <strong>No reminders scheduled</strong>
              <p>Active medicines with reminder times will appear here.</p>
            </div>
          </div>
        ) : (
          <div className="mm-timeline">
            {schedule.map(group => {
              const config = periodConfig[group.period];
              const PeriodIcon = config.icon;

              return (
                <div className="mm-period" key={group.period}>
                  <div className="mm-period-heading">
                    <div className="mm-period-icon"><PeriodIcon size={17} /></div>
                    <div>
                      <h3>{group.period}</h3>
                      <span>{config.subtitle}</span>
                    </div>
                    <small>{group.entries.length}</small>
                  </div>

                  <div className="mm-period-entries">
                    {group.entries.map((entry, index) => (
                      <div className="mm-schedule-entry" key={`${entry.medicineId}-${entry.time}-${index}`}>
                        <div className="mm-entry-time">{formatTime(entry.time)}</div>
                        <div className="mm-entry-indicator"><span /></div>
                        <div className="mm-entry-info">
                          <strong>{entry.name}</strong>
                          <span>{entry.dosage}</span>
                        </div>
                        <ChevronRight className="mm-entry-chevron" size={16} />
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="mm-list-section">
        <div className="mm-section-heading">
          <div>
            <span className="mm-section-kicker">YOUR COLLECTION</span>
            <h2>Medicine library</h2>
            <p>{filtered.length} {filtered.length === 1 ? "medicine" : "medicines"} shown</p>
          </div>
          <button
            type="button"
            className="mm-icon-button"
            onClick={fetchMedicines}
            disabled={loading}
            aria-label="Refresh medicines"
          >
            <RefreshCw size={17} className={loading ? "mm-spinning" : ""} />
          </button>
        </div>

        <label className="mm-search">
          <Search size={17} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search medicines, dosage or doctor..."
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} aria-label="Clear search">
              <X size={16} />
            </button>
          )}
        </label>

        <div className="mm-filters">
          {filters.map(filter => (
            <button
              type="button"
              key={filter}
              className={activeFilter === filter ? "selected" : ""}
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
              {filter === "All" && <span>{counts.total}</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mm-state">
            <Loader2 size={26} className="mm-spinning" />
            <p>Loading your medicines...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mm-empty">
            <div className="mm-empty-icon"><Pill size={27} /></div>
            <h3>
              {search || activeFilter !== "All"
                ? "No medicines found"
                : "Your medicine library is empty"}
            </h3>
            <p>
              {search || activeFilter !== "All"
                ? "Try another search or change your filter."
                : "Add your prescribed medicines to keep everything organized."}
            </p>
            {!search && activeFilter === "All" && (
              <button type="button" className="mm-add-button" onClick={openAdd}>
                <Plus size={17} />
                Add your first medicine
              </button>
            )}
          </div>
        ) : (
          <div className="mm-cards">
            {filtered.map(medicine => (
              <article className="mm-card" key={medicine._id}>
                <div className="mm-card-top">
                  <div className="mm-medicine-icon"><Pill size={19} /></div>
                  <div className="mm-card-title">
                    <h3>{medicine.name}</h3>
                    <span>{medicine.dosage}</span>
                  </div>

                  <div className="mm-menu-wrap">
                    <span className={`mm-status ${safeText(medicine.status)}`}>
                      {medicine.status || "Active"}
                    </span>
                    <button
                      type="button"
                      className="mm-icon-button"
                      onClick={() => setMenuId(menuId === medicine._id ? null : medicine._id)}
                      aria-label="Medicine actions"
                    >
                      <MoreVertical size={18} />
                    </button>

                    {menuId === medicine._id && (
                      <>
                        <button
                          type="button"
                          className="mm-menu-backdrop"
                          onClick={() => setMenuId(null)}
                          aria-label="Close menu"
                        />
                        <div className="mm-menu">
                          <button type="button" onClick={() => openEdit(medicine)}>
                            <Edit3 size={15} /> Edit
                          </button>

                          {medicine.status === "Active" && (
                            <button type="button" onClick={() => changeStatus(medicine, "Paused")}>
                              <Pause size={15} /> Pause
                            </button>
                          )}

                          {medicine.status === "Paused" && (
                            <button type="button" onClick={() => changeStatus(medicine, "Active")}>
                              <CheckCircle2 size={15} /> Resume
                            </button>
                          )}

                          {medicine.status !== "Completed" && (
                            <button type="button" onClick={() => changeStatus(medicine, "Completed")}>
                              <Check size={15} /> Mark completed
                            </button>
                          )}

                          <button
                            type="button"
                            className="danger"
                            onClick={() => {
                              setDeleteTarget(medicine);
                              setMenuId(null);
                            }}
                          >
                            <Trash2 size={15} /> Delete
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="mm-card-meta">
                  <div><Clock size={14} /><span>{medicine.frequency || "Frequency not specified"}</span></div>
                  <div>
                    <CalendarDays size={14} />
                    <span>
                      {formatDate(medicine.startDate)}
                      {medicine.endDate ? ` – ${formatDate(medicine.endDate)}` : " – Ongoing"}
                    </span>
                  </div>
                </div>

                <div className="mm-card-reminders">
                  <div className="mm-card-reminder-heading">
                    <Bell size={14} /><span>Reminder times</span>
                  </div>
                  {medicine.reminderTimes?.length ? (
                    <div className="mm-times">
                      {medicine.reminderTimes.map((time, index) => (
                        <span key={`${time}-${index}`}>
                          <Clock size={11} />{formatTime(time)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <small>No reminder times added</small>
                  )}
                </div>

                {medicine.prescribingDoctor && (
                  <div className="mm-doctor">
                    <UserRound size={14} />
                    <span>Prescribed by {medicine.prescribingDoctor}</span>
                  </div>
                )}

                {medicine.instructions && (
                  <div className="mm-instructions">
                    <strong>Instructions</strong>
                    <p>{medicine.instructions}</p>
                  </div>
                )}

                {busyId === medicine._id && (
                  <div className="mm-card-busy">
                    <Loader2 size={15} className="mm-spinning" />
                    Updating...
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="mm-disclaimer">
        <Activity size={17} />
        <p>
          MediVault helps organize your medicine information. Always follow
          your healthcare professional's instructions.
        </p>
      </div>

      {modalOpen && (
        <div
          className="mm-overlay mm-form-overlay"
          onMouseDown={e => {
            if (e.target === e.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <section
            className="mm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mm-modal-title"
          >
            <div className="mm-modal-header">
              <div>
                <span>MEDICINE MANAGEMENT</span>
                <h2 id="mm-modal-title">
                  {editingMedicine ? "Edit medicine" : "Add medicine"}
                </h2>
                <p>
                  Enter the details as prescribed by your healthcare professional.
                </p>
              </div>

              <button
                type="button"
                className="mm-icon-button"
                onClick={() => !saving && setModalOpen(false)}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <form
              id="medicine-form"
              className="mm-modal-form"
              onSubmit={handleSubmit}
            >
              <div className="mm-form-body">
                <label className="mm-field">
                  Medicine name *
                  <input
                    type="text"
                    value={form.name}
                    onChange={e => updateField("name", e.target.value)}
                    placeholder="e.g. Paracetamol"
                    required
                  />
                </label>

                <div className="mm-form-grid">
                  <label className="mm-field">
                    Prescribed dosage *
                    <input
                      type="text"
                      value={form.dosage}
                      onChange={e => updateField("dosage", e.target.value)}
                      placeholder="e.g. 500 mg"
                      required
                    />
                  </label>

                  <label className="mm-field">
                    Frequency
                    <select
                      value={form.frequency}
                      onChange={e => updateField("frequency", e.target.value)}
                    >
                      <option>Once daily</option>
                      <option>Twice daily</option>
                      <option>Three times daily</option>
                      <option>Four times daily</option>
                      <option>As needed</option>
                      <option>Weekly</option>
                      <option>Other</option>
                    </select>
                  </label>
                </div>

                <div className="mm-field">
                  <span>Reminder times</span>
                  <small>Add the times specified in your prescription.</small>

                  <div className="mm-reminder-list">
                    {form.reminderTimes.map((time, index) => (
                      <div className="mm-reminder-edit" key={index}>
                        <Clock size={16} />
                        <input
                          type="time"
                          value={time}
                          onChange={e => updateReminder(index, e.target.value)}
                          aria-label={`Reminder time ${index + 1}`}
                        />
                        <button
                          type="button"
                          onClick={() => removeReminder(index)}
                          disabled={form.reminderTimes.length === 1}
                          aria-label={`Remove reminder ${index + 1}`}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="mm-add-time"
                    onClick={addReminder}
                  >
                    <Plus size={14} /> Add another reminder
                  </button>
                </div>

                <div className="mm-form-grid">
                  <label className="mm-field">
                    Start date
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={e => updateField("startDate", e.target.value)}
                    />
                  </label>

                  <label className="mm-field">
                    End date
                    <input
                      type="date"
                      value={form.endDate}
                      min={form.startDate || undefined}
                      onChange={e => updateField("endDate", e.target.value)}
                    />
                    <small>Leave empty for ongoing medication.</small>
                  </label>
                </div>

                <label className="mm-field">
                  Prescribing doctor
                  <input
                    type="text"
                    value={form.prescribingDoctor}
                    onChange={e => updateField("prescribingDoctor", e.target.value)}
                    placeholder="Doctor's name"
                  />
                </label>

                <label className="mm-field">
                  Instructions
                  <textarea
                    value={form.instructions}
                    onChange={e => updateField("instructions", e.target.value)}
                    placeholder="Add instructions from your prescription..."
                    rows={3}
                  />
                </label>

                {error && (
                  <div className="mm-alert mm-error mm-form-error">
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
              </div>
            </form>

            <div className="mm-modal-actions">
              <button
                type="button"
                className="mm-secondary-button"
                onClick={() => !saving && setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                form="medicine-form"
                className="mm-add-button"
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 size={16} className="mm-spinning" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check size={17} />
                    {editingMedicine ? "Save changes" : "Add medicine"}
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="mm-overlay mm-delete-overlay">
          <section className="mm-delete-modal" role="dialog" aria-modal="true">
            <div className="mm-delete-icon"><Trash2 size={23} /></div>
            <h2>Delete medicine?</h2>
            <p>
              Are you sure you want to delete{" "}
              <strong>{deleteTarget.name}</strong>? This action cannot be undone.
            </p>

            <div className="mm-modal-actions">
              <button
                type="button"
                className="mm-secondary-button"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="mm-delete-button"
                onClick={confirmDelete}
                disabled={!!busyId}
              >
                {busyId ? (
                  <Loader2 size={16} className="mm-spinning" />
                ) : (
                  <Trash2 size={16} />
                )}
                Delete
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
