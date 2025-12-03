import React, { useEffect, useRef, useState } from 'react';
import './menu.css';
import '../../styles/global.css';

export default function Menu({ onAddWords, onStartPractice, onWatchList, onViewStatistics, onViewTransformations, onViewFillBlanks, onViewPreposition }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleNavigate = (cb) => {
    cb();
    setOpen(false);
  };
  return (
    <div className="menu-container">
      <div className="menu-top" ref={menuRef}>
        <button
          className="menu-toggle"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Open menu"
        >
          <span className={`hamburger ${open ? 'open' : ''}`}></span>
          <span className="menu-toggle-text">Menu</span>
        </button>
        {open && (
          <div className="dropdown" role="menu">
            <button className="dropdown-item" onClick={() => handleNavigate(onViewStatistics)}>
              <span className="dropdown-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="10" width="3" height="10" rx="1" />
                  <rect x="10" y="6" width="3" height="14" rx="1" />
                  <rect x="17" y="3" width="3" height="17" rx="1" />
                </svg>
              </span>
              Statistics
            </button>
            <button className="dropdown-item" onClick={() => handleNavigate(onViewPreposition)}>
              <span className="dropdown-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  {/* Link/chain icon to suggest relation (preposition) */}
                  <path d="M10.59 13.41a1.996 1.996 0 0 1 0-2.82l3.18-3.18a2 2 0 1 1 2.83 2.83l-1.06 1.06" fill="none" stroke="currentColor" strokeWidth="2"/>
                  <path d="M13.41 10.59c.78.78.78 2.05 0 2.83l-3.18 3.18a2 2 0 1 1-2.83-2.83l1.06-1.06" fill="none" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </span>
              Preposition
            </button>
            <button className="dropdown-item" onClick={() => handleNavigate(onViewTransformations)}>
              <span className="dropdown-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 5V2L8 6l4 4V7c3.31 0 6 2.69 6 6 0 .34-.03.67-.08 1h2.02c.04-.33.06-.66.06-1 0-4.42-3.58-8-8-8zm-6 6c0-.34.03-.67.08-1H4.06c-.04.33-.06.66-.06 1 0 4.42 3.58 8 8 8v3l4-4-4-4v3c-3.31 0-6-2.69-6-6z" />
                </svg>
              </span>
              Transformations
            </button>
            <button className="dropdown-item" onClick={() => handleNavigate(onViewFillBlanks)}>
              <span className="dropdown-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  {/* Tarjeta/flashcard */}
                  <rect x="3" y="4" width="18" height="14" rx="2" ry="2" fill="none" stroke="white" strokeWidth="2" />
                  {/* Línea de texto */}
                  <rect x="6" y="8" width="12" height="2" rx="1" />
                  {/* Bloque en blanco (hueco) */}
                  <rect x="6" y="11" width="8" height="2" rx="1" fill="none" stroke="white" strokeWidth="2" />
                  {/* Línea secundaria */}
                  <rect x="6" y="14" width="6" height="2" rx="1" />
                </svg>
              </span>
              Fill the Blanks
            </button>
          </div>
        )}
      </div>
      
      <h1 className="menu-title">WordBank</h1>
      <div className="menu-buttons">
        <button className="menu-button add" onClick={onAddWords}>
          Add Words
        </button>
        <button className="menu-button play" onClick={onStartPractice}>
          Start Playing
        </button>
        <button className="menu-button list" onClick={onWatchList}>
          View Word List
        </button>
      </div>
    </div>
  );
}
