import { useEffect, useState } from "react";

import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Plus,
  Search,
  Bell,
  CalendarDays,
  Clock3,
  CircleCheck,
  AlertCircle,
  X,
  ArrowUpRight,
  Pencil,
  Trash2,
  RefreshCw,
  LogOut,
  Columns3,
  Settings,
  ChevronRight,
  TrendingUp,
  CheckCircle2,
  CirclePlus,
  Activity,
} from "lucide-react";

import {
  getProjects,
  getTasks,
  createProject,
  createTask,
  updateProject,
  deleteProject,
  updateTask,
  deleteTask,
  getAdminUsers,
  updateAdminUserRole,
} from "./services/api";

import Kanban from "./Kanban";
import activityIllustration from "./assets/activity-illustration.png";
import Auth from "./Auth";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import "./App.css";

const NOTIFICATIONS_STORAGE_KEY = "devtrack_notifications";

const emptyProject = {
  name: "",
  description: "",
  status: "IN_PROGRESS",
  startDate: "",
  endDate: "",
};

const emptyTask = {
  title: "",
  description: "",
  status: "TODO",
  priority: "MEDIUM",
  dueDate: "",
  projectId: "",
};

function clearSavedSession() {
  try {
    localStorage.removeItem("devtrack_user");
    localStorage.removeItem("devtrack_token");
  } catch {
    // Ignore storage access errors
  }
}

