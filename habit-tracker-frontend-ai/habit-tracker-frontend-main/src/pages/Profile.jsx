import { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import API from "../services/api";
import { Edit2, Save, LogOut, Flame, Folder } from "lucide-react";
import AppShell from "@/components/AppShell";

function Profile() {
  const navigate = useNavigate();
  const { user, logout: contextLogout } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [habits, setHabits] = useState([]);
  const [streaks, setStreaks] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    avatar_url: ""
  });

  useEffect(() => {
    if (!user?.token) {
      navigate("/login");
      return;
    }
    fetchProfile();
    fetchHabits();
    fetchStreaks();
  }, [user, navigate]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await API.get("/api/auth/profile");
      setProfile(res.data);
      setFormData({
        name: res.data.name || "",
        email: res.data.email || "",
        avatar_url: res.data.avatar_url || ""
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHabits = async () => {
    try {
      const res = await API.get("/api/habits");
      setHabits(res.data || []);
    } catch (error) {
      console.error("Error fetching habits:", error);
    }
  };

  const fetchStreaks = async () => {
    try {
      const res = await API.get("/api/analytics/streaks");
      setStreaks(res.data || []);
    } catch (error) {
      console.error("Error fetching streaks:", error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await API.put("/api/auth/profile", formData);
      setProfile({ ...profile, ...formData });
      setIsEditing(false);
      alert("Profile updated successfully!");
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    contextLogout();
    navigate("/login");
  };

  const dailyStreak = useMemo(() => {
    if (!streaks?.length) return 0;
    return Math.max(...streaks.map((s) => s.currentStreak || 0), 0);
  }, [streaks]);

  if (loading) {
    return (
      <AppShell>
        <p className="text-lg">Loading profile...</p>
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <p className="text-lg">Failed to load profile</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold">My Profile</h1>
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* Profile Card */}
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden mb-8">
          <div className="bg-gradient-to-r from-amber-500 to-amber-600 h-32"></div>

          <div className="px-8 pb-8">
            {/* Avatar Section */}
            <div className="flex items-end gap-6 -mt-16 mb-6">
              <div className="w-32 h-32 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 border-4 border-slate-800 flex items-center justify-center text-5xl overflow-hidden">
                {formData.avatar_url ? (
                  <img src={formData.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <span>👤</span>
                )}
              </div>
              <div className="flex-1">
                <h2 className="text-3xl font-bold">{profile.name}</h2>
                <p className="text-amber-400 text-lg">{profile.email}</p>
              </div>
            </div>

            {/* Edit/Save Toggle */}
            <div className="flex gap-3 mb-8">
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-900 px-6 py-2 rounded-lg font-bold transition-colors flex items-center gap-2"
                >
                  <Edit2 className="w-5 h-5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-green-600 hover:bg-green-700 disabled:bg-slate-600 text-white px-6 py-2 rounded-lg font-bold transition-colors"
                  >
                    {saving ? "Saving..." : (
                      <><Save className="w-5 h-5 inline-block mr-2" />Save Changes</>
                    )}
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    className="bg-slate-700 hover:bg-slate-600 text-white px-6 py-2 rounded-lg font-bold transition-colors"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>

            {/* Edit Form */}
            {isEditing && (
              <div className="space-y-4 mb-8 bg-slate-700/50 p-6 rounded-xl border border-slate-600">
                <div>
                  <label className="block text-slate-300 text-sm font-semibold mb-2">Full Name</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="w-full bg-slate-600 border border-slate-500 text-white px-4 py-2 rounded-lg focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 text-sm font-semibold mb-2">Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full bg-slate-600 border border-slate-500 text-white px-4 py-2 rounded-lg focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 text-sm font-semibold mb-2">Avatar URL</label>
                  <input
                    type="url"
                    name="avatar_url"
                    value={formData.avatar_url}
                    onChange={handleInputChange}
                    placeholder="https://example.com/avatar.jpg"
                    className="w-full bg-slate-600 border border-slate-500 text-white px-4 py-2 rounded-lg focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-white/70 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 p-4 text-center">
                <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Total Habits</p>
                <p className="text-3xl font-bold text-amber-400 mt-2">{habits.length}</p>
              </div>
              <div className="bg-white/70 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 p-4 text-center">
                <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Daily Streak</p>
                <p className="text-3xl font-bold text-amber-400 mt-2">{dailyStreak} <Flame className="inline-block w-5 h-5" /></p>
              </div>
              <div className="bg-white/70 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 p-4 text-center">
                <p className="text-slate-600 dark:text-slate-400 text-sm font-semibold">Member Since</p>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
                  {profile.created_at
                    ? new Date(profile.created_at).toLocaleDateString()
                    : "N/A"}
                </p>
              </div>
            </div>

            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="w-full bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-bold transition-colors flex items-center justify-center gap-2"
            >
              <LogOut className="w-5 h-5" />
              Logout
            </button>
          </div>
        </div>

        {/* Your Habits Section */}
        <div className="bg-slate-800/50 backdrop-blur rounded-2xl border border-amber-400/20 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-500 to-amber-600 px-8 py-4">
            <h3 className="text-2xl font-bold text-slate-900">Your Habits ({habits.length})</h3>
          </div>

          {habits.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-slate-400 text-lg">No habits yet. Create one on your dashboard!</p>
            </div>
          ) : (
            <div className="space-y-3 p-6">
              {habits.map(habit => (
                <div
                  key={habit.id}
                  className="bg-slate-700/50 rounded-lg p-4 flex justify-between items-center border border-slate-600 hover:border-amber-400/50 transition-colors"
                >
                  <div>
                    <h4 className="text-white font-semibold">{habit.title}</h4>
                    <p className="text-xs text-slate-400 capitalize"><Folder className="inline-block w-4 h-4 mr-1" />{habit.category}</p>
                  </div>
                  <div className="text-right">
                    {"goal_value" in habit && (
                      <p className="text-amber-400 font-bold">
                        Goal: {habit.goal_value}x
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default Profile;
