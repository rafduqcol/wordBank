import React, { useState, useEffect, useRef } from 'react';
import './practice.css';
import useIndexedDB from '../../hooks/useIndexedDB';

export default function Practice({ onBack }) {
  const { getAllWords, updateWordStats, getWordsForWeakestMode, getAvailableWords, toggleWordAvailability } = useIndexedDB();
  const [words, setWords] = useState([]);
  const [gameMode, setGameMode] = useState(null); // 'english', 'spanish', or 'weakest'
  const [currentWord, setCurrentWord] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [streak, setStreak] = useState(0);
  const [isCorrect, setIsCorrect] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState('');
  const [modalType, setModalType] = useState('success');
  const [showHint, setShowHint] = useState(false); // Estado para controlar la visibilidad del hint
  const [isWordDisabled, setIsWordDisabled] = useState(false); // Estado para controlar si la palabra actual está deshabilitada
  
  // Ref para auto-focus del input
  const inputRef = useRef(null);
  
  // Sistema de baraja para distribución más justa
  const [wordDeck, setWordDeck] = useState([]);
  const [deckIndex, setDeckIndex] = useState(0);

  useEffect(() => {
    if (gameMode === 'weakest') {
      // Para el modo weakest, primero obtener palabras disponibles y luego filtrar las más débiles
      getAvailableWords((availableWords) => {
        if (availableWords.length === 0) {
          setWords([]);
          return;
        }
        
        // Filtrar y ordenar las palabras más débiles entre las disponibles
        const wordsWithStats = availableWords.map(word => ({
          ...word,
          correctCount: word.correctCount || 0,
          totalAttempts: word.totalAttempts || 0,
          successRate: word.totalAttempts > 0 ? (word.correctCount / word.totalAttempts) : 0
        }));
        
        // Ordenamiento inteligente para el modo weakest
        wordsWithStats.sort((a, b) => {
          // 1. Palabras nunca intentadas van primero (prioridad máxima)
          if (a.totalAttempts === 0 && b.totalAttempts === 0) return 0;
          if (a.totalAttempts === 0) return -1;
          if (b.totalAttempts === 0) return 1;
          
          // 2. Si ambas tienen intentos, ordenar por tasa de acierto (peor primero)
          const successDiff = a.successRate - b.successRate;
          if (Math.abs(successDiff) > 0.01) { // Diferencia significativa en tasa de acierto
            return successDiff;
          }
          
          // 3. Si tienen tasas similares, priorizar las que han sido intentadas menos veces
          return a.totalAttempts - b.totalAttempts;
        });
        
        // Filtrar para priorizar palabras que realmente necesitan práctica
        const priorityWords = wordsWithStats.filter(word => {
          // Incluir palabras nunca intentadas
          if (word.totalAttempts === 0) return true;
          // Incluir palabras con menos del 80% de acierto
          if (word.successRate < 0.8) return true;
          // Incluir palabras intentadas pocas veces (menos de 3 intentos)
          if (word.totalAttempts < 3) return true;
          return false;
        });
        
        // Si hay palabras prioritarias, usar esas; si no, usar todas pero ordenadas
        const finalWords = priorityWords.length > 0 ? priorityWords : wordsWithStats;
        
        // Debug: Mostrar las primeras 5 palabras ordenadas
        console.log('🎯 Weakest Words Mode - First 5 words:');
        finalWords.slice(0, 5).forEach((word, index) => {
          console.log(`${index + 1}. ${word.english} → ${word.translation} | ${(word.successRate * 100).toFixed(1)}% (${word.correctCount}/${word.totalAttempts})`);
        });
        
        setWords(finalWords);
        // Crear automáticamente un nuevo deck ordenado (sin shuffle para mantener el orden)
        setWordDeck(finalWords);
        setDeckIndex(1); // Establecer índice en 1 para la próxima palabra
        setCurrentWord(finalWords[0] || null);
      });
    } else {
      // Para los otros modos, usar solo palabras disponibles
      getAvailableWords(setWords);
    }
  }, [getAvailableWords, getWordsForWeakestMode, gameMode]);

  // useEffect para inicializar palabras en modos que no son "weakest"
  useEffect(() => {
    if (words.length > 0 && gameMode && gameMode !== 'weakest') {
      const newDeck = createNewDeck(words);
      if (newDeck.length > 0) {
        setCurrentWord(newDeck[0]);
        setDeckIndex(1); // Establecer índice en 1 para la próxima palabra
        setWordDeck(newDeck); // Asegurar que el deck esté establecido
      }
    }
  }, [words, gameMode]);

  // useEffect para manejar Enter en el modal de resultado
  useEffect(() => {
    const handleKeyPress = (event) => {
      if (event.key === 'Enter' && showModal) {
        event.preventDefault();
        nextQuestion();
      }
    };

    if (showModal) {
      document.addEventListener('keydown', handleKeyPress);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [showModal]);

  // useEffect para auto-focus en el input cuando cambia la pregunta o se cierra el modal
  useEffect(() => {
    if (currentWord && !showModal && inputRef.current) {
      // Pequeño delay para asegurar que el DOM esté listo
      setTimeout(() => {
        inputRef.current.focus();
      }, 100);
    }
  }, [currentWord, showModal]);

  // Función para capitalizar solo la primera letra, manteniendo el resto igual
  const capitalizeFirst = (str) => {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  // Función para mezclar array (Fisher-Yates shuffle)
  const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  };

  // Función para crear una nueva baraja
  const createNewDeck = (wordsArray) => {
    // En modo "weakest", mantener el orden; en otros modos, mezclar
    const deck = gameMode === 'weakest' ? [...wordsArray] : shuffleArray(wordsArray);
    setWordDeck(deck);
    setDeckIndex(0);
    return deck;
  };

  const selectMode = (mode) => {
    setGameMode(mode);
    // El useEffect se encargará de cargar y ordenar las palabras automáticamente
    // No necesitamos lógica duplicada aquí
  };

  const startNewRound = (deck = wordDeck) => {
    if (words.length === 0) return;
    
    // Si no hay baraja o se acabó, crear una nueva
    if (!deck || deck.length === 0 || deckIndex >= deck.length) {
      const newDeck = createNewDeck(words);
      setCurrentWord(newDeck[0]);
      setDeckIndex(1);
    } else {
      // Usar la siguiente palabra de la baraja
      setCurrentWord(deck[deckIndex]);
      setDeckIndex(prev => prev + 1);
    }
    
    setUserAnswer('');
    setIsCorrect(null);
    setShowResult(false);
    setShowHint(false); // Resetear hint al cambiar de palabra
    setIsWordDisabled(false); // Resetear estado de disable al cambiar de palabra
  };

  const toggleHint = () => {
    setShowHint(!showHint);
  };

  const toggleCurrentWordAvailability = () => {
    if (!currentWord) return;
    
    // Toggle la disponibilidad de la palabra actual
    toggleWordAvailability(currentWord.id);
    
    // Cambiar el estado del botón
    setIsWordDisabled(!isWordDisabled);
  };

  const checkAnswer = () => {
    if (!currentWord || !userAnswer.trim()) return;

    const correctAnswer = (gameMode === 'english' || gameMode === 'weakest')
      ? currentWord.translation 
      : currentWord.english;
    
    // Función helper para remover contenido entre paréntesis
    const removeParentheses = (text) => {
      return text.replace(/\s*\([^)]*\)/g, '').trim();
    };
    
    // Permitir múltiples respuestas separadas por coma
    const userAnswers = userAnswer.toLowerCase().split(',').map(answer => answer.trim());
    const correctAnswers = correctAnswer.toLowerCase().split(',').map(answer => answer.trim());
    
    // La respuesta es correcta si al menos una de las respuestas del usuario coincide con alguna de las correctas
    // Se compara tanto la respuesta original como la versión sin paréntesis
    const isAnswerCorrect = userAnswers.some(userAns => 
      correctAnswers.some(correctAns => {
        // Comparación exacta
        if (userAns === correctAns) return true;
        
        // Comparación sin paréntesis
        const userAnsClean = removeParentheses(userAns);
        const correctAnsClean = removeParentheses(correctAns);
        
        return userAnsClean === correctAnsClean || userAns === correctAnsClean;
      })
    );
    
    setIsCorrect(isAnswerCorrect);
    
    // Actualizar estadísticas de la palabra
    if (currentWord && currentWord.id) {
      updateWordStats(currentWord.id, isAnswerCorrect);
    }
    
    if (isAnswerCorrect) {
      setStreak(streak + 1);
      if (correctAnswers.length > 1) {
        const highlightedWords = correctAnswers.map(word => `<span class="highlight-word">${capitalizeFirst(word)}</span>`).join(', ');
        setModalMessage(`Correct! The word could be one of: <br> ${highlightedWords}`);
      } else {
        setModalMessage(`Correct! The word was: <span class="highlight-word">${capitalizeFirst(correctAnswers[0])}</span>`);
      }
      setModalType('success');
    } else {
      setStreak(0);
      if (correctAnswers.length > 1) {
        const highlightedWords = correctAnswers.map(word => `<span class="highlight-word">${capitalizeFirst(word)}</span>`).join(', ');
        setModalMessage(`Incorrect! The correct answers are: ${highlightedWords}`);
      } else {
        setModalMessage(`Incorrect! The correct answer is: <span class="highlight-word">${capitalizeFirst(correctAnswer)}</span>`);
      }
      setModalType('error');
    }
    
    setShowModal(true);
  };

  const nextQuestion = () => {
    setShowModal(false);
    startNewRound();
  };

  const closeModal = () => {
    setShowModal(false);
  };

  const speakWord = (text, language = 'en-US') => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 0.8;
      utterance.pitch = 1;
      utterance.volume = 1;
      
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Speech synthesis not supported in your browser');
    }
  };

  const handleSpeakCurrentWord = () => {
    if (!currentWord) return;
    
    speakWord(currentWord.english, 'en-US');
  };

  const handleSpeakCorrectAnswer = () => {
    if (!currentWord) return;
    
    speakWord(currentWord.english, 'en-US');
  };

  const resetGame = () => {
    setGameMode(null);
    setCurrentWord(null);
    setUserAnswer('');
    setStreak(0);
    setIsCorrect(null);
    setShowResult(false);
  };

  if (words.length === 0) {
    return (
      <div className="practice-container">
        <div className="no-words">
          <h2>No Words Available</h2>
          <p>Please add some words first to start practicing!</p>
          <button className="practice-button back" onClick={onBack}>
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  if (!gameMode) {
    return (
      <div className="practice-container">
        <h1 className="practice-title">Choose Practice Mode</h1>
        <div className="mode-selection">
          <button 
            className="mode-button english" 
            onClick={() => selectMode('english')}
          >
            English → Spanish
            <span className="mode-description">
              See English word, type Spanish translation
            </span>
          </button>
          <button 
            className="mode-button spanish" 
            onClick={() => selectMode('spanish')}
          >
            Spanish → English
            <span className="mode-description">
              See Spanish word, type English translation
            </span>
          </button>
          <button 
            className="mode-button weakest" 
            onClick={() => selectMode('weakest')}
          >
            🎯 Weakest Words
            <span className="mode-description">
              Practice words with lowest success rate (beta)
            </span>
          </button>
        </div>
        <button className="practice-button back" onClick={onBack}>
          Back to Menu
        </button>
      </div>
    );
  }

  return (
    <div className="practice-container">
      <div className="game-header">
        <div className="streak">
          Streak: <span className="streak-number">{streak}</span>
        </div>
        
        <div className="deck-progress">
          Card {deckIndex} of {wordDeck.length || words.length}
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${wordDeck.length ? (deckIndex / wordDeck.length) * 100 : 0}%` }}
            ></div>
          </div>
        </div>
        
        {gameMode !== 'weakest' && (
          <div className="mode-indicator">
            {gameMode === 'english' ? 'English → Spanish' : 'Spanish → English'}
          </div>
        )}
        {currentWord && gameMode === 'weakest' && (
          <div className="stats-indicator">
            Success Rate: {((currentWord.successRate || 0) * 100).toFixed(1)}% 
            ({currentWord.correctCount || 0}/{currentWord.totalAttempts || 0})
          </div>
        )}
      </div>

      <div className="game-content">
        <div className="word-display">
          <h2 className="question-label">
            {gameMode === 'english' ? 'Translate this English word' : 
             gameMode === 'spanish' ? 'Translate this Spanish word' :
             'Practice this weak word:'}
          </h2>
          <div className="current-word">
            {currentWord && capitalizeFirst(
              gameMode === 'english' || gameMode === 'weakest' ? currentWord.english : currentWord.translation
            )}
          </div>
          
          <div className="action-buttons">
            <button 
              className="speak-button" 
              onClick={handleSpeakCurrentWord}
              title="Listen to English pronunciation"
            >
              <svg className="button-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"></path>
                <path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
                <path d="M18 6a8 8 0 010 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
              </svg>
              Listen (English)
            </button>
            
            {/* Botón Hint - solo si existe ejemplo */}
            {currentWord && currentWord.example && (
              <button 
                className="hint-button" 
                onClick={toggleHint}
                title={showHint ? "Hide example" : "Show example"}
              >
                <svg className="button-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2a7 7 0 00-7 7c0 3 2 5 4 6h6c2-1 4-3 4-6a7 7 0 00-7-7z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path>
                  <path d="M10 17h4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
                  <path d="M9 21h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
                </svg>
                {showHint ? "Hide Hint" : "Hint"}
              </button>
            )}
            
            {/* Botón Toggle Availability - siempre disponible */}
            <button 
              className={`disable-button ${isWordDisabled ? 'disabled' : ''}`}
              onClick={toggleCurrentWordAvailability}
              title={isWordDisabled ? "Click to enable this word again" : "Mark this word as learned (disable from future games)"}
            >
              {isWordDisabled ? '↻ Enable' : '✓ Disable'}
            </button>
          </div>
          
          {/* Mostrar frase de ejemplo solo si showHint es true */}
          {currentWord && currentWord.example && showHint && (
            <div className="example-sentence">
              <span className="example-label">Definition</span>
              <div className="example-text">{currentWord.example}</div>
            </div>
          )}
          
        </div>

        <div className="answer-section">
          <input
            ref={inputRef}
            type="text"
            placeholder="Type your answer... (multiple answers: word1, word2)"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !showModal && checkAnswer()}
            className="answer-input"
            disabled={showModal}
          />
          
          <button 
            className="practice-button check" 
            onClick={checkAnswer}
            disabled={!userAnswer.trim() || showModal}
          >
            Check Answer
          </button>
        </div>
      </div>

      <div className="game-controls">
        <button className="practice-button reset" onClick={resetGame}>
          Change Mode
        </button>
        <button className="practice-button back" onClick={onBack}>
          Back to Menu
        </button>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className={`modal-header ${modalType}`}>
              <span className="modal-icon">
                {modalType === 'success' ? '✅' : '❌'}
              </span>
              <h3 className="modal-title">
                {modalType === 'success' ? 'Correct!' : 'Incorrect!'}
              </h3>
            </div>
            <div className="modal-body">
              <p className="modal-message" dangerouslySetInnerHTML={{ __html: modalMessage }}></p>
            </div>
            <div className="modal-footer">
              <button className="modal-button speak" onClick={handleSpeakCorrectAnswer}>
                <svg className="button-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"></path>
                  <path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
                  <path d="M18 6a8 8 0 010 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"></path>
                </svg>
                Hear English
              </button>
              <button className="modal-button next" onClick={nextQuestion}>
                Next Question
              </button>
              <button className="modal-button close" onClick={closeModal}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}