
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";

import {
  Search,
  FileText,
  CalendarDays,
  Download,
  Eye,
  Trash2,
  X,
  Upload,
  Plus,
  Building2,
  Stethoscope,
  FolderOpen,
  ShieldCheck,
  FileImage,
  File,
  RefreshCw,
  Sparkles,
  Activity,
  AlertCircle,
  CheckCircle2,
  MapPin,
} from "lucide-react";

import { useNavigate, useOutletContext } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import api from "../../../services/api";

import "./MobileRecords.css";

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

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date not specified";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getFileIcon(record) {
  return record?.mimeType?.startsWith("image/")
    ? FileImage
    : FileText;
}

function getAnalysisStatus(record) {
  return String(record?.analysisStatus || "").toLowerCase();
}

function getAnalysisSummary(record) {
  const summary = record?.analysisSummary;

  return typeof summary === "string" && summary.trim()
    ? summary.trim()
    : "";
}

function getFindings(record) {
  return Array.isArray(record?.findings)
    ? record.findings
    : [];
}

function getBodyRegions(record) {
  return Array.isArray(record?.bodyRegions)
    ? record.bodyRegions
    : [];
}

function formatRegionName(region) {
  if (typeof region === "string") return region;

  return (
    region?.name ||
    region?.regionId ||
    region?.region ||
    "Affected region"
  );
}

