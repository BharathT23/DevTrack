
import axios from "axios";

const api = axios.create({
  baseURL: "https://devtrack-ba0c8.containers.snapdeploy.app/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach JWT token to protected API requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("devtrack_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// AUTH APIs
export const registerUser = (user) =>
  api.post("/auth/register", user);

export const loginUser = (credentials) =>
  api.post("/auth/login", credentials);

// PROJECT APIs
export const getProjects = () => api.get("/projects");

export const getProjectById = (id) =>
  api.get(`/projects/${id}`);

export const createProject = (project) =>
  api.post("/projects", project);

export const updateProject = (id, project) =>
  api.put(`/projects/${id}`, project);

export const deleteProject = (id) =>
  api.delete(`/projects/${id}`);

// TASK APIs
export const getTasks = () => api.get("/tasks");

export const getTaskById = (id) =>
  api.get(`/tasks/${id}`);

export const getTasksByProject = (projectId) =>
  api.get(`/tasks/project/${projectId}`);

export const createTask = (projectId, task) =>
  api.post(`/tasks?projectId=${projectId}`, task);

export const updateTask = (id, task) =>
  api.put(`/tasks/${id}`, task);

export const deleteTask = (id) =>
  api.delete(`/tasks/${id}`);

export default api;

// ADMIN USER MANAGEMENT APIs
export const getAdminUsers = () => api.get("/admin/users");

export const updateAdminUserRole = (userId, role) =>
  api.put(`/admin/users/${userId}/role`, { role });
