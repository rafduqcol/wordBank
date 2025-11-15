import React from 'react';
import './menu.css';
import '../../styles/global.css';

export default function Menu({ onAddWords, onStartPractice, onWatchList }) {
  return (
    <div className="menu-container">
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
