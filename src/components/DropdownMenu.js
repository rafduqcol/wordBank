import React, { useEffect, useRef, useState } from 'react';
import './DropdownMenu.css';

export default function DropdownMenu({ onNavigate, currentPage = '' }) {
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

  const handleNavigateAndClose = (navigationFn) => {
    navigationFn();
    setOpen(false);
  };

  return (
    <div className="dropdown-menu-container" ref={menuRef}>
      <button
        className="dropdown-menu-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Open navigation menu"
      >
        <span className={`dropdown-hamburger ${open ? 'open' : ''}`}></span>
        <span className="dropdown-menu-toggle-text">Menu</span>
      </button>
      {open && (
        <div className="dropdown-menu-list" role="menu">
          <button 
            className={`dropdown-menu-item ${currentPage === 'statistics' ? 'active' : ''}`}
            onClick={() => handleNavigateAndClose(() => onNavigate('statistics'))}
          >
            <span className="dropdown-menu-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="3" y="10" width="3" height="10" rx="1" />
                <rect x="10" y="6" width="3" height="14" rx="1" />
                <rect x="17" y="3" width="3" height="17" rx="1" />
              </svg>
            </span>
            Statistics
          </button>
          <button 
            className={`dropdown-menu-item ${currentPage === 'prepositions' ? 'active' : ''}`}
            onClick={() => handleNavigateAndClose(() => onNavigate('prepositions'))}
          >
            <span className="dropdown-menu-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M10.59 13.41a1.996 1.996 0 0 1 0-2.82l3.18-3.18a2 2 0 1 1 2.83 2.83l-1.06 1.06" fill="none" stroke="currentColor" strokeWidth="2"/>
                <path d="M13.41 10.59c.78.78.78 2.05 0 2.83l-3.18 3.18a2 2 0 1 1-2.83-2.83l1.06-1.06" fill="none" stroke="currentColor" strokeWidth="2"/>
              </svg>
            </span>
            Prepositions
          </button>
          <button 
            className={`dropdown-menu-item ${currentPage === 'transformations' ? 'active' : ''}`}
            onClick={() => handleNavigateAndClose(() => onNavigate('transformations'))}
          >
            <span className="dropdown-menu-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M12 5V2L8 6l4 4V7c3.31 0 6 2.69 6 6 0 .34-.03.67-.08 1h2.02c.04-.33.06-.66.06-1 0-4.42-3.58-8-8-8zm-6 6c0-.34.03-.67.08-1H4.06c-.04.33-.06.66-.06 1 0 4.42 3.58 8 8 8v3l4-4-4-4v3c-3.31 0-6-2.69-6-6z" />
              </svg>
            </span>
            Transformations
          </button>
          <button 
            className={`dropdown-menu-item ${currentPage === 'fillblanks' ? 'active' : ''}`}
            onClick={() => handleNavigateAndClose(() => onNavigate('fillblanks'))}
          >
            <span className="dropdown-menu-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="3" y="4" width="18" height="14" rx="2" ry="2" fill="none" stroke="currentColor" strokeWidth="2" />
                <rect x="6" y="8" width="12" height="2" rx="1" />
                <rect x="6" y="11" width="8" height="2" rx="1" fill="none" stroke="currentColor" strokeWidth="2" />
                <rect x="6" y="14" width="6" height="2" rx="1" />
              </svg>
            </span>
            Fill the Blanks
          </button>
        </div>
      )}
    </div>
  );
}