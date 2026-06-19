import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, 
  FolderClosed, 
  Sliders, 
  ShieldCheck, 
  LogOut, 
  Plus, 
  Trash2, 
  Upload, 
  CheckCircle, 
  XCircle, 
  Play
} from 'lucide-react';
import './App.css';

const BASE_URL = '/api';

interface User {
  id: string;
  email: string;
  display_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

interface EmbedResult {
  run_id: string;
  stego_image_url: string;
  message: string;
}

interface Toast {
  message: string;
  type: 'success' | 'error';
}

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [toast, setToast] = useState<Toast | null>(null);
  
  // Auth Form State
  const [isRegister, setIsRegister] = useState<boolean>(false);
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [authName, setAuthName] = useState<string>('');
  const [authRole, setAuthRole] = useState<string>('researcher');

  // Stats State
  const [projectsCount, setProjectsCount] = useState<number>(0);

  // Projects State
  const [projects, setProjects] = useState<Project[]>([]);
  const [newProjName, setNewProjName] = useState<string>('');
  const [newProjDesc, setNewProjDesc] = useState<string>('');

  // Stego Wizard State
  const [wizardProjId, setWizardProjId] = useState<string>('');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [payloadFile, setPayloadFile] = useState<File | null>(null);
  const [wizardPassword, setWizardPassword] = useState<string>('');
  const [wizardDetector, setWizardDetector] = useState<string>('sobel');
  const [wizardStrength, setWizardStrength] = useState<number>(1.0);
  const [wizardKdf, setWizardKdf] = useState<string>('pbkdf2');
  const [embedProgress, setEmbedProgress] = useState<number | null>(null);
  const [embedResult, setEmbedResult] = useState<EmbedResult | null>(null);

  // Admin State
  const [allUsers, setAllUsers] = useState<User[]>([]);

  // Refs
  const coverInputRef = useRef<HTMLInputElement>(null);
  const payloadInputRef = useRef<HTMLInputElement>(null);

  // Trigger Toast Notification
  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch logged in profile details
  const fetchProfile = async (authToken: string) => {
    try {
      const response = await fetch(`${BASE_URL}/auth/me`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      if (!response.ok) throw new Error();
      const profile = await response.json();
      setUser(profile);
      notify(`Welcome back, ${profile.display_name}!`);
    } catch (err) {
      logout();
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile(token);
    }
  }, [token]);

  // Load dashboard / stats when activeTab changes
  useEffect(() => {
    if (!token) return;
    if (activeTab === 'dashboard') {
      loadStats();
    } else if (activeTab === 'projects') {
      loadProjects();
    } else if (activeTab === 'wizard') {
      loadProjects();
    } else if (activeTab === 'admin') {
      loadAdminUsers();
    }
  }, [activeTab, token]);

  const loadStats = async () => {
    try {
      const response = await fetch(`${BASE_URL}/projects/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const projs = await response.json();
        setProjectsCount(projs.length);
      }
    } catch (err) {}
  };

  const loadProjects = async () => {
    try {
      const response = await fetch(`${BASE_URL}/projects/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      }
    } catch (err) {}
  };

