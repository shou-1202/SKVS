// src/App.jsx
import React, { useEffect, useState } from "react";

export default function App() {
  const [contacts, setContacts] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("sos_contacts")) || [];
    } catch {
      return [];
    }
  });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [location, setLocation] = useState(null);
  const [lastSeenAt, setLastSeenAt] = useState(null);

  useEffect(() => {
    localStorage.setItem("sos_contacts", JSON.stringify(contacts));
  }, [contacts]);

  function normalizePhone(p) {
    return p.replace(/[^0-9]/g, "");
  }

  function addContact(e) {
    e.preventDefault();
    if (!phone) return;
    setContacts(prev => [
      ...prev,
      { id: Date.now(), name: name || phone, phone: normalizePhone(phone) }
    ]);
    setName("");
    setPhone("");
  }

  function removeContact(id) {
    setContacts(prev => prev.filter(c => c.id !== id));
  }

  // --- robust check for presence of coordinates ---
  function getMessage(lat, lng) {
    const hasCoords =
      lat !== null &&
      lat !== undefined &&
      lng !== null &&
      lng !== undefined &&
      !Number.isNaN(lat) &&
      !Number.isNaN(lng);

    const mapLink = hasCoords
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : "Location unavailable";

    return `EMERGENCY!\nI need help.\nMy live location: ${mapLink}\nPlease call me immediately.`;
  }

  function openWhatsAppTo(phone, text) {
    // Ensure phone is digits-only (wa.me expects country code + number, no + or spaces)
    const digits = phone.replace(/[^0-9]/g, "");
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank");
  }

  // Better geolocation: returns { latitude, longitude } or null.
  async function fetchLocation() {
    if (!navigator.geolocation) {
      console.warn("Geolocation not available in this browser.");
      return null;
    }

    // Optional: quick permission check (may not be supported on all browsers)
    try {
      if (navigator.permissions && navigator.permissions.query) {
        const p = await navigator.permissions.query({ name: "geolocation" });
        // If denied, short-circuit
        if (p.state === "denied") {
          console.warn("Geolocation permission denied.");
          return null;
        }
      }
    } catch (err) {
      // ignore permission API errors and continue to attempt getting position
    }

    return new Promise(resolve => {
      navigator.geolocation.getCurrentPosition(
        pos => {
          const { latitude, longitude } = pos.coords;
          // ensure numbers
          resolve({
            latitude: Number(latitude),
            longitude: Number(longitude)
          });
        },
        err => {
          // log useful debugging info
          console.warn("getCurrentPosition failed:", err && err.message);
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
      );
    });
  }

  // helper to explicitly update the stored location (useful for "Test" or a manual button)
  async function updateLocationNow() {
    const loc = await fetchLocation();
    if (loc) {
      setLocation(loc);
      setLastSeenAt(new Date().toISOString());
    } else {
      // Keep previous location if any; or set to null to indicate unavailable
      setLocation(null);
    }
    return loc;
  }

  // --- sendSOS: sends WhatsApp links ---
  async function sendSOS() {
    if (!contacts.length) {
      alert("Add at least one emergency contact first.");
      return;
    }

    setSending(true);

    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);

    // try to fetch a fresh location
    const loc = await fetchLocation();
    if (loc) {
      setLocation(loc);
      setLastSeenAt(new Date().toISOString());
    } else {
      console.info("Could not fetch live geolocation. Will send message without a map link.");
    }

    const message = getMessage(loc?.latitude, loc?.longitude);

    for (let i = 0; i < contacts.length; i++) {
      const c = contacts[i];
      try {
        openWhatsAppTo(c.phone, message);
      } catch (e) {
        console.error("failed to open wa link", e);
      }
      // small delay between opens to reduce popup-block risk
      // eslint-disable-next-line no-await-in-loop
      await new Promise(r => setTimeout(r, 600));
    }

    setSending(false);
  }

  function exportContacts() {
    const data = JSON.stringify(contacts, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sos_contacts.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#F0F4F8]">
      <div className=" p-4 justify-center shadow-xl bg-[#D9E2EC]">
        <h1 className="flex font-extrabold font-serif text-4xl justify-center">Women Safety SOS</h1>
        <p className = "flex text-sm text-gray justify-center tracking-widest">
          Tap the SOS button to share your live location via WhatsApp.
        </p>
      </div>

      <div className = "flex justify-center m-20">
        <button
          onClick={sendSOS}
          aria-label="SOS Button"
          style={{
            width: 180,
            height: 180,
            borderRadius: "50%",
            background: sending ? "#b91c1c" : "#ef4444",
            color: "white",
            fontSize: 28,
            fontWeight: "bold",
            border: "none",
            boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
            cursor: "pointer"
          }}
        >
          {sending ? "SENDING..." : "SOS"}
        </button>
      </div>

      <div className="bg-[#D9E2EC] p-4 overflow-y-auto max-h-[35vh] fixed bottom-0 w-full shadow-inner">
        <h2 className="font-bold text-xl font-roman flex justify-center">Emergency Contacts</h2>

        <form onSubmit={addContact} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Name (optional)" style={{ flex: 1, padding: 8 }} />
          <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+9198xxxxxxxx" style={{ width: 220, padding: 8 }} required />
          <button style={{ padding: "8px 12px" }}>Add</button>
        </form>

        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {contacts.map(c => (
            <li key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 8, borderBottom: "1px solid #eee" }}>
              <div>
                <div style={{ fontWeight: 600 }}>{c.name}</div>
                <div style={{ fontSize: 12, color: "#666" }}>{c.phone}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={async () => {
                    // ensure we have a current location when testing
                    const loc = await updateLocationNow();
                    openWhatsAppTo(c.phone, getMessage(loc?.latitude, loc?.longitude));
                  }}
                  style={{ padding: "6px 10px" }}
                >
                  Test WA
                </button>
                <button onClick={() => removeContact(c.id)} style={{ padding: "6px 10px", background: "#fee2e2" }}>Remove</button>
              </div>
            </li>
          ))}
        </ul>

        <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
          <button onClick={exportContacts} style={{ padding: "8px 10px" }}>Export</button>
          <button onClick={() => { localStorage.removeItem("sos_contacts"); setContacts([]); }} style={{ padding: "8px 10px" }}>Clear</button>
        </div>

        <div style={{ marginTop: 12, fontSize: 12, color: "#666" }}>
          <div>
            Last known location: {location ? `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` : "unknown"}
          </div>
          <div>
            Last seen at: {lastSeenAt ? new Date(lastSeenAt).toLocaleString() : "never"}
          </div>
        </div>
      </div>
    </div>
  );
}