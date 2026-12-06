
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  Download,
  Eye,
  FileText,
  HeartPulse,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  CalendarDays,
  Building2,
  Stethoscope,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import "./MedicalRecords.css";

const CATEGORIES = [
  "Prescription",
  "Lab Report",
  "Scan / Imaging",
  "Discharge Summary",
  "Consultation",
  "Vaccination",
  "Other",
];

const EMPTY_FORM = {
  title: "",
  category: "Lab Report",
  hospital: "",
  doctor: "",
  recordDate: "",
  description: "",
  file: null,
};

function formatDate(value) {
  if (!value) return "Date not specified";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function MedicalRecords() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [showUpload, setShowUpload] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  const loadRecords = async () => {
    try {
      setError("");
      const response = await api.get("/records");
      setRecords(response.data.records || []);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setError(err.response?.data?.message || "Unable to load your records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesCategory =
        categoryFilter === "All" || record.category === categoryFilter;

      const term = search.trim().toLowerCase();
      const matchesSearch =
        !term ||
        [
          record.title,
          record.category,
          record.hospital,
          record.doctor,
          record.description,
          record.originalName,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term));

      return matchesCategory && matchesSearch;
    });
  }, [records, search, categoryFilter]);

  const updateForm = (event) => {
    const { name, value, files } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "file" ? files?.[0] || null : value,
    }));
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!form.file) {
      setError("Please select a PDF, JPG or PNG file.");
      return;
    }

    if (form.file.size > 10 * 1024 * 1024) {
      setError("The selected file exceeds the 10 MB limit.");
      return;
    }

    const data = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (value !== null && value !== "") data.append(key, value);
    });

    try {
      setUploading(true);
      setError("");
      await api.post("/records", data);
      setForm(EMPTY_FORM);
      setShowUpload(false);
      await loadRecords();
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setError(err.response?.data?.message || "Record upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const openPreview = async (record) => {
    try {
      setPreviewLoading(true);
      setError("");
      const response = await api.get(`/records/${record._id}/file`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      setPreview({ record, url });
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setError("Unable to open this medical record.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const downloadRecord = async (record) => {
    try {
      const response = await api.get(`/records/${record._id}/download`, {
        responseType: "blob",
      });

      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = record.originalName || `${record.title}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setError("Unable to download this record.");
    }
  };

  const deleteRecord = async (record) => {
    const confirmed = window.confirm(
      `Delete "${record.title}" permanently? This cannot be undone.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(record._id);
      await api.delete(`/records/${record._id}`);
      setRecords((current) =>
        current.filter((item) => item._id !== record._id)
      );
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate("/");
        return;
      }
      setError(err.response?.data?.message || "Unable to delete this record.");
    } finally {
      setDeletingId("");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="records-layout">
      <aside className="records-sidebar">
        <Link to="/dashboard" className="records-brand">
          <span className="records-brand-icon"><HeartPulse size={24} /></span>
          <span>MediVault</span>
        </Link>

        <p className="records-sidebar-label">MAIN MENU</p>
        <nav className="records-side-nav">
          <Link to="/dashboard" className="records-nav-link">
            <Activity size={19} /> Overview
          </Link>
          <Link to="/medical-records" className="records-nav-link active">
            <FileText size={19} /> Medical Records
          </Link>
        </nav>

        <div className="records-security-tip">
          <ShieldCheck size={23} />
          <strong>Your records, your control.</strong>
          <p>Your health information is accessible only through your account.</p>
        </div>

        <button className="records-logout" onClick={handleLogout}>
          <LogOut size={18} /> Log out
        </button>
      </aside>

      <main className="records-main">
        <header className="records-header">
          <div>
            <Link to="/dashboard" className="records-back-link">
              <ArrowLeft size={16} /> Back to dashboard
            </Link>
            <p className="records-eyebrow">YOUR PERSONAL HEALTH SPACE</p>
            <h1>Medical Records</h1>
            <p className="records-subtitle">
              Store, organize and access your medical documents securely.
            </p>
          </div>
          <div className="records-user">
            <div className="records-avatar">
              {(user?.fullName || "U").charAt(0).toUpperCase()}
            </div>
            <span>{user?.fullName || "MediVault User"}</span>
          </div>
        </header>

        <section className="records-summary">
          <div className="records-summary-icon"><FileText size={23} /></div>
          <div>
            <span>Total documents</span>
            <strong>{records.length}</strong>
          </div>
          <div className="records-summary-note">
            Your personal medical history, in one place.
          </div>
        </section>

        {error && (
          <div className="records-error" role="alert">
            {error}
            <button onClick={() => setError("")} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}

        <section className="records-library">
          <div className="records-library-heading">
            <div>
              <h2>Your document library</h2>
              <p>Only you can access the records stored in your account.</p>
            </div>
            <button
              className="records-upload-button"
              onClick={() => {
                setError("");
                setShowUpload(true);
              }}
            >
              <Plus size={18} /> Upload record
            </button>
          </div>

          <div className="records-toolbar">
            <div className="records-search">
              <Search size={18} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title, hospital, doctor..."
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="All">All categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="records-empty">Loading your medical records...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="records-empty">
              <div className="records-empty-icon"><FileText size={30} /></div>
              <h3>{records.length ? "No matching records" : "No medical records yet"}</h3>
              <p>
                {records.length
                  ? "Try another search or category."
                  : "Upload your first report or prescription to start building your health history."}
              </p>
              {!records.length && (
                <button
                  className="records-upload-button"
                  onClick={() => setShowUpload(true)}
                >
                  <Upload size={17} /> Upload your first record
                </button>
              )}
            </div>
          ) : (
            <div className="records-list">
              {filteredRecords.map((record) => (
                <article className="record-card" key={record._id}>
                  <div className="record-file-icon"><FileText size={23} /></div>
                  <div className="record-details">
                    <h3>{record.title}</h3>
                    <div className="record-meta">
                      <span>{record.category}</span>
                      <span>{formatDate(record.recordDate)}</span>
                      {record.hospital && <span><Building2 size={13} /> {record.hospital}</span>}
                      {record.doctor && <span><Stethoscope size={13} /> {record.doctor}</span>}
                    </div>
                    {record.description && <p>{record.description}</p>}
                    <small>{record.originalName}</small>
                  </div>
                  <div className="record-actions">
                    <button
                      onClick={() => openPreview(record)}
                      title="View record"
                      aria-label={`View ${record.title}`}
                      disabled={previewLoading}
                    >
                      <Eye size={17} />
                    </button>
                    <button
                      onClick={() => downloadRecord(record)}
                      title="Download record"
                      aria-label={`Download ${record.title}`}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      className="record-delete"
                      onClick={() => deleteRecord(record)}
                      title="Delete record"
                      aria-label={`Delete ${record.title}`}
                      disabled={deletingId === record._id}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="records-footer">
          MediVault · Your Health. Your Records. Your Control.
        </footer>
      </main>

      {showUpload && (
        <div className="records-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !uploading) setShowUpload(false);
        }}>
          <section className="records-modal" role="dialog" aria-modal="true" aria-labelledby="upload-title">
            <div className="records-modal-heading">
              <div>
                <span className="records-eyebrow">ADD TO YOUR HEALTH HISTORY</span>
                <h2 id="upload-title">Upload medical record</h2>
              </div>
              <button onClick={() => setShowUpload(false)} disabled={uploading} aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpload}>
              <label>
                Record title *
                <input name="title" value={form.title} onChange={updateForm} required maxLength={150} placeholder="e.g. Complete Blood Count" />
              </label>

              <label>
                Category *
                <select name="category" value={form.category} onChange={updateForm} required>
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>

              <div className="records-form-row">
                <label>
                  Hospital / Clinic
                  <input name="hospital" value={form.hospital} onChange={updateForm} maxLength={150} placeholder="Hospital name" />
                </label>
                <label>
                  Doctor
                  <input name="doctor" value={form.doctor} onChange={updateForm} maxLength={120} placeholder="Doctor name" />
                </label>
              </div>

              <label>
                Record date
                <input type="date" name="recordDate" value={form.recordDate} onChange={updateForm} />
              </label>

              <label>
                Description
                <textarea name="description" value={form.description} onChange={updateForm} maxLength={1000} rows={3} placeholder="Add any helpful notes..." />
              </label>

              <label className="records-file-picker">
                <Upload size={22} />
                <strong>{form.file ? form.file.name : "Choose a document to upload"}</strong>
                <span>PDF, JPG or PNG · Maximum 10 MB</span>
                <input
                  type="file"
                  name="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  onChange={updateForm}
                  required
                />
              </label>

              <div className="records-modal-actions">
                <button type="button" className="records-cancel-button" onClick={() => setShowUpload(false)} disabled={uploading}>
                  Cancel
                </button>
                <button type="submit" className="records-upload-button" disabled={uploading}>
                  <Upload size={17} /> {uploading ? "Uploading..." : "Save record"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {preview && (
        <div className="records-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreview(null);
        }}>
          <section className="records-preview-modal" role="dialog" aria-modal="true">
            <div className="records-preview-heading">
              <div>
                <strong>{preview.record.title}</strong>
                <span>{preview.record.originalName}</span>
              </div>
              <button onClick={() => setPreview(null)} aria-label="Close preview"><X size={20} /></button>
            </div>
            {preview.record.mimeType === "application/pdf" ? (
              <iframe title={preview.record.title} src={preview.url} />
            ) : (
              <img src={preview.url} alt={preview.record.title} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default MedicalRecords;
