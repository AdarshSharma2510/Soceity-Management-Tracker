import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api.js';
import { CATEGORIES } from '../../lib/format.js';

export default function CreateComplaint() {
  const nav = useNavigate();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) {
      setPhoto(null);
      setPhotoPreview(null);
      return;
    }
    setPhoto(f);
    setPhotoPreview(URL.createObjectURL(f));
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      let photoPath = null;
      if (photo) {
        const fd = new FormData();
        fd.append('file', photo);
        const up = await api.post('/uploads', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        photoPath = up.data.filename;
      }
      const { data } = await api.post('/complaints', {
        category,
        description,
        photo_path: photoPath,
      });
      nav(`/complaints/${data.id}`);
    } catch (e) {
      setErr(e?.response?.data?.detail || 'Could not create complaint');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Create Complaint</h1>
      <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 space-y-4">
        {err && <div className="bg-red-50 text-red-700 text-sm rounded p-2">{err}</div>}

        <label className="block text-sm">
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="mt-1 w-full border rounded px-3 py-2"
          >
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>

        <label className="block text-sm">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={5}
            className="mt-1 w-full border rounded px-3 py-2"
            placeholder="Describe the issue…"
          />
        </label>

        <label className="block text-sm">
          Photo (optional)
          <input
            type="file"
            accept="image/*"
            onChange={onFile}
            className="mt-1 w-full text-sm"
          />
        </label>

        {photoPreview && (
          <img src={photoPreview} alt="preview" className="max-h-48 rounded border" />
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded disabled:opacity-60"
        >
          {busy ? 'Submitting…' : 'Submit complaint'}
        </button>
      </form>
    </div>
  );
}
