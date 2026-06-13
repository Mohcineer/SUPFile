"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

export default function PublicSharePage() {
  const params = useParams();
  const shareId = params.id as string;

  const [metadata, setMetadata] = useState<any>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE}/shares/public/${shareId}/metadata`);
        if (res.ok) {
          setMetadata(await res.json());
        } else {
          const data = await res.json();
          setError(data.message || "Lien invalide ou expiré");
        }
      } catch {
        setError("Impossible de contacter le serveur");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [shareId]);

  const handleDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    setDownloading(true);
    setError("");
    try {
      if (metadata?.hasPassword) {
        const verify = await fetch(`${API_BASE}/shares/public/${shareId}/verify`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        });
        if (!verify.ok) {
          const data = await verify.json();
          setError(data.message || "Mot de passe incorrect");
          setDownloading(false);
          return;
        }
      }

      const url = `${API_BASE}/shares/public/${shareId}/download${password ? `?password=${encodeURIComponent(password)}` : ""}`;
      window.location.href = url;
    } catch {
      setError("Erreur lors du téléchargement");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-white">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error && !metadata) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-white px-4">
        <div className="max-w-md text-center p-8 rounded-3xl border border-zinc-800 bg-zinc-900">
          <h1 className="text-xl font-bold text-rose-400 mb-2">Lien indisponible</h1>
          <p className="text-sm text-zinc-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-white px-4 font-sans">
      <div className="w-full max-w-md p-8 rounded-3xl border border-zinc-800 bg-zinc-900/80 shadow-2xl">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-extrabold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
            SUPFile
          </h1>
          <p className="text-xs text-zinc-500 mt-1 font-bold uppercase tracking-wider">Partage public</p>
        </div>

        {metadata?.item && (
          <div className="p-4 rounded-2xl bg-zinc-950/50 border border-zinc-800 mb-6">
            <p className="text-xs text-zinc-500 font-bold uppercase mb-1">
              {metadata.type === "file" ? "Fichier" : "Dossier"}
            </p>
            <p className="font-bold truncate">{metadata.item.name}</p>
            {metadata.type === "file" && (
              <p className="text-xs text-zinc-500 mt-2">
                {(metadata.item.size / 1024 / 1024).toFixed(2)} Mo • {metadata.item.mimeType}
              </p>
            )}
            {metadata.expiresAt && (
              <p className="text-xs text-amber-500 mt-2 font-bold">
                Expire le {new Date(metadata.expiresAt).toLocaleString("fr-FR")}
              </p>
            )}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleDownload} className="flex flex-col gap-4">
          {metadata?.hasPassword && (
            <div>
              <label className="block text-xs font-bold text-zinc-400 mb-1.5 uppercase">
                Mot de passe requis
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-950 text-sm outline-none focus:border-indigo-500"
                placeholder="••••••••"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={downloading}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-bold transition-colors disabled:opacity-50"
          >
            {downloading ? "Préparation..." : metadata?.type === "folder" ? "Télécharger le dossier (ZIP)" : "Télécharger le fichier"}
          </button>
        </form>

        <p className="text-center text-xs text-zinc-600 mt-6">
          <a href="/" className="hover:text-indigo-400 transition-colors">
            Créer un compte SUPFile →
          </a>
        </p>
      </div>
    </div>
  );
}
