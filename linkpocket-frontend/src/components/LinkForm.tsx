import { useState, FormEvent } from "react";

interface LinkFormProps {
  onSubmit: (data: { title: string; url: string; tag?: string }) => void;
  onCancel: () => void;
}

export default function LinkForm({ onSubmit, onCancel }: LinkFormProps) {
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [tag, setTag] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError("Please enter a URL.");
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(trimmedUrl)
      ? trimmedUrl
      : `https://${trimmedUrl}`;

    onSubmit({
      title: title.trim() || normalizedUrl,
      url: normalizedUrl,
      tag: tag.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">
          URL
        </label>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://apple.com"
          autoFocus
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5EA] rounded-[10px] text-[#1D1D1F] placeholder-[#6E6E73]/60 focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">
          Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Apple Design Resources"
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5EA] rounded-[10px] text-[#1D1D1F] placeholder-[#6E6E73]/60 focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-[#6E6E73] mb-1.5">
          Tag <span className="text-[#6E6E73]/60">(optional)</span>
        </label>
        <input
          type="text"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          placeholder="Design, Reading, Tools"
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E5EA] rounded-[10px] text-[#1D1D1F] placeholder-[#6E6E73]/60 focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15"
        />
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] rounded-[10px] transition-colors cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 text-sm font-medium bg-[#0071E3] hover:bg-[#0077ED] text-white rounded-[10px] transition-colors cursor-pointer"
        >
          Save Link
        </button>
      </div>
    </form>
  );
}
