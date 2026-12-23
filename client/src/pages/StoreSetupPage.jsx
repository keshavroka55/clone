import { tr } from "../prefs";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { storeProfileService } from "../services/storeProfile.service";

const emptyForm = {
  storeName: "",
  address: "",
  phone: "",
  pan: "",
};

export default function StoreSetupPage() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const init = async () => {
      try {
        const profile = await storeProfileService.getMine();
        if (profile) {
          setForm({
            storeName: profile.storeName || "",
            address: profile.address || "",
            phone: profile.phone || "",
            pan: profile.pan || "",
          });
        }
      } catch {
        // keep form empty if profile fetch fails
      } finally {
        setInitialLoading(false);
      }
    };

    init();
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.storeName.trim() || !form.address.trim() || !form.phone.trim() || !form.pan.trim()) {
      setError("All fields are required");
      return;
    }

    setLoading(true);
    try {
      await storeProfileService.saveMine({
        storeName: form.storeName.trim(),
        address: form.address.trim(),
        phone: form.phone.trim(),
        pan: form.pan.trim(),
      });

      setUser({ ...user, storeProfileCompleted: true });
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err?.message || "Failed to save store details");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-text-secondary text-sm">
        Loading store setup...
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-4">
        <h2 className="text-xl font-bold text-text-primary">{tr("Store Setup")}</h2>
        <p className="text-sm text-text-secondary mt-1">
          Complete these details once. They will appear on printed and shared bills.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="grid gap-2">
          <label className="text-sm text-text-secondary">Store Name *</label>
          <input
            className="input"
            value={form.storeName}
            onChange={(e) => updateField("storeName", e.target.value)}
            placeholder="e.g. New Saptari Kirana Pasal"
          />
        </div>

        <div className="grid gap-2">
          <label className="text-sm text-text-secondary">Address *</label>
          <input
            className="input"
            value={form.address}
            onChange={(e) => updateField("address", e.target.value)}
            placeholder="e.g. Koteshwor-32, Kathmandu"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="grid gap-2">
            <label className="text-sm text-text-secondary">Phone *</label>
            <input
              className="input"
              value={form.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="e.g. 98XXXXXXXX"
            />
          </div>
          <div className="grid gap-2">
            <label className="text-sm text-text-secondary">PAN *</label>
            <input
              className="input"
              value={form.pan}
              onChange={(e) => updateField("pan", e.target.value)}
              placeholder="e.g. 607691364"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="btn-primary px-5 py-2 rounded-lg disabled:opacity-60"
          >
            {loading ? "Saving..." : "Save and Continue"}
          </button>
        </div>
      </form>
    </div>
  );
}
