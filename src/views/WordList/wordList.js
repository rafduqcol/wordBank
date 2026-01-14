import React, { useEffect, useState } from 'react';
import './wordList.css';
import useIndexedDB from '../../hooks/useIndexedDB';

export default function WordList({ onBack, refreshTrigger }) {
  const { getAllWords, deleteWord, updateWord, importWords, toggleWordAvailability, enableAllWords, resetAllStats } = useIndexedDB();
  const [words, setWords] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({ english: '', translation: '', example: '' });
  const [searchTerm, setSearchTerm] = useState('');
  
  // Estados para modales de importación
  const [showImportModal, setShowImportModal] = useState(false);
  const [importModalType, setImportModalType] = useState(''); // 'confirm', 'warning', 'success', 'error'
  const [importModalMessage, setImportModalMessage] = useState('');
  const [importModalAction, setImportModalAction] = useState(null);

  // Estados para modal de habilitar todas las palabras
  const [showEnableAllModal, setShowEnableAllModal] = useState(false);
  const [enableAllModalType, setEnableAllModalType] = useState(''); // 'confirm', 'success', 'error'
  const [enableAllModalMessage, setEnableAllModalMessage] = useState('');

  // Estados para modal de resetear estadísticas
  const [showResetStatsModal, setShowResetStatsModal] = useState(false);
  const [resetStatsModalType, setResetStatsModalType] = useState(''); // 'confirm', 'success', 'error'
  const [resetStatsModalMessage, setResetStatsModalMessage] = useState('');

  useEffect(() => {
    getAllWords(setWords);
  }, [getAllWords, refreshTrigger]);

  const handleDeleteWord = (wordId) => {
      deleteWord(wordId);
      getAllWords(setWords);
    
  };

  // Filtrar palabras basándose en el término de búsqueda (inglés y traducción)
  const filteredWords = words.filter(word => 
    word.english.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (word.translation && word.translation.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const totalPages = Math.ceil(filteredWords.length / itemsPerPage);

  const handlePrev = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNext = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  const handleGoToPage = (pageNumber) => {
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  // Generar números de páginas para mostrar
  const getPageNumbers = () => {
    const pages = [];
    
    if (totalPages <= 4) {
      // Si hay pocas páginas, mostrar todas
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Mostrar solo páginas 1, 2, ..., y última página
      pages.push(1);
      pages.push(2);
      pages.push('...');
      pages.push(totalPages);
    }
    
    return pages;
  };

  // Resetear a la página 1 cuando se cambie el término de búsqueda
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentWords = filteredWords.slice(startIndex, startIndex + itemsPerPage);

  // Función para capitalizar solo la primera letra, manteniendo el resto igual
  const capitalizeFirst = (str) => {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const handleEditWord = (word) => {
    setEditingId(word.id);
    setEditValues({
      english: word.english,
      translation: word.translation,
      example: word.example || '' // Si no existe example, usar string vacío
    });
  };

  const handleSaveEdit = () => {
    if (editValues.english.trim() && editValues.translation.trim()) {
      const updatedWord = {
        id: editingId,
        english: editValues.english.trim(),
        translation: editValues.translation.trim(),
        example: editValues.example.trim() // Incluir example en la actualización
      };
      
      updateWord(updatedWord);
      setEditingId(null);
      setEditValues({ english: '', translation: '', example: '' });
      
      // Refrescar la lista
      getAllWords(setWords);
    } else {
      alert('Please fill in both English and Translation fields.');
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValues({ english: '', translation: '', example: '' });
  };

  // Función para manejar el toggle de disponibilidad
  const handleToggleAvailability = (wordId) => {
    toggleWordAvailability(wordId, (newAvailability) => {
      if (newAvailability !== null) {
        // Refrescar la lista para mostrar el cambio
        getAllWords(setWords);
      }
    });
  };

  // Funciones helper para mostrar modales
  const showModal = (type, message, action = null) => {
    setImportModalType(type);
    setImportModalMessage(message);
    setImportModalAction(() => action);
    setShowImportModal(true);
  };

  const closeModal = () => {
    setShowImportModal(false);
    setImportModalAction(null);
  };

  // Funciones para modal de habilitar todas las palabras
  const showEnableAllModalDialog = (type, message) => {
    setEnableAllModalType(type);
    setEnableAllModalMessage(message);
    setShowEnableAllModal(true);
  };

  const closeEnableAllModal = () => {
    setShowEnableAllModal(false);
  };

  // Funciones para modal de resetear estadísticas
  const showResetStatsModalDialog = (type, message) => {
    setResetStatsModalType(type);
    setResetStatsModalMessage(message);
    setShowResetStatsModal(true);
  };

  const closeResetStatsModal = () => {
    setShowResetStatsModal(false);
  };

  const confirmModal = () => {
    if (importModalAction) {
      importModalAction();
    }
    closeModal();
  };

  const exportToJSON = () => {
    if (words.length === 0) {
      showModal('error', 'No words to export!');
      return;
    }

    // Incluir todas las estadísticas, disponibilidad y ejemplos en el export
    const wordsWithStats = words.map(word => ({
      ...word,
      example: word.example || '', // Incluir ejemplo
      correctCount: word.correctCount || 0,
      totalAttempts: word.totalAttempts || 0,
      successRate: word.successRate || 0,
      available: word.available !== undefined ? word.available : true
    }));

    const dataStr = JSON.stringify(wordsWithStats, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `wordbank_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const exportToCSV = () => {
    if (words.length === 0) {
      showModal('error', 'No words to export!');
      return;
    }

    // Crear el contenido CSV con estadísticas, disponibilidad y ejemplos
    let csvContent = "English,Spanish,Example,ID,Correct Count,Total Attempts,Success Rate (%),Available\n";
    words.forEach(word => {
      const successRate = ((word.successRate || 0) * 100).toFixed(1);
      const available = word.available !== false ? 'Yes' : 'No';
      const example = word.example || '';
      csvContent += `"${word.english}","${word.translation}","${example}","${word.id}","${word.correctCount || 0}","${word.totalAttempts || 0}","${successRate}","${available}"\n`;
    });
    
    const dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent);
    const exportFileDefaultName = `wordbank_${new Date().toISOString().split('T')[0]}.csv`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const exportToTXT = () => {
    if (words.length === 0) {
      showModal('error', 'No words to export!');
      return;
    }

    // Crear el contenido TXT
    let txtContent = "WordBank Export - " + new Date().toLocaleDateString() + "\n";
    txtContent += "=".repeat(50) + "\n\n";
    
    words.forEach((word, index) => {
      txtContent += `${index + 1}. ${word.english} = ${word.translation}`;
      if (word.example) {
        txtContent += `\n   Example: ${word.example}`;
      }
      txtContent += `\n`;
    });
    
    txtContent += "\n" + "=".repeat(50) + "\n";
    txtContent += `Total words: ${words.length}`;
    
    const dataUri = 'data:text/plain;charset=utf-8,' + encodeURIComponent(txtContent);
    const exportFileDefaultName = `wordbank_${new Date().toISOString().split('T')[0]}.txt`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Función para importar desde JSON
  const importFromJSON = () => {
    showModal('confirm', 
      'WARNING: Importing will DELETE ALL your current words and replace them with the words from the JSON file.\n\nAre you sure you want to continue?',
      () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        startFileSelection(input);
      }
    );
  };

  const startFileSelection = (input) => {
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const jsonData = JSON.parse(e.target.result);
          
          // Validar el formato del JSON
          if (!Array.isArray(jsonData)) {
            showModal('error', 'Error: JSON file must contain an array of words.');
            return;
          }

          // Validar que cada elemento tenga las propiedades necesarias
          const validWords = jsonData.filter(word => {
            return word && 
                   typeof word === 'object' && 
                   typeof word.english === 'string' && 
                   typeof word.translation === 'string' &&
                   word.english.trim() !== '' && 
                   word.translation.trim() !== '';
          }).map(word => ({
            // Copiar las propiedades básicas
            ...word,
            // Asegurar que las estadísticas estén presentes (opcionales en import)
            correctCount: typeof word.correctCount === 'number' ? word.correctCount : 0,
            totalAttempts: typeof word.totalAttempts === 'number' ? word.totalAttempts : 0,
            successRate: typeof word.successRate === 'number' ? word.successRate : 0
          }));

          if (validWords.length === 0) {
            showModal('error', 'Error: No valid words found in JSON file. Each word must have "english" and "translation" properties.');
            return;
          }

          if (validWords.length !== jsonData.length) {
            showModal('warning', 
              `Warning: ${jsonData.length - validWords.length} invalid words will be skipped.\n\n${validWords.length} valid words will be imported.\n\nContinue?`,
              () => processImport(validWords)
            );
          } else {
            processImport(validWords);
          }

        } catch (error) {
          showModal('error', 'Error: Invalid JSON file format.');
        }
      };

      reader.readAsText(file);
    };

    input.click();
  };

  const processImport = (validWords) => {
    importWords(validWords, (success) => {
      if (success) {
        showModal('success', `Successfully imported ${validWords.length} words!`);
        getAllWords(setWords); // Refrescar la lista
        setCurrentPage(1); // Volver a la primera página
      } else {
        showModal('error', 'Error importing words. Please try again.');
      }
    });
  };

  // Función para iniciar el proceso de habilitar todas las palabras
  const handleEnableAllWords = () => {
    const disabledCount = words.filter(word => word.available === false).length;
    
    if (disabledCount === 0) {
      showEnableAllModalDialog('success', '¡Todas las palabras ya están habilitadas!');
      return;
    }

    showEnableAllModalDialog('confirm', 
      `Are you sure you want to enable all words?\n\n` +
      `All words will be enabled:`
    );
  };

  // Función para confirmar y ejecutar habilitar todas las palabras
  const confirmEnableAllWords = () => {
    enableAllWords((success) => {
      if (success) {
        showEnableAllModalDialog('success', 'All words have been successfully enabled!');
        getAllWords(setWords); // Refrescar la lista
      } else {
        showEnableAllModalDialog('error', 'Error enabling words. Please try again.');
      }
    });
  };

  // Función para iniciar el proceso de resetear estadísticas
  const handleResetAllStats = () => {
    const wordsWithStats = words.filter(word => 
      (word.correctCount && word.correctCount > 0) || 
      (word.totalAttempts && word.totalAttempts > 0)
    );
    
    if (wordsWithStats.length === 0) {
      showResetStatsModalDialog('success', 'No statistics to reset!');
      return;
    }

    showResetStatsModalDialog('confirm', 
      `Are you sure you want to reset all statistics?\n\n` +
      `This will reset the statistics of ${wordsWithStats.length} word${wordsWithStats.length !== 1 ? 's' : ''} that have practice data.\n\n` +
      `This action CANNOT be undone.`
    );
  };

  // Función para confirmar y ejecutar resetear estadísticas
  const confirmResetAllStats = () => {
    resetAllStats((success) => {
      if (success) {
        showResetStatsModalDialog('success', 'All statistics have been successfully reset!');
        getAllWords(setWords); // Refrescar la lista
      } else {
        showResetStatsModalDialog('error', 'Error resetting statistics. Please try again.');
      }
    });
  };

  return (
    <div className="wordlist-container">
      <div className="wordlist-header">
        <div className="header-actions-left">
          <button className="enable-all-button-top" onClick={handleEnableAllWords} title="Enable all words for practice">
            <svg className="header-icon enable" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
            </svg>
            Enable All Words
          </button>
          <button className="reset-stats-button-top" onClick={handleResetAllStats} title="Reset all practice statistics">
            <svg className="header-icon reset" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5V2L8 6l4 4V7c3.31 0 6 2.69 6 6 0 .34-.03.67-.08 1h2.02c.04-.33.06-.66.06-1 0-4.42-3.58-8-8-8zm-6 6c0-.34.03-.67.08-1H4.06c-.04.33-.06.66-.06 1 0 4.42 3.58 8 8 8v3l4-4-4-4v3c-3.31 0-6-2.69-6-6z" />
            </svg>
            Reset Stats
          </button>
        </div>
        <h1 className="wordlist-title">Word List</h1>
        <div className="header-buttons">
          <button className="back-button-top" onClick={onBack}>
            ← Back to Menu
          </button>
        </div>
      </div>
      
      <div className="search-section">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search English words..."
            value={searchTerm}
            onChange={handleSearchChange}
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
              {filteredWords.length} word{filteredWords.length !== 1 ? 's' : ''} found
              {searchTerm && ` for "${searchTerm}"`}
            </p>
          )}
        </div>
      </div>

      <div className="table-scroll-container">
      <table className="wordlist-table">
        <thead>
          <tr>
            <th>English</th>
            <th>Translation</th>
            <th>Definition</th>
            <th>Available</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {currentWords.map((word) => (
            <tr key={word.id}>
              <td data-label="English">
                {editingId === word.id ? (
                  <input
                    type="text"
                    value={editValues.english}
                    onChange={(e) => setEditValues({...editValues, english: e.target.value})}
                    className="edit-input"
                    autoFocus
                  />
                ) : (
                  capitalizeFirst(word.english)
                )}
              </td>
              <td data-label="Translation">
                {editingId === word.id ? (
                  <input
                    type="text"
                    value={editValues.translation}
                    onChange={(e) => setEditValues({...editValues, translation: e.target.value})}
                    className="edit-input"
                  />
                ) : (
                  capitalizeFirst(word.translation)
                )}
              </td>
              <td data-label="Definition">
                {editingId === word.id ? (
                  <textarea
                    value={editValues.example}
                    onChange={(e) => setEditValues({...editValues, example: e.target.value})}
                    className="edit-textarea"
                    placeholder="Definition..."
                    rows="2"
                  />
                ) : (
                  <span className="example-display">
                    {word.example ? word.example : <span className="no-example">No example</span>}
                  </span>
                )}
              </td>
              <td className="availability-cell" data-label="Available">
                <button 
                  onClick={() => handleToggleAvailability(word.id)}
                  className={`availability-toggle ${word.available !== false ? 'available' : 'unavailable'}`}
                  title={word.available !== false ? 'Word is available for games' : 'Word is not available for games'}
                >
                  {word.available !== false ? '✅' : '❌'}
                </button>
              </td>
              <td className="actions-cell" data-label="Actions">
                {editingId === word.id ? (
                  <div className="edit-actions">
                    <button 
                      onClick={handleSaveEdit} 
                      className="save-button"
                      title="Guardar cambios"
                    >
                      ✓
                    </button>
                    <button 
                      onClick={handleCancelEdit} 
                      className="cancel-button"
                      title="Cancelar edición"
                    >
                      ✗
                    </button>
                  </div>
                ) : (
                  <div className="word-actions">
                    <button 
                      onClick={() => handleEditWord(word)} 
                      className="edit-button"
                      title="Editar palabra"
                    >
                      ✏️
                    </button>
                    <button 
                      className="delete-button" 
                      onClick={() => handleDeleteWord(word.id)}
                      title="Eliminar palabra"
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <div className="pagination">
        {/* Navegación principal */}
        <div className="pagination-main">

          <button 
            onClick={handlePrev} 
            disabled={currentPage === 1}
            className="pagination-button prev"
          >
            Prev
          </button>

          {/* Info inline para móvil */}
          <span className="page-info-inline">
            Page {currentPage} of {totalPages} ({filteredWords.length} words)
          </span>
          
          {/* Números de página */}
          <div className="page-numbers">
            {getPageNumbers().map((page, index) => (
              page === '...' ? (
                <span key={index} className="page-dots">...</span>
              ) : (
                <button
                  key={index}
                  onClick={() => handleGoToPage(page)}
                  className={`page-number ${
                    page === currentPage ? 'active' : ''
                  }`}
                >
                  {page}
                </button>
              )
            ))}
          </div>
          
          <button 
            onClick={handleNext} 
            disabled={currentPage === totalPages}
            className="pagination-button next"
          >
            Next
          </button>

        </div>
        
        {/* Información de página */}
        <div className="pagination-info">
          <span className="page-info">
            Page {currentPage} of {totalPages} ({filteredWords.length} words)
          </span>
        </div>
      </div>

      {/* Sección de exportación e importación */}
      <div className="export-section">
        <h3 className="export-title">Export & Import Words</h3>
        
        <div className="export-subsection">
          <h4 className="subsection-title">Export Options</h4>
          <div className="export-buttons">
            <button className="export-button json" onClick={exportToJSON} title="Export as JSON file">
              📄 JSON
            </button>
            <button className="export-button csv" onClick={exportToCSV} title="Export as CSV file">
              📊 CSV
            </button>
            <button className="export-button txt" onClick={exportToTXT} title="Export as Text file">
              📝 TXT
            </button>
          </div>
          <p className="export-info">
            {searchTerm ? (
              <>
                Showing {filteredWords.length} of {words.length} word{words.length !== 1 ? 's' : ''} 
                <br />
                <small>Export will include all {words.length} word{words.length !== 1 ? 's' : ''}</small>
              </>
            ) : (
              `${words.length} word${words.length !== 1 ? 's' : ''} available for export`
            )}
          </p>
        </div>

        <div className="import-subsection">
          <h4 className="subsection-title">Import Options</h4>
          <div className="import-buttons">
            <button className="import-button json" onClick={importFromJSON} title="Import words from JSON file">
              📥 Import JSON
            </button>
          </div>
          <p className="import-warning">
            ⚠️ Warning: Importing will replace ALL current words
          </p>
        </div>
      </div>

      {/* Modal de importación */}
      {showImportModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={`modal-header ${importModalType}`}>
              <span className="modal-icon">
                {importModalType === 'success' ? '✅' : 
                 importModalType === 'error' ? '❌' : 
                 importModalType === 'warning' ? '⚠️' : '❓'}
              </span>
              <h3 className="modal-title">
                {importModalType === 'success' ? 'Success!' : 
                 importModalType === 'error' ? 'Error!' : 
                 importModalType === 'warning' ? 'Warning!' : 'Confirm Action'}
              </h3>
            </div>
            <div className="modal-body">
              <p className="modal-message" style={{whiteSpace: 'pre-line'}}>
                {importModalMessage}
              </p>
            </div>
            <div className="modal-footer">
              {importModalType === 'confirm' || importModalType === 'warning' ? (
                <>
                  <button className="modal-button cancel" onClick={closeModal}>
                    Cancel
                  </button>
                  <button className="modal-button confirm" onClick={confirmModal}>
                    {importModalType === 'warning' ? 'Continue' : 'Confirm'}
                  </button>
                </>
              ) : (
                <button className="modal-button ok" onClick={closeModal}>
                  OK
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de habilitar todas las palabras */}
      {showEnableAllModal && (
        <div className="modal-overlay" onClick={closeEnableAllModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={`modal-header ${enableAllModalType}`}>
              <span className="modal-icon">
                {enableAllModalType === 'success' ? '✅' : 
                 enableAllModalType === 'error' ? '❌' : 
                 enableAllModalType === 'confirm' ? '❓' : '🔧'}
              </span>
              <h3>
                {enableAllModalType === 'success' ? 'Éxito' : 
                 enableAllModalType === 'error' ? 'Error' : 
                 enableAllModalType === 'confirm' ? 'Confirmar Acción' : 'Habilitar Palabras'}
              </h3>
            </div>
            <div className="modal-body">
              <p className="modal-message" style={{whiteSpace: 'pre-line'}}>
                {enableAllModalMessage}
              </p>
            </div>
            <div className="modal-footer">
              {enableAllModalType === 'confirm' ? (
                <>
                  <button className="modal-button cancel" onClick={closeEnableAllModal}>
                    Cancelar
                  </button>
                  <button className="modal-button confirm" onClick={confirmEnableAllWords}>
                    Habilitar Todas
                  </button>
                </>
              ) : (
                <button className="modal-button ok" onClick={closeEnableAllModal}>
                  OK
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de resetear estadísticas */}
      {showResetStatsModal && (
        <div className="modal-overlay" onClick={closeResetStatsModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={`modal-header ${resetStatsModalType}`}>
              <span className="modal-icon">
                {resetStatsModalType === 'success' ? '✅' : 
                 resetStatsModalType === 'error' ? '❌' : 
                 resetStatsModalType === 'confirm' ? '⚠️' : '🔄'}
              </span>
              <h3>
                {resetStatsModalType === 'success' ? 'Success' : 
                 resetStatsModalType === 'error' ? 'Error' : 
                 resetStatsModalType === 'confirm' ? 'Confirm Action' : 'Reset Statistics'}
              </h3>
            </div>
            <div className="modal-body">
              <p className="modal-message" style={{whiteSpace: 'pre-line'}}>
                {resetStatsModalMessage}
              </p>
            </div>
            <div className="modal-footer">
              {resetStatsModalType === 'confirm' ? (
                <>
                  <button className="modal-button cancel" onClick={closeResetStatsModal}>
                    Cancel
                  </button>
                  <button className="modal-button confirm" onClick={confirmResetAllStats}>
                    Reset All
                  </button>
                </>
              ) : (
                <button className="modal-button ok" onClick={closeResetStatsModal}>
                  OK
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
