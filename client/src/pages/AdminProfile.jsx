import { tr } from "../prefs";
import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { authService } from "../services/auth.service";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";

export default function AdminProfile() {
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState(user || null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
  const [secretNote, setSecretNote] = useState("");
  const [showPassword, setShowPassword] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const noteStorageKey = profile?.id
    ? `admin_secret_note_${profile.id}`
    : profile?.email
      ? `admin_secret_note_${profile.email}`
      : null;

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const me = await authService.getMe();
        setProfile(me);
        setUser(me);
      } catch {
        // fallback to existing user from context
      } finally {
        setLoadingProfile(false);
      }
    };

    loadProfile();
  }, []);

  useEffect(() => {
    if (!noteStorageKey) return;
    const saved = localStorage.getItem(noteStorageKey);
    if (saved) {
      setSecretNote(saved);
    } else {
      setSecretNote("");
    }
  }, [noteStorageKey]);

  const handleSaveSecretNote = () => {
    if (!noteStorageKey) {
      toast.error("Unable to save note right now");
      return;
    }

    localStorage.setItem(noteStorageKey, secretNote.trim());
    toast.success("Secret note saved");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      toast.error("Please fill all password fields");
      return;
    }

    if (form.newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }

    setSaving(true);
    try {
      await authService.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      toast.success("Password updated successfully");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(err?.message || "Failed to update password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6 app-bg min-h-screen">
      <div>
        <h2 className="text-xl font-bold text-text-primary">{tr("My Account")}</h2>
        <p className="text-sm text-text-secondary mt-1">View your account details and update password</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card space-y-4">
          <h3 className="text-base font-semibold text-text-primary">{tr("Profile Details")}</h3>

          {loadingProfile ? (
            <p className="text-sm text-text-secondary">Loading profile...</p>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-text-secondary mb-1">{tr("Name")}</p>
                <div className="input w-full">{profile?.name || "—"}</div>
              </div>
              <div>
                <p className="text-xs text-text-secondary mb-1">{tr("Email")}</p>
                <div className="input w-full">{profile?.email || "—"}</div>
              </div>
              <div>
                <p className="text-xs text-text-secondary mb-1">Role</p>
                <div className="input w-full">{profile?.role || "ADMIN"}</div>
              </div>

              <div>
                <p className="text-xs text-text-secondary mb-1">Secret Note (optional)</p>
                <textarea
                  className="input w-full min-h-24 resize-y"
                  placeholder="If you want, save a private reminder note here"
                  value={secretNote}
                  onChange={(e) => setSecretNote(e.target.value)}
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-[11px] text-text-secondary/80">
                    Saved only on this browser for this account.
                  </p>
                  <button
                    type="button"
                    onClick={handleSaveSecretNote}
                    className="btn-primary px-3 py-1.5 rounded-lg text-xs"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <form className="card space-y-4" onSubmit={handleChangePassword}>
          <h3 className="text-base font-semibold text-text-primary">Set New Password</h3>

          <div>
            <label className="block text-sm text-text-secondary mb-2">{tr("Current Password")}</label>
            <div className="relative">
              <input
                type={showPassword.current ? "text" : "password"}
                className="input w-full pr-10"
                value={form.currentPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => ({ ...prev, current: !prev.current }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition"
              >
                {showPassword.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-2">{tr("New Password")}</label>
            <div className="relative">
              <input
                type={showPassword.next ? "text" : "password"}
                className="input w-full pr-10"
                value={form.newPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, newPassword: e.target.value }))}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => ({ ...prev, next: !prev.next }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition"
              >
                {showPassword.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-text-secondary mb-2">{tr("Confirm New Password")}</label>
            <div className="relative">
              <input
                type={showPassword.confirm ? "text" : "password"}
                className="input w-full pr-10"
                value={form.confirmPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => ({ ...prev, confirm: !prev.confirm }))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary transition"
              >
                {showPassword.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={saving} className="btn-primary text-sm">
              {saving ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
