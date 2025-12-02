import React from 'react';
import './menu.css';
import '../../styles/global.css';

export default function Menu({ onAddWords, onStartPractice, onWatchList, onViewStatistics, onViewTransformations, onViewFillBlanks }) {
  return (
    <div className="menu-container">
      <div className="menu-top" style={{display:'flex',flexDirection:'column',gap:'12px'}}>
        <button className="stats-button" onClick={onViewStatistics}>
          📊 Statistics
        </button>
        <button className="stats-button" onClick={onViewTransformations}>
          🔁 Transformations
        </button>
        <button className="stats-button" onClick={onViewFillBlanks}>
          🧩 Fill the Blanks
        </button>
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
