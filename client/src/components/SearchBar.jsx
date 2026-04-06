import React, { useState } from 'react';
import api from '../api';
import { formatDistanceToNow } from 'date-fns';

export default function SearchBar({ roomId }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const search = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/rooms/${roomId}/search?q=${encodeURIComponent(query)}`);
      setResults(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border-b border-gray-700 bg-gray-800/50 p-3">
      <form onSubmit={search} className="flex gap-2">
        <input
          className="flex-1 bg-gray-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Semantic search messages..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg text-sm transition disabled:opacity-50"
        >
          {loading ? '...' : 'Search'}
        </button>
      </form>

      {results.length > 0 && (
        <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
          {results.map((r) => (
            <div key={r.id} className="bg-gray-700 rounded-lg px-3 py-2 text-sm">
              <span className="text-indigo-400 font-medium">{r.username}: </span>
              <span>{r.content}</span>
              <span className="text-xs text-gray-500 ml-2">
                {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
