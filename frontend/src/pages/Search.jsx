import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSearchPhotos } from '../hooks/usePhotos';
import MasonryGrid from '../components/MasonryGrid';

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const { data: photos, isLoading } = useSearchPhotos(query);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q) setQuery(q);
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) setSearchParams({ q: query.trim() });
  };

  return (
    <div className="page-enter">
      <div className="page-header">
        <h1>Search</h1>
        <p>Find photos by tags, people, cameras, or keywords</p>
      </div>
      <form onSubmit={handleSearch} style={{ maxWidth: 600, marginBottom: 'var(--space-2xl)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
          <input className="input" placeholder="Search..." value={query} onChange={(e) => setQuery(e.target.value)} autoFocus />
          <button className="btn btn-gold" type="submit">Search</button>
        </div>
      </form>
      {!query ? (
        <div className="empty-state"><div className="empty-state-icon">⌕</div><h3>Start searching</h3><p>Type keywords to search across your photos.</p></div>
      ) : isLoading ? (
        <div className="spinner-center"><div className="spinner" /></div>
      ) : !photos?.length ? (
        <div className="empty-state"><h3>No results</h3></div>
      ) : (
        <><p className="text-sm text-muted" style={{ marginBottom: 'var(--space-lg)' }}>Found {photos.length} results</p><MasonryGrid photos={photos} /></>
      )}
    </div>
  );
}
