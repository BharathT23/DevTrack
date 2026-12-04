import { useState } from "react";
import {
  FolderKanban,
  LockKeyhole,
  Mail,
  User,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";
import { loginUser, registerUser } from "./services/api";
import "./Auth.css";

function Auth({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setShowForgotHelp(false);
    setLoading(true);

    try {
      const response = isRegister
        ? await registerUser(form)
        : await loginUser({ email: form.email.trim(), password: form.password });

      const user = response.data;
      localStorage.setItem("devtrack_token", user.token);
      localStorage.setItem(
        "devtrack_user",
        JSON.stringify({ name: user.name, email: user.email, role: user.role })
      );

      onLogin({ name: user.name, email: user.email, role: user.role });
    } catch (err) {
      console.error("Authentication error:", err);
      const status = err.response?.status;
      const serverMessage =
        err.response?.data?.detail || err.response?.data?.message;

      if (!isRegister && (status === 401 || status === 403)) {
        setError("Incorrect email or password. Please try again.");
      } else if (isRegister && status === 409) {
        setError("This email is already registered. Please sign in instead.");
      } else if (!err.response) {
        setError("Unable to connect to DevTrack. Please check that the server is running.");
      } else {
        setError(serverMessage || "Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegister((current) => !current);
    setShowPassword(false);
    setShowForgotHelp(false);
    setError("");
    setForm({ name: "", email: "", password: "" });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo"><FolderKanban size={27} /></div>
          <h1>DevTrack</h1>
          <p>Project Management Workspace</p>
        </div>

        <div className="auth-heading">
          <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
          <p>{isRegister ? "Register as an employee to get started." : "Sign in to access your workspace."}</p>
        </div>

        {error && <div className="auth-error" role="alert">{error}</div>}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="auth-field">
              <label htmlFor="auth-name">Full Name</label>
              <div className="auth-input-wrap">
                <User size={19} aria-hidden="true" />
                <input id="auth-name" type="text" placeholder="Enter your name" value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="auth-email">Email Address</label>
            <div className="auth-input-wrap">
              <Mail size={19} aria-hidden="true" />
              <input id="auth-email" type="email" placeholder="Enter your email" autoComplete="email"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
          </div>

          <div className="auth-field">
            <div className="auth-label-row">
              <label htmlFor="auth-password">Password</label>
              {!isRegister && (
                <button className="auth-forgot" type="button" onClick={() => {
                  setShowForgotHelp((value) => !value);
                  setError("");
                }}>Forgot password?</button>
              )}
            </div>
            <div className="auth-input-wrap">
              <LockKeyhole size={19} aria-hidden="true" />
              <input id="auth-password" type={showPassword ? "text" : "password"}
                placeholder="Enter your password" autoComplete={isRegister ? "new-password" : "current-password"}
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                minLength={6} required />
              <button className="auth-password-toggle" type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {showForgotHelp && (
              <div className="auth-help" role="status">
                Email-based password recovery isn't enabled yet. Please contact your DevTrack administrator to reset your password.
              </div>
            )}
          </div>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
            {!loading && <ArrowRight size={19} />}
          </button>
        </form>

        <div className="auth-switch">
          {isRegister ? "Already have an account?" : "Don't have an account?"}
          <button type="button" onClick={switchMode}>{isRegister ? "Sign In" : "Register"}</button>
        </div>

        <p className="auth-footer">Secure workspace · DevTrack</p>
      </div>
    </div>
  );
}

export default Auth;
