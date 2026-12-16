import { useEffect, useState } from "react";
import "./App.css";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import UploadPage from "./pages/UploadPage";
import AddRecordsPage from "./pages/AddRecordsPage";
import BloodSugarAnalyticsPage from "./pages/BloodSugarAnalyticsPage";
import SignUpPage from "./pages/SignUpPage";
import SignInPage from "./pages/SignInPage";

const AUTH_STORAGE_KEY = "glucose_tracker_user";

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function profileNameFromUser(user) {
  if (!user) return "User";
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return name || user.email || "User";
}

function DashboardUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/users")
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (cancelled) return;
        if (!ok) throw new Error(data.error || "Could not load users");
        setUsers(data.users || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Failed to load users");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  });

  if (loading) return <p>Loading users from database…</p>;
  if (error) {
    return (
      <p role="alert">
        {error}. Make sure MySQL is running and start the API with <code>npm run server</code>.
      </p>
    );
  }

  if (users.length === 0) {
    return <p>No users found in the database.</p>;
  }

  return (
    <div className="users-table-wrap">
      <table className="users-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Signup</th>
            <th>Verified</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.userId}>
              <td>{u.userId}</td>
              <td>
                {[u.firstName, u.lastName].filter(Boolean).join(" ") || "—"}
              </td>
              <td>{u.email}</td>
              <td>{u.signupMethod}</td>
              <td>{u.isEmailVerified ? "Yes" : "No"}</td>
              <td>{u.createdAt ? new Date(u.createdAt).toLocaleString() : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(() => loadStoredUser());
  const [authView, setAuthView] = useState("signin");
  const [activePage, setActivePage] = useState("dashboard");

  const isAuthenticated = Boolean(user);

  function handleAuthSuccess(nextUser) {
    setUser(nextUser);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextUser));
  }

  function handleNavigate(id) {
    if (id === "logout") {
      setUser(null);
      localStorage.removeItem(AUTH_STORAGE_KEY);
      setAuthView("signin");
      return;
    }
    setActivePage(id);
  }

  if (!isAuthenticated) {
    if (authView === "signin") {
      return (
        <SignInPage
          onSignUp={() => setAuthView("signup")}
          onSignIn={handleAuthSuccess}
        />
      );
    }

    return (
      <SignUpPage
        onSignIn={() => setAuthView("signin")}
        onSignUp={handleAuthSuccess}
      />
    );
  }

  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
      />
      <div className="app-body">
        <TopBar
          profileName={profileNameFromUser(user)}
          profileEmail={user?.email || ""}
          profileImageSrc={`${process.env.PUBLIC_URL}/profile.png`}
        />
        <main className="app-main">
          {activePage === "upload" ? (
            <UploadPage />
            ) : activePage === "add" ? (
            <AddRecordsPage user={user} />
          ) : activePage === "analytics" ? (
            <BloodSugarAnalyticsPage />
          ) : (
            <>
              <h1>{activePage === "dashboard" ? "Dashboard" : activePage}</h1>
              <p>Users loaded from MySQL via Flask (<code>GET /api/users</code>).</p>
              <DashboardUsers />
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
