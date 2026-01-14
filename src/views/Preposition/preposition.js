import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import '../Transformations/transformations.css';
import '../WordList/wordList.css';
import './preposition.css';
import useIndexedDB from '../../hooks/useIndexedDB';
import DropdownMenu from '../../components/DropdownMenu';

export default function Preposition({ onBack, onNavigate }) {
  const { getAllPrepositions, addPreposition, updatePreposition, deletePreposition, importPrepositions } = useIndexedDB();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightPreps, setHighlightPreps] = useState(true);

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [newPrep, setNewPrep] = useState('');
  const [newTranslation, setNewTranslation] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editPrep, setEditPrep] = useState('');
  const [editTranslation, setEditTranslation] = useState('');
  const newTranslationRef = useRef(null);
  const editTranslationRef = useRef(null);

  const PREPOSITIONS = useMemo(() => [
    'about','above','across','after','against','along','among','around','as','at','before','behind','below','beneath','beside','besides','between','beyond','by','concerning','considering','despite','down','during','except','for','from','in','inside','into','like','near','of','off','on','onto','out','outside','over','past','regarding','round','since','through','throughout','to','toward','towards','under','underneath','unlike','until','up','upon','with','within','without'
  ], []);

  const prepRegex = useMemo(() => new RegExp(`(^|\\b)(${PREPOSITIONS.join('|')})(\\b|$)`, 'gi'), [PREPOSITIONS]);

  const renderHighlighted = useCallback((text) => {
    const str = String(text || '');
    if (!highlightPreps || !str) return str;
    const result = [];
    let lastIndex = 0;
    let match;
    prepRegex.lastIndex = 0; // aseguramos empezar desde el principio
    while ((match = prepRegex.exec(str)) !== null) {
      const start = match.index;
      const end = prepRegex.lastIndex;
      // texto previo
      if (start > lastIndex) {
        result.push(str.slice(lastIndex, start));
      }
      // la coincidencia completa
      const matchedText = str.slice(start, end);
      result.push(<span key={start} className="highlight-prep">{matchedText}</span>);
      lastIndex = end;
    }
    // resto del texto
    if (lastIndex < str.length) {
      result.push(str.slice(lastIndex));
    }
    return result;
  }, [highlightPreps, prepRegex]);

  // (Se elimina la persistencia de preposición personalizada)

  const refresh = useCallback(() => {
    getAllPrepositions(list => {
      setData(list);
      setLoading(false);
      const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      if (page > totalPages) setPage(totalPages);
    });
  }, [getAllPrepositions, page]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleAdd = () => {
    const p = newPrep.trim();
    const t = newTranslation.trim();
    if (!p || !t) return;
    addPreposition(p, t, ok => {
      if (!ok) { setError('Error al agregar'); return; }
      setError(null);
      setNewPrep('');
      setNewTranslation('');
      setPage(1);
      refresh();
    });
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setEditPrep(row.preposition || '');
    setEditTranslation(row.translation || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditPrep('');
    setEditTranslation('');
  };

  const saveEdit = () => {
    const p = editPrep.trim();
    const t = editTranslation.trim();
    if (!p || !t) { alert('Completa Preposition y Translation'); return; }
    updatePreposition({ id: editingId, preposition: p, translation: t }, ok => {
      if (!ok) { setError('Error al guardar'); return; }
      setError(null);
      cancelEdit();
      refresh();
    });
  };

  const handleDelete = (id) => { deletePreposition(id, () => refresh()); };

  const filtered = data.filter(item => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (item.preposition || '').toLowerCase().includes(q) || (item.translation || '').toLowerCase().includes(q);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const startIndex = (page - 1) * PAGE_SIZE;
  const pageSlice = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const prev = () => { if (page > 1) setPage(p => p - 1); };
  const next = () => { if (page < totalPages) setPage(p => p + 1); };
  const onSearchChange = (e) => { setSearchTerm(e.target.value); setPage(1); };

  // Export JSON
  const exportToJSON = () => {
    const mapped = data.map(item => ({
      preposition: item.preposition || '',
      translation: item.translation || ''
    }));
    const dataStr = JSON.stringify(mapped, null, 2);
    const uri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const name = `prepositions_${new Date().toISOString().split('T')[0]}.json`;
    const a = document.createElement('a');
    a.setAttribute('href', uri);
    a.setAttribute('download', name);
    a.click();
  };

  // Import JSON
  const importFromJSON = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const json = JSON.parse(ev.target.result);
          if (!Array.isArray(json)) { alert('El JSON debe ser un array'); return; }
          importPrepositions(json, (ok) => {
            if (ok) { refresh(); setPage(1); alert('Importación completada'); }
            else { alert('Error importando Prepositions'); }
          });
        } catch {
          alert('Formato JSON inválido');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <div className="transformations-wrapper">
      <div className="transformations-header">
        <div className="transformations-header-left">
          <DropdownMenu onNavigate={onNavigate} currentPage="prepositions" />
        </div>
        <button className="transformations-back" onClick={onBack}>← Back to Menu</button>
        <h1 className="transformations-title">Prepositions</h1>
      </div>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <>
          <div className="search-section" style={{marginBottom:12}}>
            <div className="search-container">
              <input
                type="text"
                placeholder="Search by preposition or translation..."
                value={searchTerm}
                onChange={onSearchChange}
                className="search-input"
              />
              <span className="search-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="6" />
                  <line x1="15" y1="15" x2="20" y2="20" />
                </svg>
              </span>
            </div>
            <div className="search-results-info">
              {searchTerm && (
                <p className="search-results">
                  {filtered.length} item{filtered.length !== 1 ? 's' : ''} found for "{searchTerm}"
                </p>
              )}
            </div>
          </div>

          <div className="preposition-controls">
            <label className="toggle-highlight">
              <input type="checkbox" checked={highlightPreps} onChange={(e)=>setHighlightPreps(e.target.checked)} />
              Highlight prepositions
            </label>
          </div>

          <div className="table-scroll-container">
          <table className="transformations-table preposition-view">
            <thead>
              <tr>
                <th className="prep-col" style={{textAlign:'center'}}>Preposition</th>
                <th className="translation-col" style={{textAlign:'center'}}>Translation</th>
                <th style={{width:'90px', textAlign:'center'}}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageSlice.length === 0 && (
                <tr><td colSpan={3} className="transformations-empty">No hay items</td></tr>
              )}
              {pageSlice.map(row => (
                <tr key={row.id}>
                  <td style={{textAlign:'center'}} data-label="Preposition">
                    {editingId === row.id ? (
                      <input
                        className="transformations-edit-input prep-input"
                        value={editPrep}
                        onChange={(e)=>setEditPrep(e.target.value)}
                        onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); editTranslationRef.current && editTranslationRef.current.focus(); } }}
                      />
                    ) : (
                      <span className="prep-text">{renderHighlighted(row.preposition.charAt(0).toUpperCase() + row.preposition.slice(1))}</span>
                    )}
                  </td>
                  <td style={{textAlign:'center'}} data-label="Translation">
                    {editingId === row.id ? (
                      <input
                        className="transformations-edit-input translation-input"
                        value={editTranslation}
                        onChange={(e)=>setEditTranslation(e.target.value)}
                        ref={editTranslationRef}
                      />
                    ) : (
                      row.translation.charAt(0).toUpperCase() + row.translation.slice(1)
                    )}
                  </td>
                  <td style={{textAlign:'center'}} data-label="Actions">
                    {editingId === row.id ? (
                      <div className="edit-actions">
                        <button className="save-button" onClick={saveEdit} title="Guardar">✓</button>
                        <button className="cancel-button" onClick={cancelEdit} title="Cancelar">✗</button>
                      </div>
                    ) : (
                      <div className="word-actions">
                        <button
                          onClick={() => startEdit(row)}
                          className="edit-button"
                          title="Editar"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="delete-button"
                          title="Eliminar"
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {/* New row */}
              <tr className="transformations-new-row">
                <td>
                  <input
                    className="transformations-new-input prep-input"
                    placeholder="Preposition"
                    value={newPrep}
                    onChange={(e)=>setNewPrep(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); newTranslationRef.current && newTranslationRef.current.focus(); } }}
                  />
                </td>
                <td>
                  <input
                    className="transformations-new-input translation-input"
                    placeholder="Translation"
                    value={newTranslation}
                    onChange={(e)=>setNewTranslation(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter') handleAdd(); }}
                    ref={newTranslationRef}
                  />
                </td>
                <td>
                  <button
                    className="transformations-add-btn"
                    disabled={!newPrep.trim() || !newTranslation.trim()}
                    onClick={handleAdd}
                  >Agregar</button>
                </td>
              </tr>
            </tbody>
          </table>
          </div>

          <div className="transformations-pagination">
            <button className="transformations-page-btn" disabled={page===1} onClick={prev}>Prev</button>
            <span className="transformations-page-info">Página {page} / {totalPages}</span>
            <button className="transformations-page-btn" disabled={page===totalPages} onClick={next}>Next</button>
          </div>
          <div className="export-buttons" style={{marginTop:16, display:'flex', justifyContent:'center', gap:12}}>
            <button className="export-button json" onClick={exportToJSON}>📄 Export JSON</button>
            <button className="import-button" onClick={importFromJSON}>📥 Import JSON</button>
          </div>
          {error && <div className="transformations-error">{error}</div>}
        </>
      )}
    </div>
  );
}