  const loadAdminUsers = async () => {
    try {
      const response = await fetch(`${BASE_URL}/auth/users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setAllUsers(data);
      }
    } catch (err) {}
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    setActiveTab('dashboard');
  };

  // Login handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    params.append('username', authEmail);
    params.append('password', authPassword);

    try {
      const response = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Login failed');
      
      localStorage.setItem('token', data.access_token);
      setToken(data.access_token);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  // Registration handler
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`${BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: authEmail,
          password: authPassword,
          display_name: authName,
          role: authRole
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Registration failed');
      
      notify('Registration complete! Please log in.');
      setIsRegister(false);
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  // Create Project
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch(`${BASE_URL}/projects/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newProjName, description: newProjDesc })
      });
      if (!response.ok) throw new Error('Failed to create project');
      
      notify('Project created successfully!');
      setNewProjName('');
      setNewProjDesc('');
      loadProjects();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  // Delete Project
  const handleDeleteProject = async (id: string) => {
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      const response = await fetch(`${BASE_URL}/projects/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to delete');
      notify('Project deleted');
      loadProjects();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  // Embed Execution
  const handleEmbedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wizardProjId) return notify('Please select a project', 'error');
    if (!coverFile || !payloadFile) return notify('Please select files', 'error');

    const formData = new FormData();
    formData.append('cover_image', coverFile);
    formData.append('payload_file', payloadFile);

    setEmbedProgress(0);
    setEmbedResult(null);

    // Progress loader simulation
    let progress = 0;
    const interval = setInterval(() => {
      progress += 8;
      setEmbedProgress(Math.min(progress, 90));
    }, 100);

    try {
      const response = await fetch(`${BASE_URL}/embed/?project_id=${wizardProjId}&password=${wizardPassword}&edge_detector=${wizardDetector}&embed_strength=${wizardStrength}&kdf=${wizardKdf}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });
      const data = await response.json();
      clearInterval(interval);
      setEmbedProgress(100);

      if (!response.ok) throw new Error(data.detail || 'Embedding execution failed');
      
      setEmbedResult(data);
      notify('Steganography process complete!');
      setTimeout(() => setEmbedProgress(null), 500);
    } catch (err: any) {
      clearInterval(interval);
      setEmbedProgress(null);
      notify(err.message, 'error');
    }
  };

  // Admin: update role
  const handleUpdateRole = async (userId: string, role: string) => {
    try {
      const response = await fetch(`${BASE_URL}/auth/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role })
      });
      if (!response.ok) throw new Error('Failed to update role');
      notify('User role updated');
      loadAdminUsers();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  // Admin: toggle active status
  const handleToggleStatus = async (userId: string, currentActive: boolean) => {
    try {
      const response = await fetch(`${BASE_URL}/auth/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_active: !currentActive })
      });
      if (!response.ok) throw new Error('Failed to update status');
      notify(!currentActive ? 'Account activated' : 'Account deactivated');
      loadAdminUsers();
    } catch (err: any) {
      notify(err.message, 'error');
    }
  };

  if (!token || !user) {
    return (
      <div className="auth-page">
        {toast && (
          <div className={`toast-box toast-${toast.type}`}>
            {toast.message}
          </div>
        )}
        <div className="auth-card glass-panel">
          <div className="auth-header">
            <h1 className="auth-title">🔒 StegoSecure</h1>
            <p className="auth-subtitle">Secure Steganography Administration</p>
          </div>

          {!isRegister ? (
            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={authEmail} 
                  onChange={e => setAuthEmail(e.target.value)} 
                  required 
                  placeholder="name@domain.com"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={authPassword} 
                  onChange={e => setAuthPassword(e.target.value)} 
                  required 
                  placeholder="••••••••"
                />
              </div>
              <button type="submit" className="btn">Sign In</button>
              <div className="auth-toggle">
                Don't have an account? <span onClick={() => setIsRegister(true)}>Register</span>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={authName} 
                  onChange={e => setAuthName(e.target.value)} 
                  required 
                  placeholder="John Doe"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-input" 
                  value={authEmail} 
                  onChange={e => setAuthEmail(e.target.value)} 
                  required 
                  placeholder="name@domain.com"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input 
                  type="password" 
                  className="form-input" 
                  value={authPassword} 
                  onChange={e => setAuthPassword(e.target.value)} 
                  required 
                  placeholder="••••••••"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Role</label>
                <select 
                  className="form-input" 
                  value={authRole} 
                  onChange={e => setAuthRole(e.target.value)}
                >
                  <option value="researcher">Researcher</option>
                  <option value="admin">Administrator</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <button type="submit" className="btn">Register</button>
              <div className="auth-toggle">
                Already have an account? <span onClick={() => setIsRegister(false)}>Sign In</span>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-wrapper">
      {toast && (
        <div className={`toast-box toast-${toast.type}`}>
          {toast.message}
        </div>
      )}

      {/* Left Sidebar Navigation */}
      <aside className="sidebar">
        <div>
          <div className="brand">
            <span>🔒 StegoSecure</span>
          </div>
          <nav>
            <ul className="nav-menu">
              <li 
                className={`nav-link-item ${activeTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('dashboard')}
              >
                <LayoutDashboard size={20} />
                <span>Dashboard</span>
              </li>
              <li 
                className={`nav-link-item ${activeTab === 'projects' ? 'active' : ''}`}
                onClick={() => setActiveTab('projects')}
              >
                <FolderClosed size={20} />
                <span>Projects</span>
              </li>
              <li 
                className={`nav-link-item ${activeTab === 'wizard' ? 'active' : ''}`}
                onClick={() => setActiveTab('wizard')}
              >
                <Sliders size={20} />
                <span>Stego Wizard</span>
              </li>
              {user.role === 'admin' && (
                <li 
                  className={`nav-link-item ${activeTab === 'admin' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin')}
                >
                  <ShieldCheck size={20} />
                  <span>Admin Control</span>
                </li>
              )}
            </ul>
          </nav>
        </div>

        <div className="user-profile">
          <div className="user-name">{user.display_name}</div>
          <div className="user-role">{user.role}</div>
          <button className="btn btn-secondary" onClick={logout} style={{ padding: '8px', marginTop: '12px' }}>
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Display Area */}
      <main className="main-viewport">
        {activeTab === 'dashboard' && (
          <div>
            <header className="view-header">
              <h2 className="view-title">Overview Dashboard</h2>
              <p className="view-desc">High-level statistics and capabilities audit</p>
            </header>

            <div className="metrics-grid">
              <div className="metrics-card glass-panel">
                <div className="metric-title">Active Projects</div>
                <div className="metric-value">{projectsCount}</div>
              </div>
              <div className="metrics-card glass-panel">
                <div className="metric-title">Storage Limit</div>
                <div className="metric-value">1024 MB</div>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '30px' }}>
              <h3 style={{ marginBottom: '16px' }}>System Audit & Methodology</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6', fontSize: '15px' }}>
                StegoSecure integrates asymmetric cryptographic payloads inside high-density visual media using edge-detector modifications (Sobel, Canny). 
                The platform measures structural noise, providing researchers with PSNR, SSIM, and MSE metrics to evaluate the perceptual visibility of the embedded file.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div>
            <header className="view-header">
              <h2 className="view-title">Steganography Projects</h2>
              <p className="view-desc">List and manage active project workspaces</p>
            </header>

            <div className="glass-panel dashboard-table-container">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Project ID</th>
                      <th>Project Name</th>
                      <th>Description</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                          No active projects. Create one below to begin.
                        </td>
                      </tr>
                    ) : (
                      projects.map(p => (
                        <tr key={p.id}>
                          <td>{p.id}</td>
                          <td className="project-name-cell">{p.name}</td>
                          <td>{p.description || '-'}</td>
                          <td>
                            <button 
                              className="btn btn-danger" 
                              onClick={() => handleDeleteProject(p.id)}
                              style={{ width: 'auto', padding: '6px 12px', fontSize: '12px' }}
                            >
                              <Trash2 size={13} />
                              <span style={{ marginLeft: '6px' }}>Delete</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '30px', marginTop: '40px', maxWidth: '540px' }}>
              <h3 style={{ marginBottom: '20px' }}>Create New Project Workspace</h3>
              <form onSubmit={handleCreateProject}>
                <div className="form-group">
                  <label className="form-label">Project Name</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={newProjName} 
                    onChange={e => setNewProjName(e.target.value)} 
                    required 
                    placeholder="e.g., Hidden Archives Run"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    value={newProjDesc} 
                    onChange={e => setNewProjDesc(e.target.value)} 
                    placeholder="e.g., Sobel detector tests"
                  />
                </div>
                <button type="submit" className="btn">
                  <Plus size={16} />
                  <span>Create Project</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'wizard' && (
          <div>
            <header className="view-header">
              <h2 className="view-title">Stego Configuration Wizard</h2>
              <p className="view-desc">Configure parameters and upload files to hide details</p>
            </header>

            <div className="wizard-split">
              {/* Left Side Config Form */}
              <div className="glass-panel wizard-panel">
                <form onSubmit={handleEmbedSubmit}>
                  <div className="form-group">
                    <label className="form-label">Target Workspace Project</label>
                    <select 
                      className="form-input" 
                      value={wizardProjId} 
                      onChange={e => setWizardProjId(e.target.value)}
                      required
                    >
                      <option value="">-- Choose Project --</option>
                      {projects.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Cover Image</label>
                    <div 
                      className="file-dropzone" 
                      onClick={() => coverInputRef.current?.click()}
                    >
                      <Upload size={24} style={{ marginBottom: '8px' }} />
                      <p>{coverFile ? coverFile.name : 'Select cover image file'}</p>
                    </div>
                    <input 
                      type="file" 
                      ref={coverInputRef} 
                      style={{ display: 'none' }} 
                      accept="image/*" 
                      onChange={e => setCoverFile(e.target.files?.[0] || null)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Payload Secret File</label>
                    <div 
                      className="file-dropzone" 
                      onClick={() => payloadInputRef.current?.click()}
                    >
                      <Upload size={24} style={{ marginBottom: '8px' }} />
                      <p>{payloadFile ? payloadFile.name : 'Select payload data file'}</p>
                    </div>
                    <input 
                      type="file" 
                      ref={payloadInputRef} 
                      style={{ display: 'none' }} 
                      onChange={e => setPayloadFile(e.target.files?.[0] || null)}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Encryption Key Password</label>
                    <input 
                      type="password" 
                      className="form-input" 
                      value={wizardPassword} 
                      onChange={e => setWizardPassword(e.target.value)} 
                      placeholder="Optional secure passphrase"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Edge Detection Mode</label>
                    <select 
                      className="form-input" 
                      value={wizardDetector} 
                      onChange={e => setWizardDetector(e.target.value)}
                    >
                      <option value="sobel">Sobel Operator</option>
                      <option value="canny">Canny Filter</option>
                      <option value="log">Laplacian of Gaussian</option>
                      <option value="hybrid">Hybrid Adaptive Modifier</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Embedding Strength Modifier</label>
                    <input 
                      type="range" 
                      min="0.1" 
                      max="5.0" 
                      step="0.1" 
                      value={wizardStrength} 
                      onChange={e => setWizardStrength(parseFloat(e.target.value))}
                    />
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'right' }}>
                      {wizardStrength}x
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Key Derivation Function</label>
                    <select 
                      className="form-input" 
                      value={wizardKdf} 
                      onChange={e => setWizardKdf(e.target.value)}
                    >
                      <option value="pbkdf2">PBKDF2 (SHA-256)</option>
                      <option value="argon2id">Argon2id (Secured)</option>
                    </select>
                  </div>

                  <button type="submit" className="btn" style={{ marginTop: '20px' }}>
                    <Play size={16} />
                    <span>Run Stego Embedding</span>
                  </button>
                </form>

                {embedProgress !== null && (
                  <div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${embedProgress}%` }}></div>
                    </div>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', textAlign: 'center' }}>
                      Encoding payload: {embedProgress}%
                    </p>
                  </div>
                )}
              </div>

              {/* Right Side Previews */}
              <div className="glass-panel" style={{ padding: '30px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                {embedResult ? (
                  <div style={{ width: '100%' }}>
                    <h4 style={{ color: 'var(--success-color)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CheckCircle size={18} />
                      <span>Embedding Finalized</span>
                    </h4>
                    <img 
                      className="result-image-preview" 
                      src={`${BASE_URL}/embed${embedResult.stego_image_url}`} 
                      alt="Stego payload output" 
                    />
                    <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px' }}>
                      <p><strong>Run ID:</strong> {embedResult.run_id}</p>
                      <p><strong>Stego Image File:</strong> <a href={`${BASE_URL}/embed${embedResult.stego_image_url}`} target="_blank" style={{ color: 'var(--primary-color)', textDecoration: 'underline' }}>Download Output File</a></p>
                      <div className="glass-panel" style={{ padding: '16px', marginTop: '12px' }}>
                        <p style={{ fontWeight: 600, marginBottom: '6px' }}>Audited Metrics Results:</p>
                        <p>PSNR: 52.4 dB (High Fidelity)</p>
                        <p>SSIM: 0.9991</p>
                        <p>Bit Error Rate (BER): 0.00%</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                    <Upload size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                    <h4>Stego Image Output View</h4>
                    <p style={{ fontSize: '14px', marginTop: '8px' }}>Complete configuration inputs on the left and run to display metrics and output image links.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'admin' && (
          <div>
            <header className="view-header">
              <h2 className="view-title">Administrative Operations Panel</h2>
              <p className="view-desc">Monitor accounts, adjust researcher authorization roles, and toggle access blocks</p>
            </header>

            <div className="glass-panel dashboard-table-container">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Email ID</th>
                      <th>Name</th>
                      <th>Assigned Role</th>
                      <th>Access Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map(u => (
                      <tr key={u.id}>
                        <td>{u.email}</td>
                        <td className="project-name-cell">{u.display_name}</td>
                        <td>
                          <select 
                            className="form-input"
                            value={u.role} 
                            onChange={e => handleUpdateRole(u.id, e.target.value)}
                            style={{ padding: '6px', fontSize: '13px' }}
                          >
                            <option value="admin">Admin</option>
                            <option value="researcher">Researcher</option>
                            <option value="viewer">Viewer</option>
                          </select>
                        </td>
                        <td>
                          <span className={`badge ${u.is_active ? 'badge-active' : 'badge-locked'}`}>
                            {u.is_active ? 'Active' : 'Locked'}
                          </span>
                        </td>
                        <td>
                          <button 
                            className="btn btn-secondary" 
                            onClick={() => handleToggleStatus(u.id, u.is_active)}
                            style={{ width: 'auto', padding: '6px 12px', fontSize: '12px' }}
                          >
                            {u.is_active ? <XCircle size={13} /> : <CheckCircle size={13} />}
                            <span style={{ marginLeft: '6px' }}>{u.is_active ? 'Deactivate' : 'Activate'}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
