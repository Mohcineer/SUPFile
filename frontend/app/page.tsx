"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("supfile_token")}`,
});

const fileStreamUrl = (fileId: string) => {
  const token = localStorage.getItem("supfile_token");
  return `${API_BASE}/files/${fileId}/stream${token ? `?access_token=${token}` : ""}`;
};

const fileDownloadUrl = (fileId: string) => {
  const token = localStorage.getItem("supfile_token");
  return `${API_BASE}/files/${fileId}/download${token ? `?access_token=${token}` : ""}`;
};

const formatApiError = (message: unknown, fallback: string) => {
  if (Array.isArray(message)) return message.join(", ");
  if (typeof message === "string") return message;
  return fallback;
};

// --- HELPERS ET ICONES SVG ---
const Icons = {
  Dashboard: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  ),
  Folder: ({ className = "w-6 h-6 text-indigo-500" }) => (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
    </svg>
  ),
  File: ({ className = "w-6 h-6 text-zinc-400" }) => (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  ),
  Image: () => (
    <svg className="w-6 h-6 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  Video: () => (
    <svg className="w-6 h-6 text-violet-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  Audio: () => (
    <svg className="w-6 h-6 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
    </svg>
  ),
  Pdf: () => (
    <svg className="w-6 h-6 text-rose-500" fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A1 1 0 0112 2.586L15.414 6A1 1 0 0116 6.586V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
    </svg>
  ),
  Doc: () => (
    <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  Trash: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  ),
  Settings: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  Search: () => (
    <svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  ),
  Share: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 10.742l4.636-2.318m0 7.152l-4.636-2.318M21 12a3 3 0 11-6 0 3 3 0 016 0zm-6-4a3 3 0 11-6 0 3 3 0 016 0zm6 8a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  Upload: () => (
    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
  ),
  Download: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  ),
  Plus: () => (
    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
    </svg>
  ),
  ChevronRight: () => (
    <svg className="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  ),
  Key: () => (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m-2-2a2 2 0 00-2 2m2-2a2 2 0 002 2m0 0V21m0 0H9m3 0V17m0 0a2 2 0 100-4 2 2 0 000 4z" />
    </svg>
  )
};

