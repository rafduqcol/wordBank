import React, { useState } from 'react';
import Menu from './views/Menu/menu';
import AddWord from './views/AddWord/addWord';
import WordList from './views/WordList/wordList';
import Practice from './views/Practice/practice';
import Statistics from './views/Statistics/statistics';
import Transformations from './views/Transformations/transformations';
import FillBlanks from './views/FillBlanks/fillBlanks';
import useElectronIntegration from './hooks/useElectronIntegration';
import Preposition from './views/Preposition/preposition';

function App() {
  const [view, setView] = useState('menu');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleAddWords = () => setView('add');
  const handleStartPractice = () => setView('practice');
  const handleWatchList = () => setView('list');
  const handleViewStatistics = () => setView('statistics');
  const handleViewTransformations = () => setView('transformations');
  const handleViewFillBlanks = () => setView('fillblanks');
  const handleViewPreposition = () => setView('preposition');

  // Función centralizada de navegación para el DropdownMenu
  const handleNavigate = (destination) => {
    switch (destination) {
      case 'statistics':
        setView('statistics');
        break;
      case 'prepositions':
        setView('preposition');
        break;
      case 'transformations':
        setView('transformations');
        break;
      case 'fillblanks':
        setView('fillblanks');
        break;
      case 'addword':
        setView('add');
        break;
      default:
        setView('menu');
        break;
    }
  };

  // Integración con Electron
  const { isElectron, showNotification } = useElectronIntegration((action) => {
    switch (action) {
      case 'new-word':
        setView('add');
        break;
      case 'word-list':
        setView('list');
        break;
      case 'practice':
        setView('practice');
        break;
      case 'export':
        if (view === 'list') {
          // Si ya estamos en la lista, no hacer nada (el usuario puede exportar desde ahí)
        } else {
          setView('list');
          showNotification('Export', 'Navigate to Word List to export your words');
        }
        break;
      case 'about':
        alert('WordBank v1.0.0\n\nA vocabulary learning application\nBuilt with React & Electron');
        break;
      default:
        break;
    }
  });

  const handleSaveWord = (newWord) => {
    setRefreshTrigger(prev => prev + 1);
    console.log('Word saved, triggering refresh:', newWord);
    
    // Mostrar notificación si estamos en Electron
    if (isElectron) {
      showNotification('Word Saved', `"${newWord.english}" has been added to your vocabulary!`);
    }
  };

  return (
    <div className="App">
      {view === 'menu' && (
        <Menu
          onAddWords={handleAddWords}
          onStartPractice={handleStartPractice}
          onWatchList={handleWatchList}
          onViewStatistics={handleViewStatistics}
          onViewTransformations={handleViewTransformations}
          onViewFillBlanks={handleViewFillBlanks}
          onViewPreposition={handleViewPreposition}
        />
      )}

      {view === 'add' && (
        <AddWord
          onBack={() => setView('menu')}
          onSave={handleSaveWord} 
          onNavigate={handleNavigate}
        />
      )}

      {view === 'practice' && (
        <Practice
          onBack={() => setView('menu')}
        />
      )}

      {view === 'list' && (
        <WordList 
          onBack={() => setView('menu')} 
          refreshTrigger={refreshTrigger}
        />
      )}

      {view === 'statistics' && (
        <Statistics 
          onBack={() => setView('menu')} 
          refreshTrigger={refreshTrigger}
          onNavigate={handleNavigate}
        />
      )}
      {view === 'transformations' && (
        <Transformations onBack={() => setView('menu')} onNavigate={handleNavigate} />
      )}
      {view === 'fillblanks' && (
        <FillBlanks onBack={() => setView('menu')} onNavigate={handleNavigate} />
      )}
      {view === 'preposition' && (
        <Preposition onBack={() => setView('menu')} onNavigate={handleNavigate} />
      )}
    </div>
  );
}

export default App;
