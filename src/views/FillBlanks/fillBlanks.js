import React, { useEffect, useState, useCallback, useRef } from 'react';
import '../Transformations/transformations.css';
import '../WordList/wordList.css';
import useIndexedDB from '../../hooks/useIndexedDB';
import DropdownMenu from '../../components/DropdownMenu';

export default function FillBlanks({ onBack, onNavigate }) {
  const { getAllFillBlanks, addFillBlank, updateFillBlank, deleteFillBlank, importFillBlanks } = useIndexedDB();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [newOriginal, setNewOriginal] = useState('');
  const [newTranslation, setNewTranslation] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editOriginal, setEditOriginal] = useState('');
  const [editTranslation, setEditTranslation] = useState('');
  const newTranslationRef = useRef(null);
  const editTranslationRef = useRef(null);

  const refresh = useCallback(() => {
    getAllFillBlanks(list => {
      setData(list);
      setLoading(false);
      const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      if (page > totalPages) setPage(totalPages);
    });
  }, [getAllFillBlanks, page]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleAdd = () => {
    const o = newOriginal.trim();
    const t = newTranslation.trim();
    if (!o || !t) return;
    addFillBlank(o, t, ok => {
      if (!ok) { setError('Error al agregar'); return; }
      setError(null);
      setNewOriginal('');
      setNewTranslation('');
      setPage(1);
      refresh();
    });
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setEditOriginal(row.original || '');
    setEditTranslation(row.translation || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditOriginal('');
    setEditTranslation('');
  };

  const saveEdit = () => {
    const o = editOriginal.trim();
    const t = editTranslation.trim();
    if (!o || !t) { alert('Completa Original y Translation'); return; }
    updateFillBlank({ id: editingId, original: o, translation: t }, ok => {
      if (!ok) { setError('Error al guardar'); return; }
      setError(null);
      cancelEdit();
      refresh();
    });
  };

  const handleDelete = (id) => { deleteFillBlank(id, () => refresh()); };

  const filtered = data.filter(item => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (item.original || '').toLowerCase().includes(q) || (item.translation || '').toLowerCase().includes(q);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const startIndex = (page - 1) * PAGE_SIZE;
  const pageSlice = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const prev = () => { if (page > 1) setPage(p => p - 1); };
  const next = () => { if (page < totalPages) setPage(p => p + 1); };
  const onSearchChange = (e) => { setSearchTerm(e.target.value); setPage(1); };

  // Export JSON para Fill Blanks
  const exportToJSON = () => {
    const mapped = data.map(item => ({
      original: item.original || '',
      translation: item.translation || ''
    }));
    const dataStr = JSON.stringify(mapped, null, 2);
    const uri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const name = `fillblanks_${new Date().toISOString().split('T')[0]}.json`;
    const a = document.createElement('a');
    a.setAttribute('href', uri);
    a.setAttribute('download', name);
    a.click();
  };

  // Import JSON para Fill Blanks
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
          importFillBlanks(json, (ok) => {
            if (ok) { refresh(); setPage(1); alert('Importación completada'); }
            else { alert('Error importando Fill the Blanks'); }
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
          <DropdownMenu onNavigate={onNavigate} currentPage="fillblanks" />
        </div>
        <button className="transformations-back" onClick={onBack}>← Back to Menu</button>
        <h1 className="transformations-title">Fill the Blanks</h1>
      </div>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <>
          <div className="search-section" style={{marginBottom:12}}>
            <div className="search-container">
              <input
                type="text"
                placeholder="Search by original or translation..."
                value={searchTerm}
                onChange={onSearchChange}
                className="search-input"
              />
              <span className="search-icon">🔍</span>
            </div>
            <div className="search-results-info">
              {searchTerm && (
                <p className="search-results">
                  {filtered.length} item{filtered.length !== 1 ? 's' : ''} found for "{searchTerm}"
                </p>
              )}
            </div>
          </div>

          <table className="transformations-table">
            <thead>
              <tr>
                <th style={{width:'25%', textAlign:'center'}}>Word</th>
                <th style={{textAlign:'center'}}>Translation</th>
                <th style={{width:'90px', textAlign:'center'}}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageSlice.length === 0 && (
                <tr><td colSpan={3} className="transformations-empty">No hay items</td></tr>
              )}
              {pageSlice.map(row => (
                <tr key={row.id}>
                  <td style={{textAlign:'center'}}>
                    {editingId === row.id ? (
                      <input
                        className="transformations-edit-input"
                        value={editOriginal}
                        onChange={(e)=>setEditOriginal(e.target.value)}
                        onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); editTranslationRef.current && editTranslationRef.current.focus(); } }}
                      />
                    ) : (
                      row.original.charAt(0).toUpperCase() + row.original.slice(1)
                    )}
                  </td>
                  <td style={{textAlign:'center'}}>
                    {editingId === row.id ? (
                      <input
                        className="transformations-edit-input"
                        value={editTranslation}
                        onChange={(e)=>setEditTranslation(e.target.value)}
                        ref={editTranslationRef}
                      />
                    ) : (
                      row.translation.charAt(0).toUpperCase() + row.translation.slice(1)
                    )}
                  </td>
                  <td style={{textAlign:'center'}}>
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
                        >✏️</button>
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="delete-button"
                          title="Eliminar"
                        >🗑️</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {/* New row */}
              <tr className="transformations-new-row">
                <td>
                  <input
                    className="transformations-new-input"
                    placeholder="Word"
                    value={newOriginal}
                    onChange={(e)=>setNewOriginal(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); newTranslationRef.current && newTranslationRef.current.focus(); } }}
                  />
                </td>
                <td>
                  <input
                    className="transformations-new-input"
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
                    disabled={!newOriginal.trim() || !newTranslation.trim()}
                    onClick={handleAdd}
                  >Agregar</button>
                </td>
              </tr>
            </tbody>
          </table>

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