const formatSize = (bytes: number) => {
  if (bytes === 0) return "0 o";
  const k = 1024;
  const sizes = ["o", "Ko", "Mo", "Go", "To"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

const getFileIcon = (mime: string) => {
  const m = mime.toLowerCase();
  if (m.startsWith("image/")) return <Icons.Image />;
  if (m.startsWith("video/")) return <Icons.Video />;
  if (m.startsWith("audio/")) return <Icons.Audio />;
  if (m === "application/pdf") return <Icons.Pdf />;
  if (m.includes("word") || m.includes("office") || m.startsWith("text/")) return <Icons.Doc />;
  return <Icons.File />;
};

const PREDEFINED_AVATARS = [
  "https://api.dicebear.com/7.x/bottts/svg?seed=Felix",
  "https://api.dicebear.com/7.x/bottts/svg?seed=Oscar",
  "https://api.dicebear.com/7.x/bottts/svg?seed=Snickers",
  "https://api.dicebear.com/7.x/bottts/svg?seed=Pepper",
  "https://api.dicebear.com/7.x/bottts/svg?seed=Buster"
];

export default function App() {
  // --- STATES ---
  const [token, setToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<string>("dashboard"); // dashboard, files, shared, trash, settings
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);

  // Auth States
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [oauthSimulating, setOauthSimulating] = useState<string | null>(null);

  // Dashboard Stats
  const [stats, setStats] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [searchResults, setSearchResults] = useState<any>(null);

  // File Explorer States
  const [currentFolderId, setCurrentFolderId] = useState<string>("root"); // "root" or uuid
  const [viewingSharedFolder, setViewingSharedFolder] = useState<string | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<any[]>([]);
  const [folderContents, setFolderContents] = useState<any>({ folder: null, subfolders: [], files: [] });
  const [explorerLoading, setExplorerLoading] = useState(false);

  // Sharing states
  const [internalShareEmail, setInternalShareEmail] = useState("");
  const [internalShareFolderId, setInternalShareFolderId] = useState("");
  const [publicShareItem, setPublicShareItem] = useState<{ id: string; type: "file" | "folder"; name: string } | null>(null);
  const [publicSharePassword, setPublicSharePassword] = useState("");
  const [publicShareExpiry, setPublicShareExpiry] = useState("");
  const [publicLinks, setPublicLinks] = useState<any[]>([]);
  const [internalShares, setInternalShares] = useState<any[]>([]);

  // Modals / Actions
  const [newFolderName, setNewFolderName] = useState("");
  const [showNewFolderModal, setShowNewFolderModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadFileName, setUploadFileName] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [previewFile, setPreviewFile] = useState<any>(null);
  const [renameItem, setRenameItem] = useState<{ id: string; type: "file" | "folder"; name: string } | null>(null);
  const [renameNewName, setRenameNewName] = useState("");

  // Settings states
  const [settingsAvatar, setSettingsAvatar] = useState("");
  const [settingsEmail, setSettingsEmail] = useState("");
  const [settingsOldPassword, setSettingsOldPassword] = useState("");
  const [settingsNewPassword, setSettingsNewPassword] = useState("");
  const [settingsSuccess, setSettingsSuccess] = useState("");
  const [settingsError, setSettingsError] = useState("");

  // Trash states
  const [trashContents, setTrashContents] = useState<any>({ folders: [], files: [] });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- LIFE CYCLE ---
  useEffect(() => {
    const savedToken = localStorage.getItem("supfile_token");
    const savedTheme = localStorage.getItem("supfile_theme");
    if (savedTheme === "light") setIsDarkMode(false);
    if (savedTheme === "dark") setIsDarkMode(true);
    if (savedToken) {
      setToken(savedToken);
    } else {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    let cancelled = false;

    const restoreSession = async () => {
      setAuthReady(false);
      const ok = await fetchUserProfile(cancelled);
      if (cancelled) return;
      if (ok) {
        fetchDashboardStats();
        fetchTrash();
        fetchShares();
      }
      setAuthReady(true);
    };

    restoreSession();
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (token && activeTab === "files") {
      fetchFolderContents(currentFolderId);
    }
  }, [token, currentFolderId, activeTab, viewingSharedFolder]);

  useEffect(() => {
    if (token) {
      fetchDashboardStats();
    }
  }, [activeTab]);

  // --- API CALLS ---
  const fetchUserProfile = async (silent = false): Promise<boolean> => {
    const storedToken = localStorage.getItem("supfile_token");
    if (!storedToken) {
      if (!silent) logout();
      return false;
    }
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${storedToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        setSettingsEmail(data.email);
        setSettingsAvatar(data.avatar || PREDEFINED_AVATARS[0]);
        return true;
      }
      if (res.status === 401 || res.status === 403) {
        logout();
        return false;
      }
      return false;
    } catch {
      // Erreur réseau : on garde le token (ne pas déconnecter au refresh)
      return !!storedToken;
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/dashboard`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {}
  };

  const fetchFolderContents = async (folderId: string) => {
    setExplorerLoading(true);
    try {
      const contentsBase = viewingSharedFolder
        ? `${API_BASE}/shares/internal/${folderId}/contents`
        : `${API_BASE}/folders/${folderId}/contents`;
      const breadcrumbsBase = viewingSharedFolder
        ? `${API_BASE}/shares/internal/${folderId}/breadcrumbs`
        : `${API_BASE}/folders/${folderId}/breadcrumbs`;

      const res = await fetch(contentsBase, { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        setFolderContents(data);
      }
      const bcRes = await fetch(breadcrumbsBase, { headers: authHeaders() });
      if (bcRes.ok) {
        const bcData = await bcRes.json();
        setBreadcrumbs(bcData);
      }
    } catch (err) {
    } finally {
      setExplorerLoading(false);
    }
  };

  const fetchTrash = async () => {
    try {
      const res = await fetch(`${API_BASE}/trash`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (res.ok) {
        const data = await res.json();
        setTrashContents(data);
      }
    } catch (err) {}
  };

  const fetchShares = async () => {
    try {
      // My Public Links
      const pubRes = await fetch(`${API_BASE}/shares/my-links`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (pubRes.ok) {
        const pubData = await pubRes.json();
        setPublicLinks(pubData);
      }
      // Internal shared with me
      const intRes = await fetch(`${API_BASE}/shares/internal`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (intRes.ok) {
        const intData = await intRes.json();
        setInternalShares(intData);
      }
    } catch (err) {}
  };

  // --- ACTIONS ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput, password: passwordInput })
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("supfile_token", data.access_token);
        setAuthReady(true);
        setToken(data.access_token);
        setEmailInput("");
        setPasswordInput("");
      } else {
        setAuthError(formatApiError(data.message, "Identifiants invalides"));
      }
    } catch (err) {
      setAuthError("Impossible de joindre l'API. Vérifiez que le backend tourne sur http://localhost:3001");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput, password: passwordInput })
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("supfile_token", data.access_token);
        setAuthReady(true);
        setToken(data.access_token);
        setEmailInput("");
        setPasswordInput("");
      } else {
        setAuthError(formatApiError(data.message, "Erreur lors de la création du compte (email déjà utilisé ?)"));
      }
    } catch (err) {
      setAuthError("Impossible de joindre l'API. Vérifiez que le backend tourne sur http://localhost:3001");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = async (credential: string) => {
    setOauthSimulating("Google");
    setAuthError("");
    try {
      const res = await fetch(`${API_BASE}/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: credential }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("supfile_token", data.access_token);
        setToken(data.access_token);
      } else {
        setAuthError(data.message || "Connexion Google échouée");
      }
    } catch {
      setAuthError("Erreur lors de la connexion Google");
    } finally {
      setOauthSimulating(null);
    }
  };

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || token) return;

    const initGoogle = () => {
      const g = (window as any).google;
      if (!g?.accounts?.id) return;
      g.accounts.id.initialize({
        client_id: clientId,
        callback: (response: { credential: string }) => {
          handleGoogleLogin(response.credential);
        },
      });
      const btn = document.getElementById("googleSignInBtn");
      if (btn) {
        g.accounts.id.renderButton(btn, {
          theme: "outline",
          size: "large",
          width: 280,
          text: "continue_with",
          locale: "fr",
        });
      }
    };

    if ((window as any).google?.accounts?.id) {
      initGoogle();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = initGoogle;
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, [token]);

  const logout = () => {
    localStorage.removeItem("supfile_token");
    setToken(null);
    setUser(null);
  };

  // --- EXPLORER ACTIONS ---
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/folders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("supfile_token")}`
        },
        body: JSON.stringify({
          name: newFolderName,
          parentId: currentFolderId === "root" ? undefined : currentFolderId
        })
      });

      if (res.ok) {
        setNewFolderName("");
        setShowNewFolderModal(false);
        fetchFolderContents(currentFolderId);
      }
    } catch (err) {}
  };

  const handleUploadFile = async (filesList: FileList | null) => {
    if (!filesList || filesList.length === 0) return;
    const file = filesList[0];
    setUploadFileName(file.name);
    setUploadProgress(10); // début de progression factice

    const formData = new FormData();
    formData.append("file", file);
    if (currentFolderId !== "root") {
      formData.append("folderId", currentFolderId);
    }

    // Utilisation d'un XHR pour suivre la progression réelle de l'upload
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE}/files/upload`, true);
    xhr.setRequestHeader("Authorization", `Bearer ${localStorage.getItem("supfile_token")}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 100);
        setUploadProgress(percent);
      }
    };

    xhr.onload = () => {
      setUploadProgress(null);
      setUploadFileName("");
      if (xhr.status === 200 || xhr.status === 201) {
        fetchFolderContents(currentFolderId);
        fetchUserProfile(); // mettre à jour le quota
      } else {
        const errData = JSON.parse(xhr.responseText || "{}");
        alert(errData.message || "Erreur d'upload (quota dépassé ?)");
      }
    };

    xhr.onerror = () => {
      setUploadProgress(null);
      setUploadFileName("");
      alert("Erreur de connexion lors du transfert.");
    };

    xhr.send(formData);
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUploadFile(e.dataTransfer.files);
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameItem || !renameNewName.trim()) return;

    const url = renameItem.type === "file"
      ? `${API_BASE}/files/${renameItem.id}`
      : `${API_BASE}/folders/${renameItem.id}`;

    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("supfile_token")}`
        },
        body: JSON.stringify({ name: renameNewName })
      });

      if (res.ok) {
        setRenameItem(null);
        setRenameNewName("");
        fetchFolderContents(currentFolderId);
      }
    } catch (err) {}
  };

  const handleDeleteItem = async (id: string, type: "file" | "folder") => {
    const url = type === "file" ? `${API_BASE}/files/${id}` : `${API_BASE}/folders/${id}`;
    try {
      const res = await fetch(url, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (res.ok) {
        fetchFolderContents(currentFolderId);
        fetchTrash();
      }
    } catch (err) {}
  };

  // --- TRASH ACTIONS ---
  const handleRestore = async (id: string, type: "file" | "folder") => {
    const url = type === "file"
      ? `${API_BASE}/trash/restore/file/${id}`
      : `${API_BASE}/trash/restore/folder/${id}`;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (res.ok) {
        fetchTrash();
        if (activeTab === "files") fetchFolderContents(currentFolderId);
      }
    } catch (err) {}
  };

  const handleEmptyTrash = async () => {
    if (!confirm("Voulez-vous vraiment vider la corbeille ? Tous les fichiers seront supprimés physiquement et définitivement du serveur !")) return;

    try {
      const res = await fetch(`${API_BASE}/trash/empty`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (res.ok) {
        fetchTrash();
        fetchUserProfile(); // Quota libéré
      }
    } catch (err) {}
  };

  // --- SHARING ACTIONS ---
  const handleCreatePublicShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicShareItem) return;

    try {
      const res = await fetch(`${API_BASE}/shares/public`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("supfile_token")}`
        },
        body: JSON.stringify({
          fileId: publicShareItem.type === "file" ? publicShareItem.id : undefined,
          folderId: publicShareItem.type === "folder" ? publicShareItem.id : undefined,
          password: publicSharePassword || undefined,
          expiresAt: publicShareExpiry || undefined
        })
      });

      if (res.ok) {
        const data = await res.json();
        alert(`Lien public créé avec succès ! Copiez-le :\n${window.location.origin}/s/${data.id}`);
        setPublicShareItem(null);
        setPublicSharePassword("");
        setPublicShareExpiry("");
        fetchShares();
      }
    } catch (err) {}
  };

  const handleDeletePublicLink = async (linkId: string) => {
    try {
      const res = await fetch(`${API_BASE}/shares/public/${linkId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (res.ok) {
        fetchShares();
      }
    } catch (err) {}
  };

  const handleInternalShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!internalShareEmail.trim() || !internalShareFolderId) return;

    try {
      const res = await fetch(`${API_BASE}/shares/internal`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("supfile_token")}`
        },
        body: JSON.stringify({ folderId: internalShareFolderId, email: internalShareEmail })
      });

      if (res.ok) {
        alert("Dossier partagé en interne avec succès !");
        setInternalShareEmail("");
        setInternalShareFolderId("");
        fetchShares();
      } else {
        const data = await res.json();
        alert(data.message || "Erreur de partage interne");
      }
    } catch (err) {}
  };

  // --- SEARCH AND FILTERS ---
  const triggerSearch = async () => {
    if (!searchQuery && !filterType && !filterDate) {
      setSearchResults(null);
      return;
    }

    try {
      let url = `${API_BASE}/dashboard/search?`;
      if (searchQuery) url += `query=${encodeURIComponent(searchQuery)}&`;
      if (filterType) url += `type=${filterType}&`;
      if (filterDate) url += `date=${filterDate}&`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${localStorage.getItem("supfile_token")}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
      }
    } catch (err) {}
  };

  // --- SETTINGS ACTIONS ---
  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSuccess("");
    setSettingsError("");

    try {
      const res = await fetch(`${API_BASE}/users/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("supfile_token")}`
        },
        body: JSON.stringify({ email: settingsEmail, avatar: settingsAvatar })
      });

      if (res.ok) {
        setSettingsSuccess("Profil mis à jour avec succès !");
        fetchUserProfile();
      } else {
        setSettingsError("Erreur lors de la mise à jour");
      }
    } catch (err) {}
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSuccess("");
    setSettingsError("");

    try {
      const res = await fetch(`${API_BASE}/users/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("supfile_token")}`
        },
        body: JSON.stringify({ oldPassword: settingsOldPassword, newPassword: settingsNewPassword })
      });

      if (res.ok) {
        setSettingsSuccess("Mot de passe modifié avec succès !");
        setSettingsOldPassword("");
        setSettingsNewPassword("");
      } else {
        const data = await res.json();
        setSettingsError(data.message || "Ancien mot de passe incorrect");
      }
    } catch (err) {}
  };

  // --- COMPONENT RENDER HELPER ---
  if (!authReady) {
    return (
      <div className={`flex min-h-screen items-center justify-center font-sans ${isDarkMode ? "bg-zinc-950 text-white" : "bg-zinc-50 text-zinc-900"}`}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-solid border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-zinc-500 font-medium">Restauration de votre session...</p>
        </div>
      </div>
    );
  }

  if (!token) {
    // --- SLEEK AUTH PAGE ---
    return (
      <div className={`flex flex-col min-h-screen justify-center items-center px-4 relative overflow-hidden font-sans ${isDarkMode ? "bg-zinc-950 text-white" : "bg-zinc-50 text-zinc-950"}`}>
        {/* Animated Background Gradients */}
        <div className="absolute top-[-30%] left-[-20%] w-[80%] h-[80%] rounded-full bg-indigo-600/10 blur-[150px] pointer-events-none" />
        <div className="absolute bottom-[-30%] right-[-20%] w-[80%] h-[80%] rounded-full bg-violet-600/10 blur-[150px] pointer-events-none" />

        <div className={`w-full max-w-md p-8 rounded-3xl border border-solid shadow-2xl glassmorphism ${isDarkMode ? "bg-zinc-900/60 border-zinc-800/80" : "bg-white/80 border-zinc-200"}`}>
          <div className="flex flex-col items-center mb-8">
            {/* Logo */}
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-3 text-white">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-violet-500 bg-clip-text text-transparent">SUPFile</h1>
            <p className={`text-sm mt-1 ${isDarkMode ? "text-zinc-400" : "text-zinc-500"}`}>Plateforme de stockage cloud ultra-sécurisée</p>
          </div>

          {authError && (
            <div className="p-3 mb-4 rounded-xl text-xs font-semibold bg-rose-500/10 border border-solid border-rose-500/20 text-rose-400 flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {authError}
            </div>
          )}

          {oauthSimulating ? (
            <div className="flex flex-col items-center py-8">
              <div className="w-10 h-10 border-4 border-solid border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-sm font-medium">Connexion simulée avec {oauthSimulating}...</p>
            </div>
          ) : (
            <>
              {/* Formulaire standard */}
              <form onSubmit={authMode === "login" ? handleLogin : handleRegister} className="flex flex-col gap-4">
                <div>
                  <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wide ${isDarkMode ? "text-zinc-400" : "text-zinc-500"}`}>Adresse e-mail</label>
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="nom@exemple.com"
                    className={`w-full px-4 py-3 rounded-xl border border-solid text-sm outline-none transition-all ${isDarkMode ? "bg-zinc-950 border-zinc-800 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500" : "bg-zinc-100 border-zinc-200 text-zinc-900 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"}`}
                  />
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wide ${isDarkMode ? "text-zinc-400" : "text-zinc-500"}`}>Mot de passe</label>
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full px-4 py-3 rounded-xl border border-solid text-sm outline-none transition-all ${isDarkMode ? "bg-zinc-950 border-zinc-800 text-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500" : "bg-zinc-100 border-zinc-200 text-zinc-900 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 mt-2 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20 active:scale-[0.98]"
                >
                  {authLoading ? "Chargement..." : authMode === "login" ? "Se connecter" : "Créer un compte"}
                </button>
              </form>

              {/* Séparateur */}
              <div className="relative flex py-5 items-center">
                <div className={`flex-grow border-t border-solid ${isDarkMode ? "border-zinc-800" : "border-zinc-200"}`} />
                <span className={`flex-shrink mx-4 text-xs font-bold uppercase tracking-wider ${isDarkMode ? "text-zinc-500" : "text-zinc-400"}`}>Ou</span>
                <div className={`flex-grow border-t border-solid ${isDarkMode ? "border-zinc-800" : "border-zinc-200"}`} />
              </div>

              {/* Connexion OAuth2 Google */}
              <div className="flex flex-col items-center gap-2">
                {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? (
                  <div id="googleSignInBtn" className="flex justify-center" />
                ) : (
                  <p className="text-xs text-amber-500 text-center">
                    Configurez NEXT_PUBLIC_GOOGLE_CLIENT_ID pour activer la connexion Google.
                  </p>
                )}
              </div>

              {/* Toggle Connection / Création */}
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setAuthMode(authMode === "login" ? "register" : "login")}
                  className={`text-xs font-bold hover:underline ${isDarkMode ? "text-indigo-400" : "text-indigo-600"}`}
                >
                  {authMode === "login" ? "Pas encore de compte ? S'inscrire" : "Déjà un compte ? Se connecter"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // --- PREMIUM DASHBOARD APP SHELL ---
  return (
    <div className={`flex min-h-screen relative font-sans ${isDarkMode ? "bg-zinc-950 text-white" : "bg-zinc-50 text-zinc-900"}`}>
      {/* Background Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-600/5 blur-[120px] pointer-events-none" />

      {/* --- SIDEBAR --- */}
      <aside className={`w-72 border-r border-solid flex flex-col flex-shrink-0 z-10 relative glassmorphism ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white/80 border-zinc-200"}`}>
        <div className="p-6 flex items-center gap-3 border-b border-solid border-inherit">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <span className="font-extrabold text-xl bg-gradient-to-r from-indigo-400 to-violet-500 bg-clip-text text-transparent">SUPFile</span>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-4 flex flex-col gap-1.5">
          <button
            onClick={() => { setActiveTab("dashboard"); setSearchResults(null); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all hover:bg-zinc-800/20 active:scale-[0.98] cursor-pointer ${activeTab === "dashboard" ? "bg-indigo-600/15 text-indigo-400 border border-solid border-indigo-500/20" : "text-zinc-400 border border-transparent"}`}
          >
            <Icons.Dashboard />
            Tableau de bord
          </button>
          <button
            onClick={() => { setViewingSharedFolder(null); setActiveTab("files"); setSearchResults(null); setCurrentFolderId("root"); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all hover:bg-zinc-800/20 active:scale-[0.98] cursor-pointer ${activeTab === "files" ? "bg-indigo-600/15 text-indigo-400 border border-solid border-indigo-500/20" : "text-zinc-400 border border-transparent"}`}
          >
            <Icons.Folder className="w-5 h-5" />
            Mes fichiers
          </button>
          <button
            onClick={() => { setActiveTab("shared"); setSearchResults(null); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all hover:bg-zinc-800/20 active:scale-[0.98] cursor-pointer ${activeTab === "shared" ? "bg-indigo-600/15 text-indigo-400 border border-solid border-indigo-500/20" : "text-zinc-400 border border-transparent"}`}
          >
            <Icons.Share />
            Partages
          </button>
          <button
            onClick={() => { setActiveTab("trash"); setSearchResults(null); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all hover:bg-zinc-800/20 active:scale-[0.98] cursor-pointer ${activeTab === "trash" ? "bg-indigo-600/15 text-indigo-400 border border-solid border-indigo-500/20" : "text-zinc-400 border border-transparent"}`}
          >
            <Icons.Trash />
            Corbeille
          </button>
          <button
            onClick={() => { setActiveTab("settings"); setSearchResults(null); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all hover:bg-zinc-800/20 active:scale-[0.98] cursor-pointer ${activeTab === "settings" ? "bg-indigo-600/15 text-indigo-400 border border-solid border-indigo-500/20" : "text-zinc-400 border border-transparent"}`}
          >
            <Icons.Settings />
            Paramètres
          </button>
        </nav>

        {/* User Card & Settings */}
        <div className="p-4 border-t border-solid border-inherit flex flex-col gap-3">
          {user && (
            <div className="flex items-center gap-3">
              <img
                src={user.avatar || settingsAvatar || PREDEFINED_AVATARS[0]}
                alt="Avatar"
                className="w-10 h-10 rounded-xl bg-zinc-800"
              />
              <div className="overflow-hidden flex-grow">
                <p className="text-xs font-bold text-zinc-400 leading-none">Connecté en tant que</p>
                <p className="text-sm font-semibold truncate mt-1">{user.email}</p>
              </div>
            </div>
          )}

          {/* Theme switcher */}
          <div className="flex items-center justify-between mt-2 py-1 px-2 rounded-xl bg-zinc-800/20 text-xs">
            <span className="text-zinc-400 font-bold">Thème Sombre</span>
            <button
              onClick={() => {
                const next = !isDarkMode;
                setIsDarkMode(next);
                localStorage.setItem("supfile_theme", next ? "dark" : "light");
              }}
              className={`w-10 h-5.5 rounded-full p-0.5 transition-colors relative cursor-pointer ${isDarkMode ? "bg-indigo-600" : "bg-zinc-300"}`}
            >
              <div className={`w-4.5 h-4.5 bg-white rounded-full transition-transform transform ${isDarkMode ? "translate-x-4.5" : "translate-x-0"}`} />
            </button>
          </div>

          <button
            onClick={logout}
            className={`w-full py-2.5 rounded-xl text-xs font-bold border border-solid transition-colors active:scale-[0.98] cursor-pointer ${isDarkMode ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-rose-400 hover:border-zinc-700" : "bg-white border-zinc-200 hover:bg-zinc-100 text-rose-600"}`}
          >
            Déconnexion
          </button>
        </div>
      </aside>

      {/* --- MAIN PAGE CONTENT --- */}
      <main className="flex-1 flex flex-col min-w-0 z-0">
        {/* TOP BAR / SEARCH */}
        <header className={`p-4 border-b border-solid flex items-center justify-between gap-4 relative ${isDarkMode ? "border-zinc-800" : "border-zinc-200"}`}>
          <div className="flex items-center gap-2 max-w-lg w-full relative">
            <Icons.Search />
            <input
              type="text"
              placeholder="Rechercher des fichiers, dossiers ou extensions..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                triggerSearch();
              }}
              onKeyUp={(e) => { if (e.key === "Enter") triggerSearch(); }}
              className={`w-full bg-transparent px-2 py-1 text-sm outline-none ${isDarkMode ? "text-white placeholder-zinc-500" : "text-zinc-900 placeholder-zinc-400"}`}
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(""); setSearchResults(null); }}
                className="text-zinc-400 text-xs font-bold hover:underline cursor-pointer"
              >
                Effacer
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Quick selectors for searching */}
            <select
              value={filterType}
              onChange={(e) => { setFilterType(e.target.value); triggerSearch(); }}
              className={`text-xs px-2 py-1.5 rounded-lg border border-solid outline-none cursor-pointer ${isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-800"}`}
            >
              <option value="">Tous types</option>
              <option value="image">Images</option>
              <option value="video">Vidéos</option>
              <option value="audio">Audios</option>
              <option value="document">Documents</option>
            </select>
            <select
              value={filterDate}
              onChange={(e) => { setFilterDate(e.target.value); triggerSearch(); }}
              className={`text-xs px-2 py-1.5 rounded-lg border border-solid outline-none cursor-pointer ${isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-800"}`}
            >
              <option value="">Toutes dates</option>
              <option value="week">Dernière semaine</option>
              <option value="month">Dernier mois</option>
              <option value="year">Dernière année</option>
            </select>
          </div>
        </header>

        {/* --- DYNAMIC VIEWS --- */}
        <div className="flex-grow p-8 overflow-y-auto min-h-0 flex flex-col">
          {searchResults ? (
            // --- SEARCH RESULTS VIEW ---
            <div className="flex flex-col gap-6">
              <h2 className="text-xl font-bold">Résultats de recherche ({searchResults.folders.length + searchResults.files.length})</h2>
              {searchResults.folders.length === 0 && searchResults.files.length === 0 ? (
                <div className="p-8 text-center bg-zinc-800/10 border border-dashed border-zinc-800 rounded-2xl">
                  <p className="text-sm text-zinc-400">Aucun fichier ou dossier correspondant trouvé.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Folders */}
                  {searchResults.folders.map((folder: any) => (
                    <div
                      key={folder.id}
                      onClick={() => { setCurrentFolderId(folder.id); setActiveTab("files"); setSearchResults(null); }}
                      className={`p-4 rounded-xl border border-solid flex items-center justify-between cursor-pointer hover:-translate-y-0.5 hover:shadow-lg transition-all active:scale-[0.98] ${isDarkMode ? "bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700 text-white" : "bg-white border-zinc-200 text-zinc-800"}`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <Icons.Folder />
                        <span className="font-semibold text-sm truncate">{folder.name}</span>
                      </div>
                    </div>
                  ))}
                  {/* Files */}
                  {searchResults.files.map((file: any) => (
                    <div
                      key={file.id}
                      onClick={() => setPreviewFile(file)}
                      className={`p-4 rounded-xl border border-solid flex flex-col cursor-pointer hover:-translate-y-0.5 hover:shadow-lg transition-all active:scale-[0.98] ${isDarkMode ? "bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700 text-white" : "bg-white border-zinc-200 text-zinc-800"}`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        {getFileIcon(file.mimeType)}
                        <span className="font-semibold text-sm truncate">{file.name}</span>
                      </div>
                      <div className="flex items-center justify-between mt-4 text-[11px] text-zinc-500 font-bold">
                        <span>{formatSize(file.size)}</span>
                        <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            // --- STANDARD TABS ---
            <>
              {activeTab === "dashboard" && stats && (
                // --- TAB: DASHBOARD ---
                <div className="flex flex-col gap-8 flex-grow">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <h2 className="text-2xl font-black">Bonjour ! 👋</h2>
                      <p className={`text-sm mt-1 ${isDarkMode ? "text-zinc-400" : "text-zinc-500"}`}>Ravi de vous revoir sur votre espace cloud SUPFile.</p>
                    </div>
                  </div>

                  {/* 2 Grid: Quota Breakdown / Circular SVG & List */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Ring Quota widget */}
                    <div className={`p-6 rounded-3xl border border-solid flex flex-col items-center justify-center relative shadow-lg ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}>
                      <h3 className="text-sm font-bold text-zinc-400 mb-6 uppercase tracking-wider">Espace Disque Consommé</h3>
                      
                      {/* SVG Circular progress */}
                      <div className="relative w-44 h-44 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90">
                          {/* Background Circle */}
                          <circle cx="88" cy="88" r="70" className={`${isDarkMode ? "stroke-zinc-800" : "stroke-zinc-100"}`} strokeWidth="12" fill="transparent" />
                          {/* Colored segments or unified segment */}
                          <circle
                            cx="88"
                            cy="88"
                            r="70"
                            stroke="url(#indigoGrad)"
                            strokeWidth="12"
                            fill="transparent"
                            strokeDasharray={440}
                            strokeDashoffset={440 - (440 * Math.min(stats.quota.percent, 100)) / 100}
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-out"
                          />
                          <defs>
                            <linearGradient id="indigoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#6366f1" />
                              <stop offset="100%" stopColor="#8b5cf6" />
                            </linearGradient>
                          </defs>
                        </svg>
                        {/* Text Inside Ring */}
                        <div className="absolute text-center">
                          <p className="text-3xl font-black">{stats.quota.percent}%</p>
                          <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-extrabold mt-1">Utilisé</p>
                        </div>
                      </div>

                      <div className="text-center mt-6">
                        <p className="text-lg font-black">{formatSize(stats.quota.used)}</p>
                        <p className="text-xs text-zinc-400 mt-1">sur une limite totale de {formatSize(stats.quota.limit)}</p>
                      </div>
                    </div>

                    {/* Breakdown list widget */}
                    <div className={`p-6 rounded-3xl border border-solid flex flex-col justify-between shadow-lg lg:col-span-2 ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}>
                      <h3 className="text-sm font-bold text-zinc-400 mb-4 uppercase tracking-wider">Répartition de stockage</h3>
                      
                      <div className="flex flex-col gap-4">
                        {/* Images */}
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="flex items-center gap-2"><Icons.Image /> Images</span>
                            <span>{formatSize(stats.breakdown.image)}</span>
                          </div>
                          <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDarkMode ? "bg-zinc-800" : "bg-zinc-100"}`}>
                            <div className="h-full bg-teal-400 rounded-full" style={{ width: `${stats.quota.used ? (stats.breakdown.image / stats.quota.used) * 100 : 0}%` }} />
                          </div>
                        </div>

                        {/* Vidéos */}
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="flex items-center gap-2"><Icons.Video /> Vidéos</span>
                            <span>{formatSize(stats.breakdown.video)}</span>
                          </div>
                          <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDarkMode ? "bg-zinc-800" : "bg-zinc-100"}`}>
                            <div className="h-full bg-violet-400 rounded-full" style={{ width: `${stats.quota.used ? (stats.breakdown.video / stats.quota.used) * 100 : 0}%` }} />
                          </div>
                        </div>

                        {/* Documents */}
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="flex items-center gap-2"><Icons.Doc /> Documents (PDF, MD, TXT, Office)</span>
                            <span>{formatSize(stats.breakdown.document)}</span>
                          </div>
                          <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDarkMode ? "bg-zinc-800" : "bg-zinc-100"}`}>
                            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${stats.quota.used ? (stats.breakdown.document / stats.quota.used) * 100 : 0}%` }} />
                          </div>
                        </div>

                        {/* Musiques */}
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="flex items-center gap-2"><Icons.Audio /> Fichiers Audio</span>
                            <span>{formatSize(stats.breakdown.audio)}</span>
                          </div>
                          <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDarkMode ? "bg-zinc-800" : "bg-zinc-100"}`}>
                            <div className="h-full bg-amber-400 rounded-full" style={{ width: `${stats.quota.used ? (stats.breakdown.audio / stats.quota.used) * 100 : 0}%` }} />
                          </div>
                        </div>

                        {/* Autres */}
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold mb-1">
                            <span className="flex items-center gap-2"><Icons.File /> Autres formats</span>
                            <span>{formatSize(stats.breakdown.other)}</span>
                          </div>
                          <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDarkMode ? "bg-zinc-800" : "bg-zinc-100"}`}>
                            <div className="h-full bg-zinc-400 rounded-full" style={{ width: `${stats.quota.used ? (stats.breakdown.other / stats.quota.used) * 100 : 0}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Recent Files Section */}
                  <div className={`p-6 rounded-3xl border border-solid shadow-lg ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}>
                    <h3 className="text-sm font-bold text-zinc-400 mb-6 uppercase tracking-wider">Fichiers récemment modifiés</h3>
                    {stats.recentFiles.length === 0 ? (
                      <div className="py-8 text-center border border-dashed border-zinc-800 rounded-2xl">
                        <p className="text-sm text-zinc-400">Aucun fichier importé pour l'instant. Allez dans "Mes fichiers" pour ajouter vos documents !</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto w-full">
                        <table className="w-full text-left text-sm border-collapse">
                          <thead>
                            <tr className={`border-b border-solid text-zinc-400 text-xs font-bold uppercase tracking-wider ${isDarkMode ? "border-zinc-800" : "border-zinc-200"}`}>
                              <th className="py-3 px-4">Nom</th>
                              <th className="py-3 px-4">Taille</th>
                              <th className="py-3 px-4">Type</th>
                              <th className="py-3 px-4">Importé le</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stats.recentFiles.map((file: any) => (
                              <tr key={file.id} className={`border-b border-solid hover:bg-zinc-800/10 transition-colors ${isDarkMode ? "border-zinc-900" : "border-zinc-100"}`}>
                                <td className="py-3 px-4 font-semibold flex items-center gap-3 overflow-hidden truncate max-w-[280px]">
                                  {getFileIcon(file.mimeType)}
                                  <span className="truncate cursor-pointer hover:underline" onClick={() => setPreviewFile(file)}>{file.name}</span>
                                </td>
                                <td className="py-3 px-4 text-zinc-500 font-bold">{formatSize(file.size)}</td>
                                <td className="py-3 px-4 text-zinc-400">{file.mimeType}</td>
                                <td className="py-3 px-4 text-zinc-400">{new Date(file.createdAt).toLocaleDateString()}</td>
                                <td className="py-3 px-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <a
                                      href={fileDownloadUrl(file.id)}
                                      className="p-1.5 hover:bg-zinc-800/30 rounded-lg text-zinc-400 hover:text-white"
                                      title="Télécharger"
                                    >
                                      <Icons.Download />
                                    </a>
                                    <button
                                      onClick={() => handleDeleteItem(file.id, "file")}
                                      className="p-1.5 hover:bg-rose-500/10 rounded-lg text-zinc-500 hover:text-rose-400 cursor-pointer"
                                      title="Supprimer"
                                    >
                                      <Icons.Trash />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "files" && (
                // --- TAB: MY FILES ---
                <div className="flex flex-col gap-6 flex-grow">
                  {viewingSharedFolder && (
                    <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-xs font-semibold text-indigo-300 flex items-center justify-between">
                      <span>Dossier partagé avec vous — lecture seule</span>
                      <button
                        type="button"
                        onClick={() => { setViewingSharedFolder(null); setCurrentFolderId("root"); }}
                        className="text-indigo-400 hover:underline cursor-pointer"
                      >
                        Retour à mon cloud
                      </button>
                    </div>
                  )}
                  {/* Title & Path Breadcrumbs */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-sm font-semibold flex-wrap">
                      <button
                        onClick={() => viewingSharedFolder ? setCurrentFolderId(viewingSharedFolder) : setCurrentFolderId("root")}
                        className="text-indigo-400 hover:underline cursor-pointer"
                      >
                        {viewingSharedFolder ? "Dossier partagé" : "Mon Cloud"}
                      </button>
                      {breadcrumbs.map((bc) => (
                        <span key={bc.id} className="flex items-center gap-2">
                          <Icons.ChevronRight />
                          <button
                            onClick={() => setCurrentFolderId(bc.id)}
                            className="text-indigo-400 hover:underline cursor-pointer"
                          >
                            {bc.name}
                          </button>
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-3">
                      {!viewingSharedFolder && (
                      <>
                      <button
                        onClick={() => setShowNewFolderModal(true)}
                        className="flex items-center px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-solid border-zinc-700 text-sm font-bold rounded-xl active:scale-[0.98] cursor-pointer"
                      >
                        <Icons.Plus />
                        Nouveau dossier
                      </button>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-sm font-bold rounded-xl active:scale-[0.98] cursor-pointer"
                      >
                        <Icons.Upload />
                        Uploader un fichier
                      </button>
                      </>
                      )}
                      <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        onChange={(e) => handleUploadFile(e.target.files)}
                      />
                    </div>
                  </div>

                  {/* Drag & Drop Upload Zone */}
                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    className={`flex flex-col flex-grow items-center justify-center border-2 border-dashed rounded-3xl p-8 relative transition-all duration-300 ${dragActive ? "border-indigo-500 bg-indigo-500/5" : "border-zinc-800 bg-transparent"} ${uploadProgress !== null ? "pointer-events-none" : ""}`}
                  >
                    {uploadProgress !== null ? (
                      // PROGRESS SCREEN
                      <div className="flex flex-col items-center w-full max-w-sm">
                        <div className="w-10 h-10 border-4 border-solid border-indigo-500 border-t-transparent rounded-full animate-spin mb-4" />
                        <p className="text-sm font-semibold truncate w-full text-center">Transfert de : {uploadFileName}</p>
                        <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden mt-3">
                          <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                        </div>
                        <span className="text-[11px] font-bold text-zinc-500 mt-1">{uploadProgress}%</span>
                      </div>
                    ) : folderContents.subfolders.length === 0 && folderContents.files.length === 0 ? (
                      // EMPTY FOLDER INSTRUCTIONS
                      <div className="flex flex-col items-center text-center max-w-sm pointer-events-none">
                        <div className="w-16 h-16 rounded-2xl bg-zinc-800/30 flex items-center justify-center text-indigo-400 mb-4">
                          <Icons.Upload />
                        </div>
                        <h4 className="text-md font-bold">Glissez-déposez des fichiers ici</h4>
                        <p className="text-xs text-zinc-400 mt-2">ou cliquez sur "Uploader un fichier". Limite de quota par utilisateur : 30 Go.</p>
                      </div>
                    ) : (
                      // GRID CONTENT
                      <div className="w-full h-full flex flex-col justify-start">
                        {explorerLoading ? (
                          <div className="flex justify-center items-center py-16">
                            <div className="w-10 h-10 border-4 border-solid border-indigo-500 border-t-transparent rounded-full animate-spin" />
                          </div>
                        ) : (
                          <div className="flex flex-col gap-6 w-full">
                            {/* Directories sub-grid */}
                            {folderContents.subfolders.length > 0 && (
                              <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">Dossiers</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                  {folderContents.subfolders.map((folder: any) => (
                                    <div
                                      key={folder.id}
                                      className={`p-4 rounded-2xl border border-solid flex items-center justify-between cursor-pointer hover:shadow-lg transition-all group ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/60" : "bg-white border-zinc-200 hover:bg-zinc-50"}`}
                                      onClick={() => setCurrentFolderId(folder.id)}
                                    >
                                      <div className="flex items-center gap-3 overflow-hidden pr-2">
                                        <Icons.Folder />
                                        <span className="font-semibold text-sm truncate">{folder.name}</span>
                                      </div>
                                      
                                      {/* Hover Action buttons */}
                                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRenameItem({ id: folder.id, type: "folder", name: folder.name });
                                            setRenameNewName(folder.name);
                                          }}
                                          className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white cursor-pointer"
                                          title="Renommer"
                                        >
                                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                          </svg>
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setInternalShareFolderId(folder.id);
                                            // share folder trigger
                                            const email = prompt("Entrez l'adresse email de l'utilisateur avec qui partager ce dossier :");
                                            if (email && email.trim()) {
                                              fetch(`${API_BASE}/shares/internal`, {
                                                method: "POST",
                                                headers: {
                                                  "Content-Type": "application/json",
                                                  Authorization: `Bearer ${localStorage.getItem("supfile_token")}`
                                                },
                                                body: JSON.stringify({ folderId: folder.id, email: email.trim() })
                                              }).then(async (r) => {
                                                if (r.ok) alert("Dossier partagé en interne !");
                                                else {
                                                  const d = await r.json();
                                                  alert(d.message || "Erreur de partage");
                                                }
                                              });
                                            }
                                          }}
                                          className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white cursor-pointer"
                                          title="Partager en interne"
                                        >
                                          <Icons.Share className="w-4 h-4" />
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (confirm("Télécharger l'intégralité du dossier sous format ZIP ?")) {
                                              window.open(`${API_BASE}/folders/${folder.id}/zip?access_token=${localStorage.getItem("supfile_token")}`);
                                            }
                                          }}
                                          className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white cursor-pointer"
                                          title="Télécharger ZIP"
                                        >
                                          <Icons.Download className="w-4 h-4" />
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteItem(folder.id, "folder");
                                          }}
                                          className="p-1 hover:bg-rose-500/10 rounded text-zinc-500 hover:text-rose-400 cursor-pointer"
                                          title="Supprimer"
                                        >
                                          <Icons.Trash className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Files sub-grid */}
                            {folderContents.files.length > 0 && (
                              <div>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">Fichiers</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                  {folderContents.files.map((file: any) => (
                                    <div
                                      key={file.id}
                                      className={`p-4 rounded-2xl border border-solid flex flex-col justify-between cursor-pointer hover:shadow-lg transition-all group relative ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/60" : "bg-white border-zinc-200 hover:bg-zinc-50"}`}
                                      onClick={() => setPreviewFile(file)}
                                    >
                                      <div className="flex items-center gap-3 overflow-hidden pr-6">
                                        {getFileIcon(file.mimeType)}
                                        <span className="font-semibold text-sm truncate">{file.name}</span>
                                      </div>

                                      <div className="flex items-center justify-between mt-6 text-[10px] text-zinc-500 font-bold">
                                        <span>{formatSize(file.size)}</span>
                                        <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                                      </div>

                                      {/* Actions overlays */}
                                      <div className="absolute top-2 right-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRenameItem({ id: file.id, type: "file", name: file.name });
                                            setRenameNewName(file.name);
                                          }}
                                          className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white cursor-pointer"
                                          title="Renommer"
                                        >
                                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                          </svg>
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setPublicShareItem({ id: file.id, type: "file", name: file.name });
                                          }}
                                          className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white cursor-pointer"
                                          title="Créer un lien de partage"
                                        >
                                          <Icons.Share className="w-3.5 h-3.5" />
                                        </button>
                                        <a
                                          href={fileDownloadUrl(file.id)}
                                          onClick={(e) => e.stopPropagation()}
                                          className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-white"
                                          title="Télécharger"
                                        >
                                          <Icons.Download className="w-3.5 h-3.5" />
                                        </a>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteItem(file.id, "file");
                                          }}
                                          className="p-1 hover:bg-rose-500/10 rounded text-zinc-500 hover:text-rose-400 cursor-pointer"
                                          title="Supprimer"
                                        >
                                          <Icons.Trash className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "shared" && (
                // --- TAB: SHARED CONTENT ---
                <div className="flex flex-col gap-8 flex-grow">
                  <div>
                    <h2 className="text-xl font-bold">Fichiers & dossiers partagés</h2>
                    <p className={`text-sm mt-1 ${isDarkMode ? "text-zinc-400" : "text-zinc-500"}`}>Gérez vos partages externes et accédez aux partages de vos collaborateurs.</p>
                  </div>

                  {/* Grid 2 zones: Shared with me / My links */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Partage interne (Shared with me) */}
                    <div className={`p-6 rounded-3xl border border-solid shadow-lg flex flex-col ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}>
                      <h3 className="text-sm font-bold text-zinc-400 mb-4 uppercase tracking-wider">Reçus de mes collaborateurs</h3>
                      {internalShares.length === 0 ? (
                        <div className="py-8 text-center border border-dashed border-zinc-800 rounded-2xl flex-grow flex items-center justify-center">
                          <p className="text-xs text-zinc-500 font-bold">Aucun dossier partagé avec vous pour le moment.</p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 overflow-y-auto max-h-[350px] pr-1">
                          {internalShares.map((share) => (
                            <div
                              key={share.shareId}
                              onClick={() => {
                                setViewingSharedFolder(share.folderId);
                                setCurrentFolderId(share.folderId);
                                setActiveTab("files");
                              }}
                              className={`p-4 rounded-xl border border-solid flex items-center justify-between cursor-pointer hover:shadow-md transition-all active:scale-[0.98] ${isDarkMode ? "bg-zinc-950/40 border-zinc-850 hover:border-zinc-700" : "bg-zinc-50 border-zinc-200 hover:bg-zinc-100"}`}
                            >
                              <div className="flex items-center gap-3 overflow-hidden">
                                <Icons.Folder className="w-5 h-5 text-indigo-400" />
                                <div className="overflow-hidden">
                                  <p className="font-semibold text-sm truncate">{share.name}</p>
                                  <p className="text-[10px] text-zinc-500 font-bold mt-1">Propriétaire : {share.ownerEmail}</p>
                                </div>
                              </div>
                              <Icons.ChevronRight />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Liens publics créés */}
                    <div className={`p-6 rounded-3xl border border-solid shadow-lg flex flex-col ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}>
                      <h3 className="text-sm font-bold text-zinc-400 mb-4 uppercase tracking-wider">Mes liens de partage publics</h3>
                      {publicLinks.length === 0 ? (
                        <div className="py-8 text-center border border-dashed border-zinc-800 rounded-2xl flex-grow flex items-center justify-center">
                          <p className="text-xs text-zinc-500 font-bold">Vous n'avez créé aucun lien de partage public.</p>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 overflow-y-auto max-h-[350px] pr-1">
                          {publicLinks.map((link) => (
                            <div
                              key={link.id}
                              className={`p-4 rounded-xl border border-solid flex items-center justify-between ${isDarkMode ? "bg-zinc-950/40 border-zinc-850" : "bg-zinc-50 border-zinc-200"}`}
                            >
                              <div className="overflow-hidden pr-3">
                                <div className="flex items-center gap-2">
                                  {link.type === "file" ? <Icons.File className="w-4 h-4 text-zinc-400" /> : <Icons.Folder className="w-4 h-4 text-indigo-400" />}
                                  <span className="font-semibold text-sm truncate">{link.name}</span>
                                </div>
                                <div className="flex items-center gap-3 mt-1.5 text-[10px] text-zinc-500 font-bold">
                                  {link.hasPassword && <span className="flex items-center text-amber-500"><Icons.Key /> Protégé</span>}
                                  {link.expiresAt && <span>Expire le : {new Date(link.expiresAt).toLocaleDateString()}</span>}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 flex-shrink-0">
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(`${window.location.origin}/s/${link.id}`);
                                    alert("Lien copié dans le presse-papiers !");
                                  }}
                                  className="px-2.5 py-1.5 bg-zinc-800 text-zinc-300 hover:text-white rounded-lg text-xs font-bold border border-solid border-zinc-700 cursor-pointer"
                                >
                                  Copier
                                </button>
                                <button
                                  onClick={() => handleDeletePublicLink(link.id)}
                                  className="p-1.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded-lg cursor-pointer"
                                  title="Supprimer le partage"
                                >
                                  <Icons.Trash />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "trash" && (
                // --- TAB: TRASH ---
                <div className="flex flex-col gap-6 flex-grow">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold">Corbeille</h2>
                      <p className="text-sm text-zinc-500 mt-1">Les fichiers supprimés restent conservés ici. Videz la corbeille pour libérer définitivement de l'espace.</p>
                    </div>

                    {(trashContents.folders.length > 0 || trashContents.files.length > 0) && (
                      <button
                        onClick={handleEmptyTrash}
                        className="flex items-center px-4 py-2 bg-rose-600 hover:bg-rose-500 text-sm font-bold rounded-xl text-white shadow-lg shadow-rose-600/20 active:scale-[0.98] cursor-pointer"
                      >
                        <Icons.Trash />
                        Vider la corbeille
                      </button>
                    )}
                  </div>

                  {trashContents.folders.length === 0 && trashContents.files.length === 0 ? (
                    <div className="flex-grow flex flex-col items-center justify-center py-20 text-center border-2 border-dashed border-zinc-800 rounded-3xl">
                      <div className="w-16 h-16 rounded-2xl bg-zinc-800/20 flex items-center justify-center text-zinc-500 mb-4">
                        <Icons.Trash />
                      </div>
                      <h4 className="text-md font-bold">Votre corbeille est vide</h4>
                      <p className="text-xs text-zinc-500 mt-1">Tout est propre ! Aucun fichier supprimé.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Folders in Trash */}
                      {trashContents.folders.map((folder: any) => (
                        <div
                          key={folder.id}
                          className={`p-4 rounded-2xl border border-solid flex flex-col justify-between relative group ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <Icons.Folder className="w-6 h-6 text-zinc-500" />
                            <span className="font-semibold text-sm truncate">{folder.name}</span>
                          </div>
                          <div className="flex items-center justify-between mt-6">
                            <span className="text-[10px] text-zinc-500 font-bold">Supprimé le {new Date(folder.deletedAt).toLocaleDateString()}</span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleRestore(folder.id, "folder")}
                                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold rounded-lg border border-solid border-zinc-700 text-indigo-400 cursor-pointer"
                              >
                                Restaurer
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Files in Trash */}
                      {trashContents.files.map((file: any) => (
                        <div
                          key={file.id}
                          className={`p-4 rounded-2xl border border-solid flex flex-col justify-between relative group ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            {getFileIcon(file.mimeType)}
                            <span className="font-semibold text-sm truncate text-zinc-400">{file.name}</span>
                          </div>
                          <div className="flex items-center justify-between mt-6">
                            <span className="text-[10px] text-zinc-500 font-bold">{formatSize(file.size)}</span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => handleRestore(file.id, "file")}
                                className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold rounded-lg border border-solid border-zinc-700 text-indigo-400 cursor-pointer"
                              >
                                Restaurer
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === "settings" && (
                // --- TAB: SETTINGS ---
                <div className="flex flex-col gap-8 flex-grow max-w-2xl">
                  <div>
                    <h2 className="text-xl font-bold">Paramètres de compte</h2>
                    <p className="text-sm text-zinc-500 mt-1">Personnalisez vos informations d'identité, votre avatar et changez votre mot de passe.</p>
                  </div>

                  {(settingsSuccess || settingsError) && (
                    <div className={`p-4 rounded-2xl text-sm font-semibold border border-solid ${settingsSuccess ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-rose-500/10 border-rose-500/20 text-rose-400"}`}>
                      {settingsSuccess || settingsError}
                    </div>
                  )}

                  {/* Form 1: Identity */}
                  <div className={`p-6 rounded-3xl border border-solid shadow-lg ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}>
                    <h3 className="text-md font-bold mb-6">Informations personnelles</h3>
                    <form onSubmit={handleUpdateSettings} className="flex flex-col gap-5">
                      {/* Avatar Picker */}
                      <div>
                        <label className="block text-xs font-bold text-zinc-400 mb-2 uppercase">Avatar du profil</label>
                        <div className="flex items-center gap-4 flex-wrap">
                          <img
                            src={settingsAvatar}
                            alt="avatar selection"
                            className="w-14 h-14 rounded-2xl border-2 border-solid border-indigo-500 bg-zinc-800"
                          />
                          <div className="flex gap-2">
                            {PREDEFINED_AVATARS.map((av) => (
                              <img
                                key={av}
                                src={av}
                                alt="option"
                                onClick={() => setSettingsAvatar(av)}
                                className={`w-10 h-10 rounded-xl cursor-pointer bg-zinc-800 hover:scale-105 active:scale-95 transition-all ${settingsAvatar === av ? "border-2 border-solid border-indigo-500" : "border border-solid border-transparent"}`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Email input */}
                      <div>
                        <label className="block text-xs font-bold text-zinc-400 mb-2 uppercase">Adresse e-mail</label>
                        <input
                          type="email"
                          required
                          value={settingsEmail}
                          onChange={(e) => setSettingsEmail(e.target.value)}
                          className={`w-full px-4 py-2.5 rounded-xl border border-solid text-sm outline-none transition-all ${isDarkMode ? "bg-zinc-950 border-zinc-800 text-white focus:border-indigo-500" : "bg-zinc-100 border-zinc-200 text-zinc-900 focus:bg-white focus:border-indigo-500"}`}
                        />
                      </div>

                      <button
                        type="submit"
                        className="self-start px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 font-bold text-sm rounded-xl active:scale-[0.98] cursor-pointer"
                      >
                        Sauvegarder les modifications
                      </button>
                    </form>
                  </div>

                  {/* Form 2: Password changer */}
                  <div className={`p-6 rounded-3xl border border-solid shadow-lg ${isDarkMode ? "bg-zinc-900/30 border-zinc-800/80" : "bg-white border-zinc-200"}`}>
                    <h3 className="text-md font-bold mb-6">Modifier le mot de passe</h3>
                    <form onSubmit={handleUpdatePassword} className="flex flex-col gap-4">
                      <div>
                        <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase">Ancien mot de passe</label>
                        <input
                          type="password"
                          required
                          value={settingsOldPassword}
                          onChange={(e) => setSettingsOldPassword(e.target.value)}
                          placeholder="••••••••"
                          className={`w-full px-4 py-2.5 rounded-xl border border-solid text-sm outline-none transition-all ${isDarkMode ? "bg-zinc-950 border-zinc-800 text-white focus:border-indigo-500" : "bg-zinc-100 border-zinc-200 text-zinc-900 focus:bg-white"}`}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase">Nouveau mot de passe</label>
                        <input
                          type="password"
                          required
                          value={settingsNewPassword}
                          onChange={(e) => setSettingsNewPassword(e.target.value)}
                          placeholder="••••••••"
                          className={`w-full px-4 py-2.5 rounded-xl border border-solid text-sm outline-none transition-all ${isDarkMode ? "bg-zinc-950 border-zinc-800 text-white focus:border-indigo-500" : "bg-zinc-100 border-zinc-200 text-zinc-900 focus:bg-white"}`}
                        />
                      </div>

                      <button
                        type="submit"
                        className="self-start px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 border border-solid border-zinc-700 font-bold text-sm rounded-xl active:scale-[0.98] cursor-pointer"
                      >
                        Mettre à jour le mot de passe
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* --- ALL MODALS --- */}

      {/* Modal: New Folder */}
      {showNewFolderModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-sm p-6 rounded-3xl border border-solid shadow-2xl ${isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-900"}`}>
            <h3 className="text-lg font-bold mb-4">Créer un nouveau dossier</h3>
            <form onSubmit={handleCreateFolder} className="flex flex-col gap-4">
              <input
                type="text"
                required
                autoFocus
                placeholder="Nom du dossier"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border border-solid text-sm outline-none ${isDarkMode ? "bg-zinc-950 border-zinc-800 text-white focus:border-indigo-500" : "bg-zinc-100 border-zinc-200 focus:bg-white focus:border-indigo-500"}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewFolderModal(false)}
                  className="px-4 py-2 text-xs font-bold hover:underline cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold rounded-lg text-white"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Rename Item */}
      {renameItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-sm p-6 rounded-3xl border border-solid shadow-2xl ${isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-900"}`}>
            <h3 className="text-lg font-bold mb-4">Renommer l'élément</h3>
            <form onSubmit={handleRename} className="flex flex-col gap-4">
              <input
                type="text"
                required
                autoFocus
                value={renameNewName}
                onChange={(e) => setRenameNewName(e.target.value)}
                className={`w-full px-4 py-2.5 rounded-xl border border-solid text-sm outline-none ${isDarkMode ? "bg-zinc-950 border-zinc-800 text-white focus:border-indigo-500" : "bg-zinc-100 border-zinc-200 focus:bg-white"}`}
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameItem(null)}
                  className="px-4 py-2 text-xs font-bold hover:underline cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold rounded-lg text-white"
                >
                  Confirmer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Generate Public Share Link */}
      {publicShareItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`w-full max-w-sm p-6 rounded-3xl border border-solid shadow-2xl ${isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-900"}`}>
            <h3 className="text-lg font-bold mb-1">Partager l'élément</h3>
            <p className="text-xs text-zinc-500 mb-4 truncate font-semibold">Création d'un lien d'accès public pour : {publicShareItem.name}</p>
            
            <form onSubmit={handleCreatePublicShare} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase">Mot de passe optionnel</label>
                <input
                  type="password"
                  placeholder="Laisser vide pour un accès libre"
                  value={publicSharePassword}
                  onChange={(e) => setPublicSharePassword(e.target.value)}
                  className={`w-full px-4 py-2 rounded-xl border border-solid text-sm outline-none ${isDarkMode ? "bg-zinc-950 border-zinc-800 focus:border-indigo-500" : "bg-zinc-100 border-zinc-200"}`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase">Date d'expiration optionnelle</label>
                <input
                  type="datetime-local"
                  value={publicShareExpiry}
                  onChange={(e) => setPublicShareExpiry(e.target.value)}
                  className={`w-full px-4 py-2 rounded-xl border border-solid text-sm outline-none ${isDarkMode ? "bg-zinc-950 border-zinc-800 focus:border-indigo-500 text-white" : "bg-zinc-100 border-zinc-200 text-zinc-800"}`}
                />
              </div>

              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setPublicShareItem(null)}
                  className="px-4 py-2 text-xs font-bold hover:underline cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold rounded-lg text-white"
                >
                  Générer le lien
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Full Preview Modal / Visionneuse intégrée */}
      {previewFile && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6" onClick={() => setPreviewFile(null)}>
          <div
            className={`w-full max-w-4xl p-6 rounded-3xl border border-solid shadow-2xl relative flex flex-col max-h-[85vh] ${isDarkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-white border-zinc-200 text-zinc-900"}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-solid border-zinc-800 mb-4 flex-shrink-0">
              <div className="overflow-hidden pr-8">
                <h3 className="font-extrabold text-lg truncate">{previewFile.name}</h3>
                <p className="text-xs text-zinc-500 font-bold mt-1">Format : {previewFile.mimeType} • Taille : {formatSize(previewFile.size)}</p>
              </div>
              <button
                onClick={() => setPreviewFile(null)}
                className="p-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Media Viewer Component */}
            <div className="flex-grow overflow-auto flex items-center justify-center min-h-[300px] bg-black/20 rounded-2xl p-4">
              {previewFile.mimeType.startsWith("image/") ? (
                <img
                  src={fileStreamUrl(previewFile.id)}
                  alt={previewFile.name}
                  className="max-w-full max-h-[50vh] object-contain rounded-lg"
                />
              ) : previewFile.mimeType.startsWith("video/") ? (
                <video
                  controls
                  autoPlay
                  src={fileStreamUrl(previewFile.id)}
                  className="max-w-full max-h-[50vh] rounded-lg shadow-lg"
                />
              ) : previewFile.mimeType.startsWith("audio/") ? (
                <audio
                  controls
                  autoPlay
                  src={fileStreamUrl(previewFile.id)}
                  className="w-full max-w-md"
                />
              ) : previewFile.mimeType === "application/pdf" ? (
                <iframe
                  src={`${fileStreamUrl(previewFile.id)}#toolbar=0`}
                  className="w-full h-[55vh] rounded-lg border-0"
                />
              ) : previewFile.mimeType.startsWith("text/") || previewFile.mimeType === "application/json" ? (
                // Text preview component
                <iframe
                  src={fileStreamUrl(previewFile.id)}
                  className={`w-full h-[55vh] rounded-lg border-0 p-4 font-mono text-sm ${isDarkMode ? "bg-zinc-950 text-emerald-400" : "bg-zinc-100 text-zinc-950"}`}
                />
              ) : (
                // Non previewable generic card
                <div className="text-center py-10 max-w-sm">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-800/40 flex items-center justify-center text-zinc-500 mx-auto mb-4">
                    <Icons.File className="w-10 h-10" />
                  </div>
                  <h5 className="font-bold">Aperçu indisponible</h5>
                  <p className="text-xs text-zinc-500 mt-2">Le format de ce fichier ne permet pas de prévisualisation directe. Téléchargez-le pour le consulter.</p>
                </div>
              )}
            </div>

            {/* Footer actions */}
            <div className="pt-4 border-t border-solid border-zinc-800 mt-4 flex justify-end gap-2 flex-shrink-0">
              <a
                href={fileDownloadUrl(previewFile.id)}
                className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-bold rounded-lg text-white"
              >
                <Icons.Download />
                Télécharger
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
