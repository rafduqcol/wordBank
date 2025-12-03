import React, { useState, useEffect, useRef } from 'react';
import './addWord.css';
import useIndexedDB from '../../hooks/useIndexedDB';
import DropdownMenu from '../../components/DropdownMenu';

export default function AddWord({ onBack, onSave, onNavigate }) {
  const [english, setEnglish] = useState('');
  const [translation, setTranslation] = useState('');
  const [example, setExample] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [modalType, setModalType] = useState('success'); // 'success' or 'error'

  // Referencias para manejar el foco
  const englishInputRef = useRef(null);
  const translationInputRef = useRef(null);
  const exampleInputRef = useRef(null);

  const { addWord } = useIndexedDB();

  useEffect(() => {
    if (showModal && modalType === 'success') {
      const timer = setTimeout(() => {
        setShowModal(false);
        // Volver el foco al primer campo después de guardar exitosamente
        if (englishInputRef.current) {
          englishInputRef.current.focus();
        }
      }, 750);

      return () => clearTimeout(timer);
    }
  }, [showModal, modalType]);

  // Enfocar el primer campo al cargar el componente
  useEffect(() => {
    if (englishInputRef.current) {
      englishInputRef.current.focus();
    }
  }, []);

  const handleSave = () => {
    if (english.trim() && translation.trim()) {
      const newWord = { 
        english, 
        translation, 
        example: example.trim() // Incluir la frase de ejemplo (puede estar vacía)
      };
      
      addWord(newWord);
      
      if (onSave) {
        onSave(newWord);
      }
      
      setEnglish('');
      setTranslation('');
      setExample(''); // Limpiar también el campo example
      setModalMessage('The word was added correctly!');
      setModalType('success');
      setShowModal(true);
    } else {
      setModalMessage('Please fill in both English and Translation fields.');
      setModalType('error');
      setShowModal(true);
    }
  };

  // Manejar Enter en el campo English
  const handleEnglishKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (english.trim()) {
        // Si hay texto en English, mover foco a Translation
        if (translationInputRef.current) {
          translationInputRef.current.focus();
        }
      }
    }
  };

  // Manejar Enter en el campo Translation
  const handleTranslationKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (translation.trim()) {
        // Si hay texto en Translation, mover foco a Example
        if (exampleInputRef.current) {
          exampleInputRef.current.focus();
        }
      }
    }
  };

  // Manejar Enter en el campo Example
  const handleExampleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (english.trim() && translation.trim()) {
        // Si ambos campos obligatorios están llenos, guardar
        handleSave();
      } else if (!english.trim()) {
        // Si English está vacío, ir al campo English
        if (englishInputRef.current) {
          englishInputRef.current.focus();
        }
      } else if (!translation.trim()) {
        // Si Translation está vacío, ir al campo Translation
        if (translationInputRef.current) {
          translationInputRef.current.focus();
        }
      }
    }
  };

  const closeModal = () => {
    setShowModal(false);
  };

  return (
    <div className="addword-container">
      <div className="addword-header">
        <div className="addword-header-left">
          <DropdownMenu onNavigate={onNavigate} currentPage="addword" />
        </div>
        <h1 className="addword-title">Add New Word</h1>
      </div>
      
      <div className="addword-form">
        <input
          ref={englishInputRef}
          type="text"
          placeholder="English"
          value={english}
          onChange={(e) => setEnglish(e.target.value)}
          onKeyDown={handleEnglishKeyDown}
          className={`addword-input ${english.trim() ? 'field-ready' : ''}`}
        />
        <input
          ref={translationInputRef}
          type="text"
          placeholder="Translation"
          value={translation}
          onChange={(e) => setTranslation(e.target.value)}
          onKeyDown={handleTranslationKeyDown}
          className={`addword-input ${translation.trim() ? 'field-ready' : ''}`}
        />
        <textarea
          ref={exampleInputRef}
          placeholder="Definition (optional)"
          value={example}
          onChange={(e) => setExample(e.target.value)}
          onKeyDown={handleExampleKeyDown}
          className={`addword-input addword-textarea ${example.trim() ? 'field-ready' : ''}`}
          rows="2"
        />
        <div className="addword-buttons">
          <button className="addword-button save" onClick={handleSave}>
            Save
          </button>
          <button className="addword-button back" onClick={onBack}>
            Back to Menu
          </button>
        </div>
      </div>

      {/* Modal personalizado */}
      {showModal && (
        <div className="modal-overlay" onClick={modalType === 'error' ? closeModal : undefined}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={`modal-header ${modalType}`}>
              <span className="modal-icon">
                {modalType === 'success' ? '✅' : '❌'}
              </span>
              <h3 className="modal-title">
                {modalType === 'success' ? 'Success!' : 'Error!'}
              </h3>
            </div>
            <div className="modal-body">
              <p className="modal-message">{modalMessage}</p>
            </div>
            {modalType === 'error' && (
              <div className="modal-footer">
                <button className="modal-button" onClick={closeModal}>
                  OK
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
