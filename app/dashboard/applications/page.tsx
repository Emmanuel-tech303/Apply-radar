"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type SubmitEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Inbox,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ModalDialog } from "@/components/modal-dialog";
import { QuickApplicationSchema } from "@/lib/validation";
import { QuickAddTrigger } from "../quick-add-trigger";

type Status = "applied" | "interview" | "offer" | "rejected";
type Application = {
  id: string;
  company_name: string;
  job_role: string;
  status: Status;
  source: string;
  created_at: string;
  last_updated_at: string;
  job_url: string | null;
  user_notes: string | null;
};
type Draft = {
  company: string;
  role: string;
  status: Status;
  jobUrl: string;
  notes: string;
};
type EditField = "company" | "role" | "jobUrl";
const statuses: Status[] = ["applied", "interview", "offer", "rejected"];
const labels: Record<Status, string> = {
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Gallery of Trying",
};
const emptyDraft: Draft = {
  company: "",
  role: "",
  status: "applied",
  jobUrl: "",
  notes: "",
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Application | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editErrors, setEditErrors] = useState<
    Partial<Record<EditField, string>>
  >({});

  async function loadApplications() {
    try {
      const res = await fetch("/api/applications", { cache: "no-store" });
      const payload = (await res.json().catch(() => ({}))) as {
        applications?: Application[];
        error?: string;
      };
      if (!res.ok) {
        setError(payload.error ?? "Could not load applications.");
      } else {
        setApplications(payload.applications ?? []);
        setError("");
      }
    } catch {
      setError("Could not load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadApplications();
    }, 0);
    const refresh = () => void loadApplications();
    window.addEventListener("applyradar:application-added", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("applyradar:application-added", refresh);
    };
  }, []);

  const filtered = useMemo(
    () =>
      applications.filter(
        (application) =>
          (filter === "all" || application.status === filter) &&
          `${application.company_name} ${application.job_role}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [applications, filter, query],
  );

  async function saveStageResources(
    application: Pick<Application, "id" | "company_name" | "job_role">,
    status: Status,
  ) {
    if (status !== "interview" && status !== "rejected") return;
    try {
      const response = await fetch(
        `/api/prep/search?role=${encodeURIComponent(application.job_role)}&company=${encodeURIComponent(application.company_name)}&status=${status}`,
      );
      const payload = (await response.json()) as {
        resources?: unknown[];
        error?: string;
      };
      if (!response.ok || !payload.resources)
        throw new Error(payload.error ?? "Resource search failed.");
      const saved = await fetch(`/api/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prep_resources: payload.resources }),
      });
      if (!saved.ok) throw new Error("Failed to save resources.");
    } catch {
      setError(
        `${labels[status]} status saved. Tailored resources will be generated when you open Prep Library.`,
      );
    }
  }

  async function changeStatus(application: Application, status: Status) {
    setError("");
    const updatedAt = new Date().toISOString();
    const res = await fetch(`/api/applications/${application.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      setError("Could not update this application’s status.");
      return;
    }
    setApplications((current) =>
      current.map((item) =>
        item.id === application.id
          ? { ...item, status, last_updated_at: updatedAt }
          : item,
      ),
    );
    await saveStageResources(application, status);
  }

  function beginEdit(application: Application) {
    setError("");
    setEditErrors({});
    setEditing(application);
    setDraft({
      company: application.company_name,
      role: application.job_role,
      status: application.status,
      jobUrl: application.job_url ?? "",
      notes: application.user_notes ?? "",
    });
  }

  async function saveEdit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setEditErrors({});
    const validation = QuickApplicationSchema.safeParse({
      companyName: draft.company,
      jobRole: draft.role,
      notes: draft.notes,
    });
    if (!validation.success) {
      const nextErrors: Partial<Record<EditField, string>> = {};
      for (const issue of validation.error.issues) {
        const field = issue.path[0] === "jobRole" ? "role" : "company";
        nextErrors[field] ??= issue.message;
      }
      setEditErrors(nextErrors);
      document
        .getElementById(nextErrors.company ? "edit-company" : "edit-role")
        ?.focus();
      return;
    }
    const jobUrl = draft.jobUrl.trim();
    if (jobUrl) {
      try {
        const parsed = new URL(jobUrl);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:")
          throw new Error();
      } catch {
        setEditErrors({
          jobUrl: "Enter a complete link beginning with http:// or https://.",
        });
        document.getElementById("edit-link")?.focus();
        return;
      }
    }
    setBusy(true);
    setError("");
    const updatedAt = new Date().toISOString();
    const update = {
      company_name: validation.data.companyName,
      job_role: validation.data.jobRole,
      status: draft.status,
      job_url: jobUrl || null,
      user_notes: validation.data.notes || null,
    };
    const res = await fetch(`/api/applications/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(update),
    });
    if (!res.ok) {
      setError("Could not save these changes. Please try again.");
      setBusy(false);
      return;
    }
    const updated = { ...editing, ...update, last_updated_at: updatedAt };
    setApplications((current) =>
      current.map((item) => (item.id === editing.id ? updated : item)),
    );
    setEditing(null);
    await saveStageResources(updated, draft.status);
    setBusy(false);
  }

  async function removeApplication(application: Application) {
    if (
      !window.confirm(
        `Delete the ${application.job_role} application at ${application.company_name}? Its follow-up reminders will also be deleted.`,
      )
    )
      return;
    const res = await fetch(`/api/applications/${application.id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      setError("Could not delete this application.");
      return;
    }
    setApplications((current) =>
      current.filter((item) => item.id !== application.id),
    );
    window.dispatchEvent(new Event("applyradar:application-added"));
  }

  const handleCloseEdit = useCallback(() => {
    if (!busy) setEditing(null);
  }, [busy]);

  return (
    <section className="subpage route-page applications-page">
      <div className="subpage-heading">
        <div className="eyebrow">
          <span className="live-dot" /> YOUR JOB SEARCH
        </div>
        <h1>Applications</h1>
        <p className="subpage-intro">
          Every role you’re pursuing, with its latest status in one place. Edit
          the details whenever things change.
        </p>
      </div>
      <div className="route-toolbar">
        <div className="route-search">
          <Search size={15} />
          <input
            aria-label="Search applications"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search company or role"
          />
        </div>
        <QuickAddTrigger className="primary-button">
          <Plus size={15} /> Add application
        </QuickAddTrigger>
      </div>
      <div className="route-filters">
        {(["all", ...statuses] as const).map((status) => (
          <button
            key={status}
            className={filter === status ? "selected" : ""}
            onClick={() => setFilter(status)}
          >
            {status === "all" ? "All applications" : labels[status]}
            <span>
              {status === "all"
                ? applications.length
                : applications.filter(
                    (application) => application.status === status,
                  ).length}
            </span>
          </button>
        ))}
      </div>
      {error && (
        <div className="auth-error" role="alert">
          {error}
        </div>
      )}
      {filter === "rejected" && !loading && (
        <section className="gallery-banner" aria-label="Gallery of Trying">
          <div>
            <span className="bento-label bento-label-terra">
              GALLERY OF TRYING
            </span>
            <h2>Every role here is proof you showed up.</h2>
            <p>
              Rejections aren’t dead ends—they’re reps, signal, and courage on
              display. Pick any role below to turn it into a focused recovery
              brief for your next round.
            </p>
          </div>
          <div className="gallery-counter">
            <strong>{filtered.length}</strong>
            <span>{filtered.length === 1 ? "shot taken" : "shots taken"}</span>
          </div>
        </section>
      )}
      <div className={filter === "rejected" ? "gallery-grid" : "route-list"}>
        {loading ? (
          <div className="route-empty">Loading your applications…</div>
        ) : filtered.length ? (
          filter === "rejected" ? (
            filtered.map((application) => (
              <article className="gallery-card" key={application.id}>
                <div className="gallery-card-top">
                  <span className="gallery-monogram">
                    {application.company_name.charAt(0).toUpperCase()}
                  </span>
                  <span className="gallery-date">
                    Tried{" "}
                    {new Date(application.created_at).toLocaleDateString(
                      undefined,
                      { month: "short", day: "numeric" },
                    )}
                  </span>
                </div>
                <div className="gallery-card-body">
                  <h3>{application.company_name}</h3>
                  <p>{application.job_role}</p>
                  {application.user_notes && (
                    <small className="gallery-note">
                      {application.user_notes}
                    </small>
                  )}
                </div>
                <div className="gallery-card-foot">
                  <Link
                    href={`/dashboard/prep?appId=${encodeURIComponent(application.id)}&mode=rejected`}
                    className="gallery-prep-link"
                  >
                    <BookOpen size={13} /> Turn into prep lesson{" "}
                    <ArrowRight size={13} />
                  </Link>
                  <div className="gallery-card-actions">
                    <button
                      type="button"
                      aria-label={`Edit ${application.company_name}`}
                      onClick={() => beginEdit(application)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className="delete-record"
                      aria-label={`Delete ${application.company_name}`}
                      onClick={() => void removeApplication(application)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            filtered.map((application) => (
              <article className="route-application" key={application.id}>
                <div className="route-company-mark">
                  {application.company_name.charAt(0).toUpperCase()}
                </div>
                <div className="route-application-info">
                  <h2>{application.company_name}</h2>
                  <p>{application.job_role}</p>
                  <span>
                    {application.source === "email" ? (
                      <>
                        <Inbox size={12} /> Forwarded email
                      </>
                    ) : (
                      <>
                        <BriefcaseBusiness size={12} /> Quick add
                      </>
                    )}{" "}
                    · Added{" "}
                    {new Date(application.created_at).toLocaleDateString()}
                  </span>
                </div>
                <label className="route-status-label">
                  <span>Status</span>
                  <select
                    aria-label={`Status for ${application.company_name}`}
                    value={application.status}
                    onChange={(event) =>
                      void changeStatus(
                        application,
                        event.target.value as Status,
                      )
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {labels[status]}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="route-record-actions">
                  <button
                    aria-label={`Edit ${application.company_name}`}
                    title="Edit application"
                    onClick={() => beginEdit(application)}
                  >
                    <Pencil size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    className="delete-record"
                    aria-label={`Delete ${application.company_name}`}
                    title="Delete application"
                    onClick={() => void removeApplication(application)}
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            ))
          )
        ) : (
          <div className="route-empty">
            <BriefcaseBusiness size={20} />
            <h2>
              {applications.length
                ? "No matching applications"
                : "Your application list is ready"}
            </h2>
            <p>
              {applications.length
                ? "Try another status or search term."
                : "Add your first role and keep the next steps in view."}
            </p>
            {!applications.length && (
              <QuickAddTrigger className="empty-action">
                Add an application <ArrowRight size={13} />
              </QuickAddTrigger>
            )}
          </div>
        )}
      </div>

      <ModalDialog
        open={Boolean(editing)}
        onClose={handleCloseEdit}
        ariaLabelledBy="edit-application-title"
        className="record-dialog-shell"
      >
        {editing && (
          <form
            className="record-modal"
            noValidate
            onSubmit={(event) => void saveEdit(event)}
          >
            <div className="record-modal-heading">
              <div>
                <span className="eyebrow">UPDATE YOUR TRACKER</span>
                <h2 id="edit-application-title">Edit application</h2>
              </div>
              <button
                type="button"
                className="record-modal-close"
                aria-label="Close editor"
                disabled={busy}
                onClick={handleCloseEdit}
              >
                <X size={17} />
              </button>
            </div>
            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}
            <div className="form-field">
              <label htmlFor="edit-company">Company</label>
              <input
                id="edit-company"
                required
                aria-invalid={Boolean(editErrors.company)}
                aria-describedby="edit-company-error"
                maxLength={100}
                value={draft.company}
                onChange={(event) => {
                  setEditErrors((current) => ({
                    ...current,
                    company: undefined,
                  }));
                  setDraft((current) => ({
                    ...current,
                    company: event.target.value,
                  }));
                }}
              />
              <output id="edit-company-error" className="field-error">
                {editErrors.company}
              </output>
            </div>
            <div className="form-field">
              <label htmlFor="edit-role">Role</label>
              <input
                id="edit-role"
                required
                aria-invalid={Boolean(editErrors.role)}
                aria-describedby="edit-role-error"
                maxLength={120}
                value={draft.role}
                onChange={(event) => {
                  setEditErrors((current) => ({ ...current, role: undefined }));
                  setDraft((current) => ({
                    ...current,
                    role: event.target.value,
                  }));
                }}
              />
              <output id="edit-role-error" className="field-error">
                {editErrors.role}
              </output>
            </div>
            <div className="form-field">
              <label htmlFor="edit-status">Status</label>
              <select
                id="edit-status"
                value={draft.status}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    status: event.target.value as Status,
                  }))
                }
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {labels[status]}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="edit-link">
                Job link <span className="optional">OPTIONAL</span>
              </label>
              <input
                id="edit-link"
                type="url"
                aria-invalid={Boolean(editErrors.jobUrl)}
                aria-describedby="edit-link-error"
                maxLength={2000}
                placeholder="https://…"
                value={draft.jobUrl}
                onChange={(event) => {
                  setEditErrors((current) => ({
                    ...current,
                    jobUrl: undefined,
                  }));
                  setDraft((current) => ({
                    ...current,
                    jobUrl: event.target.value,
                  }));
                }}
              />
              <output id="edit-link-error" className="field-error">
                {editErrors.jobUrl}
              </output>
            </div>
            <div className="form-field">
              <label htmlFor="edit-notes">
                Your notes <span className="optional">OPTIONAL</span>
              </label>
              <textarea
                id="edit-notes"
                maxLength={1500}
                value={draft.notes}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
              />
            </div>
            <div className="record-modal-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={busy}
                onClick={handleCloseEdit}
              >
                Cancel
              </button>
              <button className="primary-button" type="submit" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </section>
  );
}