function getSavedNotifications() {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    clearSavedSession();
  }, []);

  const [activePage, setActivePage] = useState("Dashboard");
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("project");
  const [editingItem, setEditingItem] = useState(null);

  const [projectForm, setProjectForm] = useState(emptyProject);
  const [taskForm, setTaskForm] = useState(emptyTask);

  const [searchTerm, setSearchTerm] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("ALL");
  const [taskPriorityFilter, setTaskPriorityFilter] = useState("ALL");
  const [adminUsers, setAdminUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState(null);

  // NOTIFICATIONS STATE
  const [notifications, setNotifications] = useState(getSavedNotifications);
  const [showNotifications, setShowNotifications] = useState(false);

  const isAdmin = user?.role === "ADMIN";
  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    try {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
    } catch {
      // Ignore storage quota errors
    }
  }, [notifications]);

  const addNotification = (title, detail) => {
    const newItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      detail,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      unread: true,
    };
    setNotifications((prev) => [newItem, ...prev.slice(0, 19)]);
  };

  const handleToggleNotifications = () => {
    setShowNotifications((prev) => {
      const next = !prev;
      if (next) {
        setNotifications((items) =>
          items.map((item) => ({ ...item, unread: false }))
        );
      }
      return next;
    });
  };

  const handleClearNotifications = () => {
    setNotifications([]);
  };

  // ADMIN USER MANAGEMENT
  const loadAdminUsers = async () => {
    if (!isAdmin) return;
    try {
      setUsersLoading(true);
      setUsersError("");
      const response = await getAdminUsers();
      setAdminUsers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Load users error:", err);
      setUsersError(err.response?.data?.message || "Unable to load workspace users.");
      toast.error("Unable to load users");
    } finally {
      setUsersLoading(false);
    }
  };

  const handleUserRoleChange = async (targetUser) => {
    if (
      !isAdmin ||
      targetUser.email === user.email ||
      (user.id && String(targetUser.id) === String(user.id))
    ) {
      return;
    }
    const nextRole = targetUser.role === "ADMIN" ? "EMPLOYEE" : "ADMIN";
    const confirmed = window.confirm(
      `Change ${targetUser.name}'s role to ${nextRole}?`
    );
    if (!confirmed) return;

    try {
      setUpdatingUserId(targetUser.id);
      await updateAdminUserRole(targetUser.id, nextRole);
      toast.success(`${targetUser.name} is now ${nextRole}`);
      addNotification(
        "User role updated",
        `${targetUser.name} is now ${nextRole}`
      );
      await loadAdminUsers();
    } catch (err) {
      console.error("Update user role error:", err);
      toast.error(err.response?.data?.message || "Unable to update user role");
    } finally {
      setUpdatingUserId(null);
    }
  };

  // LOAD PROJECTS AND TASKS
  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [projectResponse, taskResponse] = await Promise.all([
        getProjects(),
        getTasks(),
      ]);

      setProjects(
        Array.isArray(projectResponse.data)
          ? projectResponse.data
          : []
      );

      setTasks(
        Array.isArray(taskResponse.data)
          ? taskResponse.data
          : []
      );
    } catch (err) {
      console.error("Loading error:", err);

      if (err.response?.status === 401) {
        handleLogout();
        return;
      }

      setError(
        "Could not connect to the backend. Make sure Spring Boot and MySQL are running."
      );
    } finally {
      setLoading(false);
    }
  };

  // LOAD DATA AFTER LOGIN
  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setProjects([]);
      setTasks([]);
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === "ADMIN" && activePage === "Settings") {
      loadAdminUsers();
    }
  }, [activePage, user]);

  // LOGOUT
  const handleLogout = () => {
    clearSavedSession();

    setUser(null);
    setProjects([]);
    setTasks([]);
    setActivePage("Dashboard");
    setError("");
    setShowModal(false);
    setShowNotifications(false);
  };

  // OPEN CREATE FORM
  const openModal = (type) => {
    if (!isAdmin) return;

    setEditingItem(null);
    setModalType(type);
    setError("");

    if (type === "project") {
      setProjectForm({ ...emptyProject });
    } else {
      setTaskForm({ ...emptyTask });
    }

    setShowModal(true);
  };

  // CLOSE MODAL
  const closeModal = () => {
    setShowModal(false);
    setEditingItem(null);
    setProjectForm({ ...emptyProject });
    setTaskForm({ ...emptyTask });
  };

  // EDIT PROJECT
  const handleEditProject = (project) => {
    if (!isAdmin) return;

    setEditingItem(project);
    setModalType("project");

    setProjectForm({
      name: project.name || "",
      description: project.description || "",
      status: project.status || "IN_PROGRESS",
      startDate: project.startDate || "",
      endDate: project.endDate || "",
    });

    setError("");
    setShowModal(true);
  };

  // EDIT TASK
  const handleEditTask = (task) => {
    if (!isAdmin) return;

    setEditingItem(task);
    setModalType("task");

    setTaskForm({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "TODO",
      priority: task.priority || "MEDIUM",
      dueDate: task.dueDate || "",
      projectId: String(
        task.project?.id || task.projectId || ""
      ),
    });

    setError("");
    setShowModal(true);
  };

  // DELETE PROJECT
  const handleDeleteProject = async (id) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteProject(id);
      toast.success("Project deleted successfully");
      await loadData();
    } catch (err) {
      console.error("Delete project error:", err);

      setError("Unable to delete this project. It may contain tasks. Delete its tasks first.");
      toast.error("Unable to delete project");
    }
  };

  // DELETE TASK
  const handleDeleteTask = async (id) => {
    if (!isAdmin) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {
      setError("");
      await deleteTask(id);
      toast.success("Task deleted successfully");
      await loadData();
    } catch (err) {
      console.error("Delete task error:", err);
      setError("Unable to delete task. Please try again.");
      toast.error("Unable to delete task");
    }
  };

  // CREATE OR UPDATE PROJECT
  const handleProjectSubmit = async (e) => {
    e.preventDefault();

    if (!isAdmin) return;

    try {
      setError("");

      if (editingItem) {
        await updateProject(editingItem.id, projectForm);
        toast.success("Project updated successfully");
      } else {
        await createProject(projectForm);
        toast.success("Project created successfully");
        addNotification(
          "New project created",
          `Project “${projectForm.name}” was added`
        );
      }

      closeModal();
      await loadData();
    } catch (err) {
      console.error("Save project error:", err);

      setError("Unable to save project. Please check the details and try again.");
      toast.error("Unable to save project");
    }
  };

  // CREATE OR UPDATE TASK
  const handleTaskSubmit = async (e) => {
    e.preventDefault();

    if (!isAdmin) return;

    try {
      setError("");

      const { projectId, ...taskData } = taskForm;

      if (editingItem) {
        await updateTask(editingItem.id, taskData);
        toast.success("Task updated successfully");
      } else {
        if (!projectId) {
          setError("Please select a project for this task.");
          toast.error("Please select a project for this task");
          return;
        }

        await createTask(projectId, taskData);
        toast.success("Task created successfully");
        addNotification(
          "New task added",
          `Task “${taskData.title}” was created`
        );
      }

      closeModal();
      await loadData();
    } catch (err) {
      console.error("Save task error:", err);

      setError("Unable to save task. Please check the details and try again.");
      toast.error("Unable to save task");
    }
  };

  // KANBAN TASK STATUS UPDATE
  const handleTaskStatusChange = async (task, newStatus) => {
    if (!isAdmin) return;

    try {
      setError("");

      await updateTask(task.id, {
        title: task.title,
        description: task.description || "",
        status: newStatus,
        priority: task.priority,
        dueDate: task.dueDate || null,
      });
      toast.success("Task status updated");
      await loadData();
    } catch (err) {
      console.error("Task status update error:", err);

      setError("Unable to update task status. Please try again.");
      toast.error("Unable to update task status");

      throw err;
    }
  };

  // TASK STATISTICS
  const completedTasks = tasks.filter(
    (task) =>
      task.status === "COMPLETED" ||
      task.status === "DONE"
  ).length;

  const pendingTasks = tasks.length - completedTasks;

  const inProgressTasks = tasks.filter(
    (task) => task.status === "IN_PROGRESS"
  ).length;

  const completionPercentage = tasks.length
    ? Math.round(
        (completedTasks / tasks.length) * 100
      )
    : 0;

  // TASK FILTERS
  const filteredTasks = tasks.filter((task) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (task.title || "").toLowerCase().includes(search) ||
      (task.description || "").toLowerCase().includes(search) ||
      (task.project?.name || "").toLowerCase().includes(search);

    const matchesStatus =
      taskStatusFilter === "ALL" ||
      task.status === taskStatusFilter;

    const matchesPriority =
      taskPriorityFilter === "ALL" ||
      task.priority === taskPriorityFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesPriority
    );
  });

  // STATUS CSS CLASS
  const getStatusClass = (status) => {
    if (
      status === "COMPLETED" ||
      status === "DONE"
    ) {
      return "completed";
    }

    if (status === "IN_PROGRESS") {
      return "in-progress";
    }

    return "todo";
  };

  // SIDEBAR NAVIGATION
  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Projects", icon: FolderKanban },
    { name: "Tasks", icon: CheckSquare },
    { name: "Kanban", icon: Columns3 },
    { name: "Settings", icon: Settings },
  ];

  // SHOW LOGIN SCREEN WHEN LOGGED OUT
  if (!user) {
    return <Auth onLogin={setUser} />;
  }

  return (
    <div className="app">
      <ToastContainer position="top-right" autoClose={2800} newestOnTop theme="dark" />

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">D</div>
          <span>DevTrack</span>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
              type="button"
            >
              <item.icon size={19} />
              <span>{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>

            <div className="profile-details">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>
          </div>

          <button
            className="nav-item"
            onClick={handleLogout}
            type="button"
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main">
        {/* TOPBAR */}
        <header className="topbar">
          <div className="topbar-spacer" aria-hidden="true" />

          <div className="top-actions">
            <div className="search-box">
              <Search size={17} />

              <input
                placeholder="Search projects, tasks..."
                value={searchTerm}
                onChange={(e) =>
                  setSearchTerm(e.target.value)
                }
              />
            </div>

            <div className="notification-wrapper">
              <button
                className="icon-button notification-button"
                type="button"
                onClick={handleToggleNotifications}
                aria-label="Notifications"
              >
                <Bell size={19} />
                {unreadCount > 0 && (
                  <span
                    className="notification-badge"
                    aria-label={`${unreadCount} new notifications`}
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="notification-popover">
                  <div className="notification-header">
                    <div>
                      <strong>Notifications</strong>
                      <small>Workspace updates</small>
                    </div>
                    {notifications.length > 0 && (
                      <button
                        type="button"
                        className="notification-clear"
                        onClick={handleClearNotifications}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="notification-empty">
                      No notifications yet.
                    </div>
                  ) : (
                    <div className="notification-list">
                      {notifications.map((item) => (
                        <div
                          key={item.id}
                          className={`notification-item ${item.unread ? "is-unread" : ""}`}
                        >
                          <span className="notification-dot" />
                          <div className="notification-body">
                            <strong>{item.title}</strong>
                            <small>{item.detail}</small>
                            <span className="notification-time">{item.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="avatar top-avatar">
              {user.name?.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <section className="content">
          <div className={`page-heading ${activePage === "Dashboard" ? "dashboard-page-heading" : ""}`}>
            <div>
              <p className="eyebrow">
                {isAdmin
                  ? "ADMIN WORKSPACE"
                  : "EMPLOYEE WORKSPACE"}
              </p>

              <h1>{activePage}</h1>

              {activePage === "Dashboard" && (
                <p className="subtitle">
                  Welcome back, {user.name}! Here's what's happening with your
                  workspace.
                </p>
              )}
            </div>

            <div className="heading-actions">
              <button
                className="secondary-button"
                onClick={loadData}
                type="button"
              >
                <RefreshCw size={16} />
                Refresh
              </button>

              {isAdmin &&
                ["Projects", "Tasks"].includes(activePage) && (
                  <button
                    className="primary-button"
                    onClick={() =>
                      openModal(
                        activePage === "Tasks"
                          ? "task"
                          : "project"
                      )
                    }
                    type="button"
                  >
                    <Plus size={18} />
                    {activePage === "Tasks"
                      ? "New Task"
                      : "New Project"}
                  </button>
                )}
            </div>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="error-message">
              <AlertCircle size={18} />
              {error}
            </div>
          )}

          {loading ? (
            <div className="loading">
              Loading your workspace...
            </div>
          ) : (
            <>
              {/* DASHBOARD */}
              {activePage === "Dashboard" && (
                <div className="dashboard-page">
                  <div className="welcome-heading">
                    <div>
                      <h1>Welcome back, {user.name?.split(" ")[0]}! <span>👋</span></h1>
                      <p>Here's what's happening with your workspace today.</p>
                    </div>
                  </div>

                  <div className="stats-grid">
                    <StatCard title="Total Projects" value={projects.length} icon={FolderKanban} color="purple" trend="Workspace total" />
                    <StatCard title="Total Tasks" value={tasks.length} icon={CheckSquare} color="blue" trend="Across all projects" />
                    <StatCard title="Completed Tasks" value={completedTasks} icon={CircleCheck} color="green" trend={`${completionPercentage}% completion`} />
                    <StatCard title="Pending Tasks" value={pendingTasks} icon={Clock3} color="orange" trend={`${inProgressTasks} in progress`} />
                  </div>

                  <div className="dashboard-middle-grid">
                    <div className="panel progress-panel">
                      <div className="panel-heading">
                        <div><h2>Task Progress</h2><p>Your task completion rate</p></div>
                        <span className="period-pill">All time <ChevronRight size={14} /></span>
                      </div>
                      <div className="progress-content">
                        <div className="donut-chart" style={{ "--progress": `${completionPercentage}%` }}>
                          <div className="donut-inner"><strong>{completionPercentage}%</strong></div>
                        </div>
                        <div className="progress-breakdown">
                          <div><i className="legend-dot completed-dot"/><span>Completed</span><strong>{completedTasks}</strong></div>
                          <div><i className="legend-dot progress-dot"/><span>In Progress</span><strong>{inProgressTasks}</strong></div>
                          <div><i className="legend-dot pending-dot"/><span>Pending</span><strong>{pendingTasks - inProgressTasks}</strong></div>
                          <div className="encouragement"><TrendingUp size={18}/><span><b>{completionPercentage >= 70 ? "Great progress!" : "Keep moving forward!"}</b><small>Your workspace progress updates with your tasks.</small></span></div>
                        </div>
                      </div>
                    </div>

                    <div className="panel activity-panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Recent Activity</h2>
                          <p>Latest updates from your workspace</p>
                        </div>
                        <Activity size={19} className="activity-heading-icon" />
                      </div>

                      <div className="activity-content">
                        <div className="activity-list">
                          {[
                            ...tasks.slice(-4).reverse().map((task) => ({
                              key: `task-${task.id}`,
                              icon: CheckCircle2,
                              title: `Task “${task.title}”`,
                              detail: `Status: ${(task.status || "TODO").replaceAll("_", " ")}`,
                              tone: "green",
                            })),
                            ...projects.slice(-4).reverse().map((project) => ({
                              key: `project-${project.id}`,
                              icon: CirclePlus,
                              title: `Project “${project.name}”`,
                              detail: project.status
                                ? `Status: ${project.status.replaceAll("_", " ")}`
                                : "In your workspace",
                              tone: "blue",
                            })),
                          ]
                            .slice(0, 4)
                            .map((item) => {
                              const Icon = item.icon;
                              return (
                                <div className="activity-item" key={item.key}>
                                  <span className={`activity-icon ${item.tone}`}>
                                    <Icon size={17} />
                                  </span>
                                  <div>
                                    <strong>{item.title}</strong>
                                    <small>{item.detail}</small>
                                  </div>
                                </div>
                              );
                            })}

                          {tasks.length === 0 && projects.length === 0 && (
                            <EmptyState message="Your workspace activity will appear here." />
                          )}
                        </div>

                        <div className="activity-illustration-wrap">
                          <img
                            src={activityIllustration}
                            alt="Checklist with completed tasks illustration"
                            className="activity-illustration"
                          />
                        </div>
                      </div>

                      <div className="activity-footer">
                        Activity is based on your current workspace records.
                      </div>
                    </div>
                  </div>

                  <div className="dashboard-bottom-grid">
                    <div className="panel dashboard-list-panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Recent Projects</h2>
                          <p>Your latest workspace projects</p>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => setActivePage("Projects")}
                          type="button"
                        >
                          View all <ArrowUpRight size={15} />
                        </button>
                      </div>

                      {projects.length === 0 ? (
                        <EmptyState message="No projects yet. Create your first project!" />
                      ) : (
                        <div className="projects-scroll-wrap">
                          {projects
                            .slice(-4)
                            .reverse()
                            .map((project, index) => (
                              <div className="dashboard-project-row" key={project.id}>
                                <span className={`project-mini-icon tone-${index % 4}`}>
                                  <FolderKanban size={17} />
                                </span>
                                <div className="dashboard-row-main">
                                  <strong>{project.name}</strong>
                                  <small>
                                    {project.description || "No description provided"}
                                  </small>
                                </div>
                                <span className={`status ${getStatusClass(project.status)}`}>
                                  {project.status?.replaceAll("_", " ")}
                                </span>
                                <span className="row-date">{project.endDate || "—"}</span>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>

                    <div className="panel dashboard-list-panel">
                      <div className="panel-heading">
                        <div>
                          <h2>Recent Tasks</h2>
                          <p>Keep track of your latest tasks</p>
                        </div>
                        <button
                          className="text-button"
                          onClick={() => setActivePage("Tasks")}
                          type="button"
                        >
                          View all <ArrowUpRight size={15} />
                        </button>
                      </div>

                      {tasks.length === 0 ? (
                        <EmptyState message="No tasks yet. Create your first task!" />
                      ) : (
                        tasks
                          .slice(-4)
                          .reverse()
                          .map((task) => (
                            <div className="dashboard-task-row" key={task.id}>
                              <span
                                className={`task-check ${
                                  task.status === "COMPLETED" || task.status === "DONE"
                                    ? "is-done"
                                    : ""
                                }`}
                              >
                                {(task.status === "COMPLETED" || task.status === "DONE") && (
                                  <CheckSquare size={14} />
                                )}
                              </span>
                              <div className="dashboard-row-main">
                                <strong>{task.title}</strong>
                                <small>{task.project?.name || "Workspace task"}</small>
                              </div>
                              <span className={`priority ${task.priority?.toLowerCase()}`}>
                                {task.priority || "MEDIUM"}
                              </span>
                              <span className="row-date">{task.dueDate || "—"}</span>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activePage === "Settings" && (
                <div className="settings-page">
                  <div className="panel settings-placeholder">
                    <div className="settings-page-heading">
                      <div>
                        <h2>{isAdmin ? "User Management" : "Account Settings"}</h2>
                        <p>{isAdmin ? "View workspace members and manage their access roles." : "Your DevTrack account details."}</p>
                      </div>
                      {isAdmin && (
                        <button className="secondary-button" onClick={loadAdminUsers} type="button">
                          <RefreshCw size={16} /> Refresh users
                        </button>
                      )}
                    </div>

                    <div className="settings-user">
                      <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
                      <div><strong>{user.name}</strong><small>{user.email} · {user.role}</small></div>
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="panel users-panel">
                      <div className="users-panel-heading">
                        <div><h2>Workspace users</h2><p>{adminUsers.length} registered member{adminUsers.length === 1 ? "" : "s"}</p></div>
                        <span className="users-count">{adminUsers.length} users</span>
                      </div>

                      {usersError && <div className="error-message">{usersError}</div>}
                      {usersLoading ? (
                        <div className="loading">Loading users...</div>
                      ) : adminUsers.length === 0 ? (
                        <EmptyState message="No users found." />
                      ) : (
                        <div className="users-table-wrap">
                          <table className="users-table">
                            <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th>Access</th></tr></thead>
                            <tbody>
                              {adminUsers.map((member) => {
                                const isCurrentUser = member.email === user.email || (user.id && String(member.id) === String(user.id));
                                return (
                                  <tr key={member.id}>
                                    <td><div className="user-cell"><span className="user-avatar">{member.name?.charAt(0)?.toUpperCase() || "U"}</span><strong>{member.name}</strong>{isCurrentUser && <small>You</small>}</div></td>
                                    <td>{member.email}</td>
                                    <td><span className={`role-pill ${member.role === "ADMIN" ? "admin" : "employee"}`}>{member.role}</span></td>
                                    <td>{member.createdAt ? new Date(member.createdAt).toLocaleDateString() : "—"}</td>
                                    <td>
                                      <button
                                        className={`role-action ${member.role === "ADMIN" ? "make-employee" : "make-admin"}`}
                                        type="button"
                                        disabled={isCurrentUser || updatingUserId === member.id}
                                        onClick={() => handleUserRoleChange(member)}
                                        title={isCurrentUser ? "You cannot change your own role" : ""}
                                      >
                                        {updatingUserId === member.id ? "Updating..." : member.role === "ADMIN" ? "Make Employee" : "Make Admin"}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                      <p className="users-note">For safety, you cannot change your own role. The system also prevents removing the last administrator.</p>
                    </div>
                  )}
                </div>
              )}

              {/* PROJECTS PAGE */}
              {activePage === "Projects" && (
                <div className="panel tasks-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>All Projects</h2>
                      <p>
                        {isAdmin
                          ? "Manage your projects in one place"
                          : "View projects in your workspace"}
                      </p>
                    </div>
                  </div>

                  {projects.length === 0 ? (
                    <EmptyState message="No projects found." />
                  ) : (
                    <div className="project-grid">
                      {projects.map((project) => (
                        <div
                          className="project-card"
                          key={project.id}
                        >
                          <div className="project-card-icon">
                            <FolderKanban size={22} />
                          </div>

                          <span
                            className={`status ${getStatusClass(
                              project.status
                            )}`}
                          >
                            {project.status?.replace("_", " ")}
                          </span>

                          <h3>{project.name}</h3>

                          <p>
                            {project.description ||
                              "No description provided."}
                          </p>

                          <div className="project-date">
                            <CalendarDays size={15} />
                            {project.startDate || "No start date"}
                          </div>

                          {isAdmin && (
                            <div className="card-actions">
                              <button
                                className="secondary-button"
                                onClick={() =>
                                  handleEditProject(project)
                                }
                                type="button"
                              >
                                <Pencil size={15} /> Edit
                              </button>

                              <button
                                className="secondary-button"
                                onClick={() =>
                                  handleDeleteProject(project.id)
                                }
                                type="button"
                              >
                                <Trash2 size={15} /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TASKS PAGE */}
              {activePage === "Tasks" && (
                <div className="panel tasks-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>All Tasks</h2>
                      <p>
                        {isAdmin
                          ? "Manage and track your tasks"
                          : "View and track workspace tasks"}
                      </p>
                    </div>
                  </div>

                  <div className="task-filters">
                    <input
                      type="text"
                      placeholder="Search projects, tasks..."
                      value={searchTerm}
                      onChange={(e) =>
                        setSearchTerm(e.target.value)
                      }
                    />

                    <select
                      value={taskStatusFilter}
                      onChange={(e) =>
                        setTaskStatusFilter(e.target.value)
                      }
                    >
                      <option value="ALL">All Statuses</option>
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">
                        In Progress
                      </option>
                      <option value="COMPLETED">
                        Completed
                      </option>
                    </select>

                    <select
                      value={taskPriorityFilter}
                      onChange={(e) =>
                        setTaskPriorityFilter(e.target.value)
                      }
                    >
                      <option value="ALL">All Priorities</option>
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>

                  <TaskTable
                    tasks={filteredTasks}
                    getStatusClass={getStatusClass}
                    isAdmin={isAdmin}
                    onEdit={handleEditTask}
                    onDelete={handleDeleteTask}
                  />
                </div>
              )}

              {/* KANBAN PAGE */}
              {activePage === "Kanban" && (
                <div className="panel tasks-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Kanban Board</h2>
                      <p>
                        {isAdmin
                          ? "Drag and drop tasks to update their progress."
                          : "View task progress across your workspace."}
                      </p>
                    </div>
                  </div>

                  <Kanban
                    tasks={filteredTasks}
                    isAdmin={isAdmin}
                    onStatusChange={handleTaskStatusChange}
                  />
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* CREATE / EDIT MODAL - ADMIN ONLY */}
      {showModal && isAdmin && (
        <div
          className="modal-overlay"
          onClick={closeModal}
        >
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>
                  {editingItem
                    ? `Edit ${
                        modalType === "project"
                          ? "Project"
                          : "Task"
                      }`
                    : `Create ${
                        modalType === "project"
                          ? "Project"
                          : "Task"
                      }`}
                </h2>

                <p>Fill in the details below.</p>
              </div>

              <button
                className="icon-button"
                onClick={closeModal}
                type="button"
              >
                <X size={20} />
              </button>
            </div>

            {/* PROJECT FORM */}
            {modalType === "project" ? (
              <form onSubmit={handleProjectSubmit}>
                <label>Project Name</label>

                <input
                  required
                  value={projectForm.name}
                  onChange={(e) =>
                    setProjectForm({
                      ...projectForm,
                      name: e.target.value,
                    })
                  }
                  placeholder="Enter project name"
                />

                <label>Description</label>

                <textarea
                  value={projectForm.description}
                  onChange={(e) =>
                    setProjectForm({
                      ...projectForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe your project"
                />

                <label>Status</label>

                <select
                  value={projectForm.status}
                  onChange={(e) =>
                    setProjectForm({
                      ...projectForm,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="PLANNING">Planning</option>
                  <option value="IN_PROGRESS">
                    In Progress
                  </option>
                  <option value="COMPLETED">Completed</option>
                </select>

                <div className="form-row">
                  <div>
                    <label>Start Date</label>

                    <input
                      type="date"
                      value={projectForm.startDate}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          startDate: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label>End Date</label>

                    <input
                      type="date"
                      value={projectForm.endDate}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          endDate: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <button
                  className="primary-button submit-button"
                  type="submit"
                >
                  {editingItem
                    ? "Update Project"
                    : "Create Project"}
                </button>
              </form>
            ) : (
              /* TASK FORM */
              <form onSubmit={handleTaskSubmit}>
                <label>Task Title</label>

                <input
                  required
                  value={taskForm.title}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      title: e.target.value,
                    })
                  }
                  placeholder="Enter task title"
                />

                <label>Description</label>

                <textarea
                  value={taskForm.description}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe the task"
                />

                <label>Project</label>

                <select
                  required
                  value={taskForm.projectId}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      projectId: e.target.value,
                    })
                  }
                  disabled={Boolean(editingItem)}
                >
                  <option value="">Select a project</option>

                  {projects.map((project) => (
                    <option
                      key={project.id}
                      value={project.id}
                    >
                      {project.name}
                    </option>
                  ))}
                </select>

                <div className="form-row">
                  <div>
                    <label>Status</label>

                    <select
                      value={taskForm.status}
                      onChange={(e) =>
                        setTaskForm({
                          ...taskForm,
                          status: e.target.value,
                        })
                      }
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">
                        In Progress
                      </option>
                      <option value="COMPLETED">
                        Completed
                      </option>
                    </select>
                  </div>

                  <div>
                    <label>Priority</label>

                    <select
                      value={taskForm.priority}
                      onChange={(e) =>
                        setTaskForm({
                          ...taskForm,
                          priority: e.target.value,
                        })
                      }
                    >
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </select>
                  </div>
                </div>

                <label>Due Date</label>

                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) =>
                    setTaskForm({
                      ...taskForm,
                      dueDate: e.target.value,
                    })
                  }
                />

                <button
                  className="primary-button submit-button"
                  type="submit"
                  disabled={projects.length === 0}
                >
                  {editingItem
                    ? "Update Task"
                    : "Create Task"}
                </button>

                {projects.length === 0 && (
                  <p className="form-hint">
                    Create a project before adding a task.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// DASHBOARD STAT CARD
function StatCard({ title, value, icon: Icon, color, trend }) {
  return (
    <div className={`stat-card stat-${color}`}>
      <div className={`stat-icon ${color}`}><Icon size={22} /></div>
      <div className="stat-copy"><p>{title}</p><h2>{value}</h2><span className="stat-note">{trend || "Workspace overview"}</span></div>
      <div className="stat-sparkline" aria-hidden="true"><svg viewBox="0 0 150 54" preserveAspectRatio="none"><path d="M0 45 C18 42 22 24 40 29 S64 42 82 22 S110 31 125 12 S140 18 150 4"/><path className="spark-fill" d="M0 45 C18 42 22 24 40 29 S64 42 82 22 S110 31 125 12 S140 18 150 4 L150 54 L0 54Z"/></svg></div>
    </div>
  );
}

// EMPTY STATE
function EmptyState({ message }) {
  return (
    <div className="empty-state">
      {message}
    </div>
  );
}

// TASK TABLE
function TaskTable({
  tasks,
  getStatusClass,
  isAdmin,
  onEdit,
  onDelete,
}) {
  if (tasks.length === 0) {
    return (
      <EmptyState message="No tasks found. Create your first task!" />
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Project</th>
            <th>Priority</th>
            <th>Due Date</th>
            <th>Status</th>
            {isAdmin && <th>Actions</th>}
          </tr>
        </thead>

        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td>
                <strong>{task.title}</strong>
                <small>{task.description}</small>
              </td>

              <td>{task.project?.name || "—"}</td>

              <td>
                <span
                  className={`priority ${task.priority?.toLowerCase()}`}
                >
                  {task.priority || "—"}
                </span>
              </td>

              <td>{task.dueDate || "—"}</td>

              <td>
                <span
                  className={`status ${getStatusClass(task.status)}`}
                >
                  {task.status?.replace("_", " ")}
                </span>
              </td>

              {isAdmin && (
                <td>
                  <div className="card-actions">
                    <button
                      className="secondary-button"
                      onClick={() => onEdit(task)}
                      type="button"
                    >
                      <Pencil size={14} /> Edit
                    </button>

                    <button
                      className="secondary-button"
                      onClick={() => onDelete(task.id)}
                      type="button"
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;