import React, { useEffect, useState } from 'react';
import './statistics.css';
import useIndexedDB from '../../hooks/useIndexedDB';
import DropdownMenu from '../../components/DropdownMenu';

export default function Statistics({ onBack, refreshTrigger, onNavigate }) {
  const { getAllWords, deleteWord, updateWord, toggleWordAvailability } = useIndexedDB();
  const [words, setWords] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({ english: '', translation: '', example: '' });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    getAllWords(setWords);
  }, [getAllWords, refreshTrigger]);

  const handleDeleteWord = (wordId) => {
    deleteWord(wordId);
    getAllWords(setWords);
  };

  // Filtrar y ordenar palabras por tasa de acierto (menor a mayor)
  const filteredAndSortedWords = words
    .filter(word => 
      word.english.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      const attemptsA = a.totalAttempts || 0;
      const successesA = a.correctCount || 0;
      const attemptsB = b.totalAttempts || 0;
      const successesB = b.correctCount || 0;
      
      // Si ambas palabras no tienen estadísticas, ordenar alfabéticamente
      if (attemptsA === 0 && attemptsB === 0) {
        return a.english.localeCompare(b.english);
      }
      
      // Las palabras sin estadísticas van al final
      if (attemptsA === 0) return 1;
      if (attemptsB === 0) return -1;
      
      // Para palabras con estadísticas, ordenar por tasa de acierto
      const successRateA = successesA / attemptsA;
      const successRateB = successesB / attemptsB;
      return successRateA - successRateB;
    });

  const totalPages = Math.ceil(filteredAndSortedWords.length / itemsPerPage);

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
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);
      pages.push(2);
      pages.push('...');
      pages.push(totalPages);
    }
    
    return pages;
  };

  const getCurrentPageWords = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredAndSortedWords.slice(startIndex, endIndex);
  };

  const handleToggleAvailability = (wordId) => {
    toggleWordAvailability(wordId);
    getAllWords(setWords);
  };

  const handleEditWord = (word) => {
    setEditingId(word.id);
    setEditValues({
      english: word.english,
      translation: word.translation,
      example: word.example || ''
    });
  };

  const handleSaveEdit = (wordId) => {
    const updatedWord = {
      ...words.find(w => w.id === wordId),
      english: editValues.english.trim(),
      translation: editValues.translation.trim(),
      example: editValues.example.trim()
    };

    updateWord(updatedWord);
    setEditingId(null);
    setEditValues({ english: '', translation: '', example: '' });
    getAllWords(setWords);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValues({ english: '', translation: '', example: '' });
  };

  const calculateSuccessRate = (word) => {
    const attempts = word.totalAttempts || 0;
    const successes = word.correctCount || 0;
    
    if (attempts === 0) return 'N/A';
    return ((successes / attempts) * 100).toFixed(1);
  };

  const getSuccessRateColor = (rate) => {
    if (rate === 'N/A') return '#95a5a6'; // Gris para sin estadísticas
    const numRate = parseFloat(rate);
    if (numRate < 30) return '#e74c3c'; // Rojo
    if (numRate < 60) return '#f39c12'; // Naranja
    if (numRate < 80) return '#f1c40f'; // Amarillo
    return '#27ae60'; // Verde
  };

  return (
    <div className="statistics-container">
      {/* Header */}
      <div className="statistics-header">
        <div className="statistics-header-left">
          <DropdownMenu onNavigate={onNavigate} currentPage="statistics" />
        </div>
        <h1 className="statistics-title">Word Statistics</h1>
        <button className="back-button-top" onClick={onBack}>
          ← Back to Menu
        </button>
      </div>

      {/* Sección de búsqueda */}
      <div className="search-section">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search words..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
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
              Found {filteredAndSortedWords.length} word{filteredAndSortedWords.length !== 1 ? 's' : ''} matching "{searchTerm}"
            </p>
          )}
        </div>
      </div>

      {filteredAndSortedWords.length === 0 ? (
        <div className="no-words">
          <h2>No words found</h2>
          <p>{searchTerm ? 'No words match your search.' : 'No words available in the database.'}</p>
        </div>
      ) : (
        <>
          {/* Tabla de estadísticas */}
          <div className="table-scroll-container">
          <table className="statistics-table">
            <thead>
              <tr>
                <th>Word</th>
                <th>Translation</th>
                <th>Example</th>
                <th>Success Rate</th>
                <th>Attempts</th>
                <th>Available</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {getCurrentPageWords().map((word) => (
                <tr key={word.id}>
                  {/* Word */}
                  <td data-label="Word">
                    {editingId === word.id ? (
                      <input
                        type="text"
                        value={editValues.english}
                        onChange={(e) => setEditValues({ ...editValues, english: e.target.value })}
                        className="edit-input"
                        autoFocus
                      />
                    ) : (
                      word.english.charAt(0).toUpperCase() + word.english.slice(1)
                    )}
                  </td>

                  {/* Translation */}
                  <td data-label="Translation">
                    {editingId === word.id ? (
                      <input
                        type="text"
                        value={editValues.translation}
                        onChange={(e) => setEditValues({ ...editValues, translation: e.target.value })}
                        className="edit-input"
                      />
                    ) : (
                      word.translation.charAt(0).toUpperCase() + word.translation.slice(1)
                    )}
                  </td>

                  {/* Example */}
                  <td data-label="Example">
                    {editingId === word.id ? (
                      <textarea
                        value={editValues.example}
                        onChange={(e) => setEditValues({ ...editValues, example: e.target.value })}
                        className="edit-textarea"
                        rows="2"
                      />
                    ) : (
                      word.example ? (
                        <span className="example-display">{word.example.charAt(0).toUpperCase() + word.example.slice(1)}</span>
                      ) : (
                        <span className="no-example">No example</span>
                      )
                    )}
                  </td>

                  {/* Success Rate */}
                  <td data-label="Success Rate">
                    <span 
                      className="success-rate"
                      style={{ color: getSuccessRateColor(calculateSuccessRate(word)) }}
                    >
                      {calculateSuccessRate(word) === 'N/A' ? 'N/A' : `${calculateSuccessRate(word)}%`}
                    </span>
                  </td>

                  {/* Attempts */}
                  <td data-label="Attempts">
                    <span className="attempts-info">
                      {word.correctCount || 0}/{word.totalAttempts || 0}
                    </span>
                  </td>

                  {/* Available */}
                  <td className="availability-cell" data-label="Available">
                    <button
                      onClick={() => handleToggleAvailability(word.id)}
                      className={`availability-toggle ${word.available ? 'available' : 'unavailable'}`}
                      title={word.available ? 'Click to disable' : 'Click to enable'}
                    >
                      {word.available ? '✅' : '❌'}
                    </button>
                  </td>

                  {/* Actions */}
                  <td className="actions-cell" data-label="Actions">
                    {editingId === word.id ? (
                      <div className="edit-actions">
                        <button
                          onClick={() => handleSaveEdit(word.id)}
                          className="save-button"
                          title="Save changes"
                        >
                          💾
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="cancel-button"
                          title="Cancel editing"
                        >
                          ❌
                        </button>
                      </div>
                    ) : (
                      <div className="word-actions">
                        <button
                          onClick={() => handleEditWord(word)}
                          className="edit-button"
                          title="Edit word"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteWord(word.id)}
                          className="delete-button"
                          title="Delete word"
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

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="pagination">
              <div className="pagination-main">
                <button 
                  onClick={handlePrev} 
                  disabled={currentPage === 1}
                  className="pagination-button prev"
                >
                  ⬅️ 
                </button>
                {/* Info inline para móvil */}
                <span className="page-info-inline">
                  Page {currentPage} of {totalPages} ({filteredAndSortedWords.length} words)
                </span>
                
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
                   ➡️
                </button>
              </div>
              
              <div className="pagination-info">
                <span className="page-info">
                  Page {currentPage} of {totalPages} ({filteredAndSortedWords.length} words)
                </span>
              </div>
            </div>
          )}
        </>
      )}
      
    </div>
  );
}