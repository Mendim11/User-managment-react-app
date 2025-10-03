
import React, { useEffect, useState, useMemo } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link,
  useParams,
  useNavigate,
} from "react-router-dom";
import "./App.css"; 

let nextLocalId = -1;

function useUsers() {
  const [users, setUsers] = useState(() => {
    try {
      const raw = localStorage.getItem("users_v1");
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  });

  const [loading, setLoading] = useState(users.length === 0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (users.length === 0) {
      setLoading(true);
      fetch("https://jsonplaceholder.typicode.com/users")
        .then((r) => {
          if (!r.ok) throw new Error("Network response not ok");
          return r.json();
        })
        .then((data) => {
          setUsers(data);
          setLoading(false);
        })
        .catch((err) => {
          setError(err.message || "Failed to load users");
          setLoading(false);
        });
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("users_v1", JSON.stringify(users));
    } catch (e) {}
  }, [users]);

  const addUser = (user) => {
    const toInsert = { ...user, id: nextLocalId-- };
    setUsers((prev) => [toInsert, ...prev]);
    return toInsert;
  };

  const updateUser = (id, updates) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...updates } : u))
    );
  };

  const deleteUser = (id) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  return { users, loading, error, addUser, updateUser, deleteUser, setUsers };
}

function App() {
  return (
    <Router>
      <div className="app-container">
        <header className="header">
          <h1 className="app-title">Users Managment App</h1>
          <p className="subtitle">
            Fetch, search, add and view user details
          </p>
          <nav className="nav">
            <Link to="/" className="nav-link">Users</Link>
            <Link to="/add" className="nav-link">Add User</Link>
          </nav>
        </header>

        <main className="main">
          <Routes>
            <Route path="/" element={<UsersPage />} />
            <Route path="/users/:id" element={<UserDetailsPage />} />
            <Route path="/add" element={<AddUserPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <footer className="footer">
          Built a demo user managment react app. Shows components, state, routing and forms.
        </footer>
      </div>
    </Router>
  );
}

function UsersPage() {
  const { users, loading, error } = useUsers();
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState("asc");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = users.slice();
    if (q) {
      list = list.filter((u) => {
        const name = (u.name || "").toString().toLowerCase();
        const email = (u.email || "").toString().toLowerCase();
        return name.includes(q) || email.includes(q);
      });
    }
    if (sortKey) {
      list.sort((a, b) => {
        const av =
          (sortKey === "company" ? a.company?.name || "" : a[sortKey] || "")
            .toString()
            .toLowerCase();
        const bv =
          (sortKey === "company" ? b.company?.name || "" : b[sortKey] || "")
            .toString()
            .toLowerCase();
        if (av < bv) return sortDir === "asc" ? -1 : 1;
        if (av > bv) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
    }
    return list;
  }, [users, query, sortKey, sortDir]);

  const toggleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  return (
    <section>
      <div className="toolbar">
        <div className="search-add">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or email"
            className="input"
          />
          <Link to="/add" className="btn btn-primary">Add User</Link>
        </div>
        <div className="sorting">
          <span>Sort:</span>
          <button className="btn" onClick={() => toggleSort("name")}>
            Name {sortKey === "name" ? (sortDir === "asc" ? "↑" : "↓") : ""}
          </button>
          <button className="btn" onClick={() => toggleSort("email")}>
            Email {sortKey === "email" ? (sortDir === "asc" ? "↑" : "↓") : ""}
          </button>
          <button className="btn" onClick={() => toggleSort("company")}>
            Company {sortKey === "company" ? (sortDir === "asc" ? "↑" : "↓") : ""}
          </button>
        </div>
      </div>

      <div className="user-list">
        {loading && <div className="loading">Loading users…</div>}
        {error && <div className="error">Error: {error}</div>}
        {!loading && !error && (
          <>
            {filtered.length > 0 ? (
              filtered.map((u) => <UserCard key={u.id} user={u} />)
            ) : (
              <div className="empty">No users found</div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function UserCard({ user }) {
  return (
    <article className="user-card">
      <h3>
        <Link to={`/users/${encodeURIComponent(user.id)}`} className="user-name">
          {user.name}
        </Link>
      </h3>
      <p className="user-email">{user.email}</p>
      <p className="user-company">{user.company?.name || "—"}</p>
      <div className="user-id">ID: {user.id}</div>
    </article>
  );
}

function UserDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { users, deleteUser, updateUser } = useUsers();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", email: "" });

  const user = users.find((u) => String(u.id) === String(id));

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || "", email: user.email || "" });
    }
  }, [user]);

  if (!user) {
    return (
      <div className="details">
        <p>User not found.</p>
        <button onClick={() => navigate(-1)} className="btn">Go back</button>
      </div>
    );
  }

  const handleDelete = () => {
    if (window.confirm("Delete this user locally?")) {
      deleteUser(user.id);
      navigate("/");
    }
  };

  const save = () => {
    if (!form.name.trim() || !form.email.trim()) {
      alert("Name and email required");
      return;
    }
    updateUser(user.id, { name: form.name.trim(), email: form.email.trim() });
    setEditing(false);
  };

  return (
    <div className="details">
      <div className="details-header">
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
        <div className="details-actions">
          {!editing && (
            <button onClick={() => setEditing(true)} className="btn">Edit</button>
          )}
          <button onClick={handleDelete} className="btn btn-danger">Delete</button>
        </div>
      </div>

      {editing ? (
        <div className="edit-form">
          <label>
            Name
            <input
              className="input"
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
            />
          </label>
          <label>
            Email
            <input
              className="input"
              value={form.email}
              onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
            />
          </label>
          <div className="form-actions">
            <button onClick={save} className="btn btn-primary">Save</button>
            <button onClick={() => setEditing(false)} className="btn">Cancel</button>
          </div>
        </div>
      ) : (
        <div className="details-info">
          <div>
            <h4>Address</h4>
            <p>{user.address?.street || "—"} {user.address?.suite || ""}</p>
            <p>{user.address?.city || "—"} {user.address?.zipcode || ""}</p>
          </div>
          <div>
            <h4>Contact</h4>
            <p>Phone: {user.phone || "—"}</p>
            <p>Website: {user.website || "—"}</p>
          </div>
        </div>
      )}
      <button onClick={() => navigate(-1)} className="btn">Back</button>
    </div>
  );
}

function AddUserPage() {
  const { addUser } = useUsers();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    website: "",
    company: "",
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.email.trim()) e.email = "Email is required";
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email))
      e.email = "Invalid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    const newUser = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || undefined,
      website: form.website.trim() || undefined,
      company: form.company ? { name: form.company.trim() } : undefined,
      address: { street: "", suite: "", city: "", zipcode: "" },
    };
    const created = addUser(newUser);
    navigate(`/users/${encodeURIComponent(created.id)}`);
  };

  return (
    <div className="add-user">
      <h2>Add user (local only)</h2>
      <form onSubmit={onSubmit} className="form">
        <label>
          Name *
          <input
            value={form.name}
            onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
            className="input"
          />
          {errors.name && <span className="error">{errors.name}</span>}
        </label>
        <label>
          Email *
          <input
            value={form.email}
            onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
            className="input"
          />
          {errors.email && <span className="error">{errors.email}</span>}
        </label>
        <label>
          Phone
          <input
            value={form.phone}
            onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
            className="input"
          />
        </label>
        <label>
          Website
          <input
            value={form.website}
            onChange={(e) => setForm((s) => ({ ...s, website: e.target.value }))}
            className="input"
          />
        </label>
        <label>
          Company
          <input
            value={form.company}
            onChange={(e) => setForm((s) => ({ ...s, company: e.target.value }))}
            className="input"
          />
        </label>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">Create (local)</button>
          <button type="button" onClick={() => navigate(-1)} className="btn">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

function NotFound() {
  return (
    <div className="not-found">
      <h2>Page not found</h2>
      <p>
        Try returning to the{" "}
        <Link to="/" className="link">users list</Link>.
      </p>
    </div>
  );
}

export default App;