export default function MobileRecords() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const outletContext = useOutletContext() || {};
  const theme = outletContext.theme || "light";

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showUpload, setShowUpload] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [preview, setPreview] = useState(null);
  const [previewTab, setPreviewTab] = useState("document");
  const [previewLoading, setPreviewLoading] = useState(false);

  const [deletingId, setDeletingId] = useState("");
  const [downloadingId, setDownloadingId] = useState("");

  const isModalOpen = showUpload || Boolean(preview);

  // =========================================
  // AUTHENTICATION
  // =========================================

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate("/");
  }, [logout, navigate]);

  // =========================================
  // LOAD RECORDS
  // =========================================

  const loadRecords = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/records");
      const data = response.data;

      const loadedRecords = Array.isArray(data?.records)
        ? data.records
        : Array.isArray(data)
          ? data
          : [];

      setRecords(loadedRecords);

      return loadedRecords;
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return [];
      }

      setError(
        err.response?.data?.message ||
          "Unable to load your medical records."
      );

      return [];
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // =========================================
  // LOCK BACKGROUND SCROLL WHEN MODAL OPENS
  // =========================================

  useEffect(() => {
    if (!isModalOpen) return;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isModalOpen]);

  // =========================================
  // ESCAPE KEY
  // =========================================

  useEffect(() => {
    if (!isModalOpen) return;

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;

      if (preview) {
        setPreview(null);
      } else if (showUpload && !uploading) {
        setShowUpload(false);
        setForm(EMPTY_FORM);
        setFileInputKey((current) => current + 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, preview, showUpload, uploading]);

  // =========================================
  // CLEAN UP PDF / IMAGE OBJECT URL
  // =========================================

  useEffect(() => {
    return () => {
      if (preview?.url) {
        URL.revokeObjectURL(preview.url);
      }
    };
  }, [preview]);

  // =========================================
  // SEARCH AND FILTER
  // =========================================

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();

    return records.filter((record) => {
      const matchesCategory =
        categoryFilter === "All" ||
        record.category === categoryFilter;

      const searchableValues = [
        record.title,
        record.category,
        record.hospital,
        record.doctor,
        record.description,
        record.originalName,
        record.analysisSummary,
      ];

      const matchesSearch =
        !term ||
        searchableValues
          .filter(Boolean)
          .some((value) =>
            String(value).toLowerCase().includes(term)
          );

      return matchesCategory && matchesSearch;
    });
  }, [records, search, categoryFilter]);

  // =========================================
  // FORM HANDLING
  // =========================================

  const updateForm = (event) => {
    const { name, value, files } = event.target;

    setForm((current) => ({
      ...current,
      [name]: name === "file" ? files?.[0] || null : value,
    }));

    if (name === "file") {
      setError("");
    }
  };

  const openUpload = () => {
    setError("");
    setShowUpload(true);
  };

  const closeUpload = () => {
    if (uploading) return;

    setShowUpload(false);
    setForm(EMPTY_FORM);
    setFileInputKey((current) => current + 1);
  };

  // =========================================
  // UPLOAD RECORD
  // =========================================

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
      if (value !== null && value !== "") {
        data.append(key, value);
      }
    });

    try {
      setUploading(true);
      setError("");

      await api.post("/records", data);

      setForm(EMPTY_FORM);
      setFileInputKey((current) => current + 1);
      setShowUpload(false);

      await loadRecords();
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return;
      }

      setError(
        err.response?.data?.message || "Record upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  // =========================================
  // OPEN DOCUMENT
  // =========================================

  const openPreview = async (record) => {
    try {
      setPreviewLoading(true);
      setError("");

      const response = await api.get(
        `/records/${record._id}/file`,
        { responseType: "blob" }
      );

      const url = URL.createObjectURL(response.data);

      setPreviewTab("document");
      setPreview({
        record,
        url,
      });
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return;
      }

      setError("Unable to open this medical record.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const closePreview = () => {
    setPreview(null);
    setPreviewTab("document");
  };

  // =========================================
  // DOWNLOAD RECORD
  // =========================================

  const downloadRecord = async (record) => {
    try {
      setDownloadingId(record._id);
      setError("");

      const response = await api.get(
        `/records/${record._id}/download`,
        { responseType: "blob" }
      );

      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");

      anchor.href = url;
      anchor.download =
        record.originalName ||
        record.title ||
        "medical-record";

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return;
      }

      setError("Unable to download this record.");
    } finally {
      setDownloadingId("");
    }
  };

  // =========================================
  // DELETE RECORD
  // =========================================

  const deleteRecord = async (record) => {
    const confirmed = window.confirm(
      `Delete "${record.title}" permanently? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(record._id);
      setError("");

      await api.delete(`/records/${record._id}`);

      setRecords((current) =>
        current.filter((item) => item._id !== record._id)
      );
    } catch (err) {
      if (err.response?.status === 401) {
        handleUnauthorized();
        return;
      }

      setError(
        err.response?.data?.message ||
          "Unable to delete this record."
      );
    } finally {
      setDeletingId("");
    }
  };

  // =========================================
  // PAGE
  // =========================================

  return (
    <main className="mrecords">

      <header className="mr-header">
        <div className="mr-header-top">
          <div className="mr-header-content">
            <span className="mr-eyebrow">
              YOUR HEALTH LIBRARY
            </span>

            <h1>Medical Records</h1>

            <p>
              All your important health documents, together.
            </p>
          </div>

          <button
            type="button"
            className="mr-primary-button mr-header-upload"
            onClick={openUpload}
          >
            <Plus size={17} />
            Add record
          </button>
        </div>
      </header>

      <section className="mr-overview">
        <div className="mr-overview-main">
          <div className="mr-overview-icon">
            <FolderOpen size={21} />
          </div>

          <div>
            <span>Total documents</span>
            <strong>{loading ? "—" : records.length}</strong>
          </div>
        </div>

        <div className="mr-private-note">
          <ShieldCheck size={15} />
          <span>Private & secure</span>
        </div>
      </section>

      {error && (
        <div className="mr-error" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="mr-library">

        <div className="mr-section-heading">
          <div>
            <h2>Your documents</h2>
            <p>Search and manage your medical history.</p>
          </div>

          <button
            type="button"
            className="mr-refresh-button"
            onClick={loadRecords}
            disabled={loading}
            aria-label="Refresh records"
            title="Refresh records"
          >
            <RefreshCw
              size={16}
              className={loading ? "mr-spinning" : ""}
            />
          </button>
        </div>

        <div className="mr-search">
          <Search size={17} />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search records, hospital, doctor..."
            aria-label="Search medical records"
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

        <div className="mr-filter-row">
          <span>Category</span>

          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value)
            }
            aria-label="Filter by category"
          >
            <option value="All">All categories</option>

            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="mr-results-heading">
          <h3>Recent documents</h3>

          <span>
            {loading
              ? "Loading..."
              : `${filteredRecords.length} ${
                  filteredRecords.length === 1 ? "record" : "records"
                }`}
          </span>
        </div>

        {loading ? (
          <div className="mr-state">
            <div className="mr-state-icon">
              <FileText size={25} />
            </div>

            <p>Loading your medical records...</p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="mr-state">
            <div className="mr-state-icon">
              <FolderOpen size={27} />
            </div>

            <h3>
              {records.length
                ? "No matching records"
                : "Your library is empty"}
            </h3>

            <p>
              {records.length
                ? "Try changing your search or category filter."
                : "Upload a prescription, report or scan to keep your health documents organized."}
            </p>

            {!records.length && (
              <button
                type="button"
                className="mr-primary-button"
                onClick={openUpload}
              >
                <Upload size={16} />
                Upload first record
              </button>
            )}
          </div>
        ) : (
          <div className="mr-record-list">
            {filteredRecords.map((record) => {
              const RecordIcon = getFileIcon(record);

              return (
                <article
                  className="mr-record-card"
                  key={record._id}
                >
                  <div className="mr-record-file-icon">
                    <RecordIcon size={21} />
                  </div>

                  <div className="mr-record-content">

                    <div className="mr-record-title-row">
                      <h3>
                        {record.title || "Medical document"}
                      </h3>

                      <span className="mr-category">
                        {record.category || "Other"}
                      </span>
                    </div>

                    <div className="mr-record-date">
                      <CalendarDays size={13} />
                      {formatDate(record.recordDate)}
                    </div>

                    {(record.hospital || record.doctor) && (
                      <div className="mr-record-details">
                        {record.hospital && (
                          <span>
                            <Building2 size={13} />
                            {record.hospital}
                          </span>
                        )}

                        {record.doctor && (
                          <span>
                            <Stethoscope size={13} />
                            {record.doctor}
                          </span>
                        )}
                      </div>
                    )}

                    {record.description && (
                      <p className="mr-record-description">
                        {record.description}
                      </p>
                    )}

                    {record.originalName && (
                      <small className="mr-original-name">
                        <File size={12} />
                        {record.originalName}
                      </small>
                    )}

                    <div className="mr-record-analysis">
                      <Sparkles size={14} />

                      {getAnalysisStatus(record) === "completed" &&
                      getAnalysisSummary(record) ? (
                        <span>AI summary available</span>
                      ) : getAnalysisStatus(record) === "pending" ? (
                        <span>AI analysis pending</span>
                      ) : getAnalysisStatus(record) === "failed" ? (
                        <span>AI analysis unavailable</span>
                      ) : (
                        <span>No AI summary available</span>
                      )}
                    </div>

                    <div className="mr-record-actions">
                      <button
                        type="button"
                        onClick={() => openPreview(record)}
                        disabled={previewLoading}
                      >
                        <Eye size={15} />
                        {previewLoading ? "Opening..." : "View"}
                      </button>

                      <button
                        type="button"
                        onClick={() => downloadRecord(record)}
                        disabled={downloadingId === record._id}
                      >
                        <Download size={15} />
                        {downloadingId === record._id
                          ? "Downloading"
                          : "Download"}
                      </button>

                      <button
                        type="button"
                        className="mr-delete-action"
                        onClick={() => deleteRecord(record)}
                        disabled={deletingId === record._id}
                      >
                        <Trash2 size={15} />
                        {deletingId === record._id
                          ? "Deleting"
                          : "Delete"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <footer className="mr-footer">
        <ShieldCheck size={14} />
        Your health records stay private and under your control.
      </footer>

      {/* MODALS */}

      {(showUpload || preview) &&
        createPortal(
          <div
            className="mr-portal-root medivault-mobile mobile-layout"
            data-theme={theme}
          >

            {/* UPLOAD MODAL */}

            {showUpload && (
              <div
                className="mr-backdrop"
                onMouseDown={(event) => {
                  if (
                    event.target === event.currentTarget &&
                    !uploading
                  ) {
                    closeUpload();
                  }
                }}
              >
                <section
                  className="mr-modal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="mr-upload-title"
                >
                  <div className="mr-modal-header">
                    <div>
                      <span className="mr-eyebrow">
                        HEALTH DOCUMENTS
                      </span>

                      <h2 id="mr-upload-title">
                        Add a medical record
                      </h2>

                      <p>
                        Enter the details and attach your document.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={closeUpload}
                      disabled={uploading}
                      aria-label="Close upload form"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  <form onSubmit={handleUpload}>
                    <label>
                      Record title <span>*</span>

                      <input
                        name="title"
                        value={form.title}
                        onChange={updateForm}
                        required
                        maxLength={150}
                        placeholder="e.g. Complete Blood Count"
                      />
                    </label>

                    <label>
                      Category <span>*</span>

                      <select
                        name="category"
                        value={form.category}
                        onChange={updateForm}
                        required
                      >
                        {CATEGORIES.map((category) => (
                          <option key={category} value={category}>
                            {category}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="mr-form-grid">
                      <label>
                        Hospital / Clinic

                        <input
                          name="hospital"
                          value={form.hospital}
                          onChange={updateForm}
                          maxLength={150}
                          placeholder="Hospital name"
                        />
                      </label>

                      <label>
                        Doctor

                        <input
                          name="doctor"
                          value={form.doctor}
                          onChange={updateForm}
                          maxLength={120}
                          placeholder="Doctor name"
                        />
                      </label>
                    </div>

                    <label>
                      Record date

                      <input
                        type="date"
                        name="recordDate"
                        value={form.recordDate}
                        onChange={updateForm}
                      />
                    </label>

                    <label>
                      Description

                      <textarea
                        name="description"
                        value={form.description}
                        onChange={updateForm}
                        maxLength={1000}
                        rows={3}
                        placeholder="Add helpful notes about this document..."
                      />
                    </label>

                    <label className="mr-file-picker">
                      <input
                        key={fileInputKey}
                        type="file"
                        name="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        onChange={updateForm}
                        required
                      />

                      <span className="mr-file-icon">
                        <Upload size={21} />
                      </span>

                      <strong>
                        {form.file
                          ? form.file.name
                          : "Choose a document"}
                      </strong>

                      <small>
                        PDF, JPG or PNG · Maximum 10 MB
                      </small>
                    </label>

                    {error && (
                      <div className="mr-error" role="alert">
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

                    <div className="mr-modal-actions">
                      <button
                        type="button"
                        className="mr-secondary-button"
                        onClick={closeUpload}
                        disabled={uploading}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        className="mr-primary-button"
                        disabled={uploading}
                      >
                        <Upload size={16} />
                        {uploading ? "Uploading..." : "Save record"}
                      </button>
                    </div>
                  </form>
                </section>
              </div>
            )}

            {/* =====================================
                SEPARATE DOCUMENT / SUMMARY VIEWER
            ====================================== */}

            {preview && (
              <div
                className="mr-backdrop mr-preview-backdrop"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    closePreview();
                  }
                }}
              >
                <section
                  className="mr-preview-modal mr-split-preview"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Medical record viewer"
                >

                  {/* FIXED HEADER */}

                  <div className="mr-preview-header">
                    <div>
                      <strong>
                        {preview.record.title || "Medical record"}
                      </strong>

                      <span>
                        {preview.record.originalName}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={closePreview}
                      aria-label="Close preview"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  {/* TWO SEPARATE TABS */}

                  <div
                    className="mr-preview-tabs"
                    role="tablist"
                    aria-label="Record views"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === "document"}
                      className={
                        previewTab === "document"
                          ? "active"
                          : ""
                      }
                      onClick={() => setPreviewTab("document")}
                    >
                      <FileText size={16} />
                      PDF Document
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={previewTab === "summary"}
                      className={
                        previewTab === "summary"
                          ? "active"
                          : ""
                      }
                      onClick={() => setPreviewTab("summary")}
                    >
                      <Sparkles size={16} />
                      AI Summary
                    </button>
                  </div>

                  {/* VIEW 1: ONLY ORIGINAL PDF / IMAGE */}

                  {previewTab === "document" && (
                    <div
                      className="mr-document-only-view"
                      role="tabpanel"
                    >
                      <div className="mr-document-view-heading">
                        <div>
                          <FileText size={17} />
                          <strong>Uploaded medical document</strong>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            downloadRecord(preview.record)
                          }
                          disabled={
                            downloadingId === preview.record._id
                          }
                        >
                          <Download size={15} />
                          {downloadingId === preview.record._id
                            ? "Downloading"
                            : "Download"}
                        </button>
                      </div>

                      <div className="mr-document-viewer">
                        {preview.record.mimeType ===
                        "application/pdf" ? (
                          <iframe
                            className="mr-pdf-frame"
                            title={preview.record.title || "Medical PDF"}
                            src={preview.url}
                          />
                        ) : (
                          <div className="mr-image-viewer">
                            <img
                              src={preview.url}
                              alt={
                                preview.record.title ||
                                "Uploaded medical document"
                              }
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* VIEW 2: ONLY AI SUMMARY */}

                  {previewTab === "summary" && (
                    <div
                      className="mr-summary-only-view"
                      role="tabpanel"
                    >
                      <div className="mr-summary-scroll">

                        <div className="mr-summary-page-heading">
                          <div className="mr-summary-heading-icon">
                            <Sparkles size={22} />
                          </div>

                          <div>
                            <h2>AI-generated medical summary</h2>
                            <p>
                              Detailed analysis of your uploaded document
                            </p>
                          </div>
                        </div>

                        {getAnalysisStatus(preview.record) === "completed" &&
                        getAnalysisSummary(preview.record) ? (
                          <>
                            <div className="mr-summary-status">
                              <CheckCircle2 size={14} />
                              Analysis completed
                            </div>

                            {/* REPORT OVERVIEW */}

                            <section className="mr-summary-section">
                              <div className="mr-summary-section-title">
                                <Activity size={17} />
                                <h3>Report overview</h3>
                              </div>

                              <p className="mr-summary-overview-text">
                                {getAnalysisSummary(preview.record)}
                              </p>
                            </section>

                            {/* IMPORTANT FINDINGS */}

                            {getFindings(preview.record).length > 0 && (
                              <section className="mr-summary-section">
                                <div className="mr-summary-section-title">
                                  <AlertCircle size={17} />
                                  <h3>Important findings</h3>
                                </div>

                                <div className="mr-summary-findings">
                                  {getFindings(preview.record).map(
                                    (finding, index) => (
                                      <article
                                        className="mr-summary-finding"
                                        key={finding._id || index}
                                      >
                                        <div className="mr-summary-finding-title">
                                          <strong>
                                            {finding.title ||
                                              `Finding ${index + 1}`}
                                          </strong>

                                          {finding.severity &&
                                            finding.severity !== "unknown" && (
                                              <span>
                                                {finding.severity}
                                              </span>
                                            )}
                                        </div>

                                        {finding.description && (
                                          <p>
                                            {finding.description}
                                          </p>
                                        )}

                                        {finding.regionId && (
                                          <small>
                                            <MapPin size={12} />
                                            {finding.regionId.replace(
                                              /_/g,
                                              " "
                                            )}
                                          </small>
                                        )}
                                      </article>
                                    )
                                  )}
                                </div>
                              </section>
                            )}

                            {/* AFFECTED BODY REGIONS */}

                            {getBodyRegions(preview.record).some(
                              (region) =>
                                typeof region === "object" &&
                                region?.status === "affected"
                            ) && (
                              <section className="mr-summary-section">
                                <div className="mr-summary-section-title">
                                  <Activity size={17} />
                                  <h3>Identified body regions</h3>
                                </div>

                                <div className="mr-summary-regions">
                                  {getBodyRegions(preview.record)
                                    .filter(
                                      (region) =>
                                        typeof region === "object" &&
                                        region?.status === "affected"
                                    )
                                    .map((region, index) => (
                                      <div
                                        className="mr-summary-region"
                                        key={region.regionId || index}
                                      >
                                        <span className="mr-summary-region-dot" />

                                        <div>
                                          <strong>
                                            {formatRegionName(region)}
                                          </strong>

                                          <small>
                                            {region.layer
                                              ? `${region.layer} layer`
                                              : "Affected region"}

                                            {region.side
                                              ? ` · ${region.side} side`
                                              : ""}
                                          </small>
                                        </div>
                                      </div>
                                    ))}
                                </div>
                              </section>
                            )}

                            {/* DOCUMENT INFORMATION */}

                            <section className="mr-summary-section">
                              <div className="mr-summary-section-title">
                                <FileText size={17} />
                                <h3>Document information</h3>
                              </div>

                              <div className="mr-summary-metadata">
                                <div>
                                  <span>Document</span>
                                  <strong>
                                    {preview.record.title || "Medical record"}
                                  </strong>
                                </div>

                                <div>
                                  <span>Category</span>
                                  <strong>
                                    {preview.record.category || "Other"}
                                  </strong>
                                </div>

                                <div>
                                  <span>Record date</span>
                                  <strong>
                                    {formatDate(preview.record.recordDate)}
                                  </strong>
                                </div>

                                {preview.record.hospital && (
                                  <div>
                                    <span>Hospital</span>
                                    <strong>
                                      {preview.record.hospital}
                                    </strong>
                                  </div>
                                )}

                                {preview.record.doctor && (
                                  <div>
                                    <span>Doctor</span>
                                    <strong>
                                      {preview.record.doctor}
                                    </strong>
                                  </div>
                                )}
                              </div>
                            </section>
                          </>
                        ) : getAnalysisStatus(preview.record) === "pending" ? (
                          <div className="mr-summary-empty-state">
                            <RefreshCw
                              size={30}
                              className="mr-spinning"
                            />

                            <h3>AI analysis in progress</h3>

                            <p>
                              Your document is being analyzed.
                              Refresh your records after the analysis
                              has completed.
                            </p>
                          </div>
                        ) : getAnalysisStatus(preview.record) === "failed" ? (
                          <div className="mr-summary-empty-state">
                            <AlertCircle size={30} />

                            <h3>AI analysis unavailable</h3>

                            <p>
                              Analysis could not be completed for
                              this document. Your original uploaded
                              file is still available in the PDF tab.
                            </p>
                          </div>
                        ) : (
                          <div className="mr-summary-empty-state">
                            <FileText size={30} />

                            <h3>No AI summary available</h3>

                            <p>
                              No saved AI-generated summary was found
                              for this medical record.
                            </p>
                          </div>
                        )}

                        <div className="mr-summary-disclaimer">
                          <ShieldCheck size={17} />

                          <p>
                            This AI-generated summary is intended
                            to help you understand your uploaded
                            medical document. It does not replace
                            professional medical advice or diagnosis.
                          </p>
                        </div>

                      </div>
                    </div>
                  )}

                </section>
              </div>
            )}
          </div>,
          document.body
        )}
    </main>
  );
}
