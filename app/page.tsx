"use client";

import { FormEvent, useEffect, useState } from "react";

interface Booking {
  id: string;
  name: string;
  email: string;
  slotDate: string;
  notes: string | null;
  createdAt: string;
}

export default function HomePage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [slotDate, setSlotDate] = useState("");
  const [notes, setNotes] = useState("");

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function fetchBookings() {
    try {
      setLoadingBookings(true);
      const res = await fetch("/api/bookings", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load bookings");
      }
      setBookings(data.bookings ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load bookings");
    } finally {
      setLoadingBookings(false);
    }
  }

  useEffect(() => {
    fetchBookings();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, slotDate, notes }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create booking");
      }

      setSuccess("Booking confirmed!");
      setName("");
      setEmail("");
      setSlotDate("");
      setNotes("");
      await fetchBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main style={{ maxWidth: "720px", margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: "1.75rem", marginBottom: "0.5rem" }}>Book a Session</h1>
      <p style={{ color: "#555", marginBottom: "1.5rem" }}>
        Schedule a slot below and view recent bookings.
      </p>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          padding: "1.25rem",
          border: "1px solid #ddd",
          borderRadius: "8px",
          marginBottom: "2rem",
        }}
      >
        <div>
          <label htmlFor="name" style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem" }}>
            Name
          </label>
          <input
            id="name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jane Doe"
            style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>

        <div>
          <label htmlFor="email" style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem" }}>
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="jane@example.com"
            style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>

        <div>
          <label htmlFor="slotDate" style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem" }}>
            Slot Date & Time
          </label>
          <input
            id="slotDate"
            type="datetime-local"
            required
            value={slotDate}
            onChange={(e) => setSlotDate(e.target.value)}
            style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>

        <div>
          <label htmlFor="notes" style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem" }}>
            Notes (optional)
          </label>
          <textarea
            id="notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any topics or details..."
            style={{ width: "100%", padding: "0.5rem", borderRadius: "4px", border: "1px solid #ccc" }}
          />
        </div>

        {error && <p style={{ color: "#b91c1c", margin: 0 }}>{error}</p>}
        {success && <p style={{ color: "#15803d", margin: 0 }}>{success}</p>}

        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "0.65rem 1rem",
            backgroundColor: "#111827",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: submitting ? "not-allowed" : "pointer",
            fontWeight: 600,
          }}
        >
          {submitting ? "Submitting..." : "Create Booking"}
        </button>
      </form>

      <section>
        <h2 style={{ fontSize: "1.25rem", marginBottom: "0.75rem" }}>Recent Bookings</h2>
        {loadingBookings ? (
          <p>Loading bookings...</p>
        ) : bookings.length === 0 ? (
          <p style={{ color: "#666" }}>No bookings yet.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {bookings.map((booking) => (
              <li
                key={booking.id}
                style={{
                  padding: "1rem",
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                }}
              >
                <div style={{ fontWeight: 600 }}>
                  {booking.name} ({booking.email})
                </div>
                <div style={{ fontSize: "0.9rem", color: "#4b5563", marginTop: "0.25rem" }}>
                  Slot: {new Date(booking.slotDate).toLocaleString()}
                </div>
                {booking.notes && (
                  <p style={{ margin: "0.5rem 0 0", fontSize: "0.9rem" }}>{booking.notes}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
