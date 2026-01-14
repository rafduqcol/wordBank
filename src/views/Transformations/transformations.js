import React, { useEffect, useState, useCallback, useRef } from 'react';
import './transformations.css';
import useIndexedDB from '../../hooks/useIndexedDB';
import DropdownMenu from '../../components/DropdownMenu';

export default function Transformations({ onBack, onNavigate }) {
  const { getAllTransformations, addTransformation, deleteTransformation, updateTransformation, importTransformations } = useIndexedDB();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  // Nueva entrada
    const [original, setOriginal] = useState('');
    const [newTransformationsStr, setNewTransformationsStr] = useState('');
    const [newTranslationsStr, setNewTranslationsStr] = useState('');
  const translationRef = useRef(null);
  const transformationRef = useRef(null);
  // Paginación
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;
  // Edición
  const [editingId, setEditingId] = useState(null);
  const [editOriginal, setEditOriginal] = useState('');
    const [editTransformationsStr, setEditTransformationsStr] = useState('');
    const [editTranslationsStr, setEditTranslationsStr] = useState('');

  const refresh = useCallback(() => {
    getAllTransformations(list => {
      setData(list);
      setLoading(false);
      const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
      if (page > totalPages) setPage(totalPages);
    });
  }, [getAllTransformations, page]);

  useEffect(() => { refresh(); }, [refresh]);

  const handleAdd = () => {
    const tfs = newTransformationsStr.split(',').map(s=>s.trim()).filter(Boolean);
    const tls = newTranslationsStr.split(',').map(s=>s.trim()).filter(Boolean);
    if (!original.trim() || (tfs.length===0 && tls.length===0)) return;
    addTransformation(original, tfs, tls, ok => {
      if (!ok) { setError('Error al agregar'); return; }
      setError(null);
      setOriginal('');
      setNewTransformationsStr('');
      setNewTranslationsStr('');
      setPage(1); // ver más reciente
      refresh();
    });
  };

  const handleDelete = (id) => {
    deleteTransformation(id, () => refresh());
  };


  const startEdit = (row) => {
    setEditingId(row.id);
    setEditOriginal(row.original || '');
    setEditTransformationsStr((row.transformations || []).join(', '));
    setEditTranslationsStr((row.translations || []).join(', '));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditOriginal('');
    setEditTranslationsStr('');
  };

  const saveEdit = () => {
    const o = editOriginal.trim();
    const tfList = editTransformationsStr
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);
    const tlList = editTranslationsStr
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);
    if (!o || (tfList.length === 0 && tlList.length === 0)) {
      alert('Completa Original y al menos una Transformation o Translation');
      return;
    }
    const obj = { id: editingId, original: o, transformations: tfList, translations: tlList };
    updateTransformation(obj, (ok) => {
      if (!ok) { setError('Error al guardar'); return; }
      setError(null);
      cancelEdit();
      refresh();
    });
  };

  const filtered = data.filter(row => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    const inOriginal = (row.original || '').toLowerCase().includes(q);
    const inTransformations = Array.isArray(row.transformations) && row.transformations.some(t => (t || '').toLowerCase().includes(q));
    const inTranslations = Array.isArray(row.translations) && row.translations.some(t => (t || '').toLowerCase().includes(q));
    return inOriginal || inTransformations || inTranslations;
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const startIndex = (page - 1) * PAGE_SIZE;
  const pageSlice = filtered.slice(startIndex, startIndex + PAGE_SIZE);

  const prev = () => { if (page > 1) setPage(p => p - 1); };
  const next = () => { if (page < totalPages) setPage(p => p + 1); };
  const onSearchChange = (e) => { setSearchTerm(e.target.value); setPage(1); };

  // Export JSON con campos Word, Transformation (lista), Translation (primera)
  const exportToJSON = () => {
    const mapped = data.map(item => ({
      word: item.original,
      transformation: Array.isArray(item.transformations) ? item.transformations : [],
      translation: Array.isArray(item.translations) ? item.translations : []
    }));
    const dataStr = JSON.stringify(mapped, null, 2);
    const uri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const name = `transformations_${new Date().toISOString().split('T')[0]}.json`;
    const a = document.createElement('a');
    a.setAttribute('href', uri);
    a.setAttribute('download', name);
    a.click();
  };

  // Export CSV con columnas Word, Transformation, Translation
  const exportToCSV = () => {
    let csv = 'Word,Transformation,Translation\n';
    data.forEach(item => {
      const word = item.original || '';
      const transformation = (item.translations || []).join('; ');
      const translation = (item.translations || [])[0] || '';
      csv += `"${word.replace(/"/g,'""')}","${transformation.replace(/"/g,'""')}","${translation.replace(/"/g,'""')}"\n`;
    });
    const uri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    const name = `transformations_${new Date().toISOString().split('T')[0]}.csv`;
    const a = document.createElement('a');
    a.setAttribute('href', uri);
    a.setAttribute('download', name);
    a.click();
  };

  // Import JSON soportando ambos esquemas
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
          importTransformations(json, (ok)=>{
            if (ok) { refresh(); setPage(1); alert('Importación completada'); }
            else { alert('Error importando transformaciones'); }
          });
        } catch { alert('Formato JSON inválido'); }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  return (
    <div className="transformations-wrapper">
      <div className="transformations-header">
        <div className="transformations-header-left">
          <DropdownMenu onNavigate={onNavigate} currentPage="transformations" />
        </div>
        <button className="transformations-back" onClick={onBack}>← Back to Menu</button>
        <h1 className="transformations-title">Transformations</h1>
      </div>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <>
          <div className="search-section" style={{marginBottom:12}}>
            <div className="search-container">
              <input
                type="text"
                placeholder="Search by original, transformation or translation..."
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

          <div className="table-scroll-container">
          <table className="transformations-table">
            <thead>
              <tr>
                <th style={{width:'25%', textAlign:'center'}}>Original</th>
                <th style={{textAlign:'center'}}>Transformation</th>
                <th style={{textAlign:'center'}}>Translation</th>
                <th style={{width:'90px', textAlign:'center'}}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageSlice.length === 0 && (
                <tr><td colSpan={4} className="transformations-empty">No hay transformaciones</td></tr>
              )}
              {pageSlice.map(row => (
                <tr key={row.id}>
                  <td style={{textAlign:'center'}} data-label="Original">
                    {editingId === row.id ? (
                      <input
                        className="transformations-edit-input"
                        value={editOriginal}
                        onChange={(e)=>setEditOriginal(e.target.value)}
                        autoFocus
                      />
                    ) : (
                      row.original.charAt(0).toUpperCase() + row.original.slice(1)
                    )}
                  </td>
                  <td style={{textAlign:'center'}} data-label="Transformation">
                    {editingId === row.id ? (
                      <input
                        className="transformations-edit-input"
                        value={editTransformationsStr}
                        onChange={(e)=>setEditTransformationsStr(e.target.value)}
                        placeholder="transformation1, transformation2"
                      />
                    ) : (
                      (row.transformations && row.transformations.length) === 0 ? (
                        <span style={{opacity:.7,fontStyle:'italic'}}>None</span>
                      ) : (
                        row.transformations.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(', ')
                      )
                    )}
                  </td>
                  <td style={{textAlign:'center'}} data-label="Translation">
                    {editingId === row.id ? (
                      <input
                        className="transformations-edit-input"
                        value={editTranslationsStr}
                        onChange={(e)=>setEditTranslationsStr(e.target.value)}
                        placeholder="translation1, translation2"
                      />
                    ) : (
                      (row.translations && row.translations.length) === 0 ? (
                        <span style={{opacity:.7,fontStyle:'italic'}}>None</span>
                      ) : (
                        row.translations.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(', ')
                      )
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
              {/* Fila nueva al final */}
              <tr className="transformations-new-row">
                <td>
                  <input
                    className="transformations-new-input"
                    placeholder="Original"
                    value={original}
                    onChange={e=>setOriginal(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); transformationRef.current && transformationRef.current.focus(); } }}
                  />
                </td>
                <td>
                  <input
                    className="transformations-new-input"
                    placeholder="Transformation "
                    value={newTransformationsStr}
                    onChange={(e)=>setNewTransformationsStr(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter'){ e.preventDefault(); translationRef.current && translationRef.current.focus(); } }}
                    ref={transformationRef}
                  />
                </td>
                <td>
                  <input
                    className="transformations-new-input"
                    placeholder="Translation "
                    value={newTranslationsStr}
                    onChange={e=>setNewTranslationsStr(e.target.value)}
                    onKeyDown={e=>{ if(e.key==='Enter') handleAdd(); }}
                    ref={translationRef}
                  />
                </td>
                <td>
                  <button
                    className="transformations-add-btn"
                    disabled={!original.trim() || ((newTransformationsStr.split(',').map(s=>s.trim()).filter(Boolean).length===0) && (newTranslationsStr.split(',').map(s=>s.trim()).filter(Boolean).length===0))}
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
          <div style={{marginTop:16, display:'flex', justifyContent:'center', gap:12}}>
            <button className="export-button json" onClick={exportToJSON}>📄 Export JSON</button>
            <button className="import-button json" onClick={importFromJSON}>📥 Import JSON</button>
          </div>
          {error && <div className="transformations-error">{error}</div>}
        </>
      )}
    </div>
  );
}
