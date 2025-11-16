import { useEffect, useState, useCallback } from 'react';

export default function useIndexedDB(dbName = 'WordBankDB', storeName = 'words') {
  const [db, setDb] = useState(null);

  useEffect(() => {
    const request = window.indexedDB.open(dbName, 1);

    request.onerror = (event) => {
      console.error('IndexedDB error:', event.target.errorCode);
    };

    request.onsuccess = (event) => {
      setDb(event.target.result);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
      }
    };
  }, [dbName, storeName]);

  const addWord = useCallback((wordObj) => {
    if (!db) {
      console.warn('Database not ready yet');
      return;
    }
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    
    // Agregar estadísticas y disponibilidad por defecto si no existen
    const wordWithStats = {
      ...wordObj,
      correctCount: wordObj.correctCount || 0,
      totalAttempts: wordObj.totalAttempts || 0,
      successRate: wordObj.successRate || 0,
      available: wordObj.available !== undefined ? wordObj.available : true, // Por defecto disponible
      example: wordObj.example || '' // Frase de ejemplo por defecto vacía
    };
    
    store.add(wordWithStats);

    transaction.oncomplete = () => {
      console.log('Word saved to IndexedDB:', wordWithStats);
    };

    transaction.onerror = (event) => {
      console.error('Error saving word:', event.target.error);
    };
  }, [db, storeName]);

  const getAllWords = useCallback((callback) => {
    if (!db) {
      console.warn('Database not ready yet');
      callback([]);
      return;
    }
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();
    
    request.onsuccess = () => {
      console.log('Words retrieved from IndexedDB:', request.result);
      callback(request.result);
    };
    
    request.onerror = (event) => {
      console.error('Error retrieving words:', event.target.error);
      callback([]);
    };
  }, [db, storeName]);

  const deleteWord = useCallback((wordId) => {
    if (!db) {
      console.warn('Database not ready yet');
      return;
    }
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.delete(wordId);
    
    request.onsuccess = () => {
      console.log('Word deleted from IndexedDB, ID:', wordId);
    };
    
    request.onerror = (event) => {
      console.error('Error deleting word:', event.target.error);
    };
  }, [db, storeName]);

  const updateWord = useCallback((wordObj) => {
    if (!db) {
      console.warn('Database not ready yet');
      return;
    }
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.put(wordObj); // put actualiza si existe, add crea nuevo
    
    request.onsuccess = () => {
      console.log('Word updated in IndexedDB:', wordObj);
    };
    
    request.onerror = (event) => {
      console.error('Error updating word:', event.target.error);
    };
  }, [db, storeName]);

  const clearAllWords = useCallback((callback) => {
    if (!db) {
      console.warn('Database not ready yet');
      return;
    }
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.clear();
    
    request.onsuccess = () => {
      console.log('All words cleared from IndexedDB');
      if (callback) callback();
    };
    
    request.onerror = (event) => {
      console.error('Error clearing words:', event.target.error);
      if (callback) callback();
    };
  }, [db, storeName]);

  const importWords = useCallback((wordsArray, callback) => {
    if (!db || !Array.isArray(wordsArray)) {
      console.warn('Database not ready or invalid words array');
      if (callback) callback(false);
      return;
    }

    // Primero limpiar todas las palabras existentes
    clearAllWords(() => {
      // Luego agregar las nuevas palabras
      const transaction = db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      
      let successCount = 0;
      let totalWords = wordsArray.length;

      if (totalWords === 0) {
        if (callback) callback(true);
        return;
      }

      wordsArray.forEach((word, index) => {
        const wordToAdd = {
          id: Date.now() + index, // Generar nuevo ID único
          english: word.english || '',
          translation: word.translation || '',
          example: word.example || '', // Preservar ejemplo si existe
          // Preservar estadísticas si existen en el archivo importado
          correctCount: word.correctCount || 0,
          totalAttempts: word.totalAttempts || 0,
          successRate: word.successRate || 0,
          // Preservar disponibilidad si existe, por defecto true
          available: word.available !== undefined ? word.available : true
        };

        const request = store.add(wordToAdd);
        
        request.onsuccess = () => {
          successCount++;
          if (successCount === totalWords) {
            console.log(`Successfully imported ${successCount} words`);
            if (callback) callback(true);
          }
        };
        
        request.onerror = (event) => {
          console.error('Error importing word:', event.target.error);
          successCount++;
          if (successCount === totalWords) {
            if (callback) callback(false);
          }
        };
      });
    });
  }, [db, storeName, clearAllWords]);

  // Función para actualizar estadísticas de una palabra
  const updateWordStats = useCallback((wordId, isCorrect) => {
    if (!db) {
      console.warn('Database not ready yet');
      return;
    }
    
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const getRequest = store.get(wordId);
    
    getRequest.onsuccess = () => {
      const word = getRequest.result;
      if (word) {
        // Actualizar estadísticas
        word.totalAttempts = (word.totalAttempts || 0) + 1;
        word.correctCount = (word.correctCount || 0) + (isCorrect ? 1 : 0);
        word.successRate = word.totalAttempts > 0 ? (word.correctCount / word.totalAttempts) : 0;
        
        const putRequest = store.put(word);
        putRequest.onsuccess = () => {
          console.log(`Stats updated for word ${wordId}: ${word.correctCount}/${word.totalAttempts} (${(word.successRate * 100).toFixed(1)}%)`);
        };
        putRequest.onerror = (event) => {
          console.error('Error updating word stats:', event.target.error);
        };
      }
    };
    
    getRequest.onerror = (event) => {
      console.error('Error getting word for stats update:', event.target.error);
    };
  }, [db, storeName]);

  // Función para obtener palabras ordenadas por peor tasa de acierto
  const getWordsForWeakestMode = useCallback((callback) => {
    if (!db) {
      console.warn('Database not ready yet');
      callback([]);
      return;
    }
    
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();
    
    request.onsuccess = () => {
      let words = request.result;
      
      // Asegurar que todas las palabras tengan estadísticas
      words = words.map(word => ({
        ...word,
        correctCount: word.correctCount || 0,
        totalAttempts: word.totalAttempts || 0,
        successRate: word.totalAttempts > 0 ? (word.correctCount / word.totalAttempts) : 0
      }));
      
      // Ordenamiento inteligente para el modo weakest
      words.sort((a, b) => {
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
      
      console.log('Words for weakest mode:', words.map(w => `${w.english}: ${(w.successRate * 100).toFixed(1)}% (${w.correctCount}/${w.totalAttempts})`));
      callback(words);
    };
    
    request.onerror = (event) => {
      console.error('Error retrieving words for weakest mode:', event.target.error);
      callback([]);
    };
  }, [db, storeName]);

  // Función para obtener solo palabras disponibles (para juegos)
  const getAvailableWords = useCallback((callback) => {
    if (!db) {
      console.warn('Database not ready yet');
      callback([]);
      return;
    }
    const transaction = db.transaction([storeName], 'readonly');
    const store = transaction.objectStore(storeName);
    const request = store.getAll();
    
    request.onsuccess = () => {
      const allWords = request.result;
      // Filtrar solo palabras disponibles y asegurar que tengan el campo available
      const availableWords = allWords.filter(word => {
        // Si no tiene el campo available, se considera disponible por defecto
        return word.available !== false;
      }).map(word => ({
        ...word,
        available: word.available !== undefined ? word.available : true
      }));
      
      console.log('Available words retrieved:', availableWords.length, 'of', allWords.length);
      callback(availableWords);
    };
    
    request.onerror = (event) => {
      console.error('Error retrieving available words:', event.target.error);
      callback([]);
    };
  }, [db, storeName]);

  // Función para actualizar la disponibilidad de una palabra
  const toggleWordAvailability = useCallback((wordId, callback) => {
    if (!db) {
      console.warn('Database not ready yet');
      return;
    }
    
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const getRequest = store.get(wordId);
    
    getRequest.onsuccess = () => {
      const word = getRequest.result;
      if (word) {
        // Cambiar el estado de disponibilidad
        word.available = !word.available;
        
        const putRequest = store.put(word);
        putRequest.onsuccess = () => {
          console.log(`Word ${wordId} availability toggled to:`, word.available);
          if (callback) callback(word.available);
        };
        putRequest.onerror = (event) => {
          console.error('Error updating word availability:', event.target.error);
          if (callback) callback(null);
        };
      }
    };
    
    getRequest.onerror = (event) => {
      console.error('Error getting word for availability toggle:', event.target.error);
      if (callback) callback(null);
    };
  }, [db, storeName]);

  // Función para habilitar todas las palabras
  const enableAllWords = useCallback((callback) => {
    if (!db) {
      console.warn('Database not ready yet');
      if (callback) callback(false);
      return;
    }
    
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const getAllRequest = store.getAll();
    
    getAllRequest.onsuccess = () => {
      const allWords = getAllRequest.result;
      let updateCount = 0;
      let totalWords = allWords.length;
      
      if (totalWords === 0) {
        console.log('No words to enable');
        if (callback) callback(true);
        return;
      }
      
      // Actualizar todas las palabras para que estén disponibles
      allWords.forEach((word) => {
        word.available = true;
        
        const putRequest = store.put(word);
        putRequest.onsuccess = () => {
          updateCount++;
          if (updateCount === totalWords) {
            console.log(`Successfully enabled all ${totalWords} words`);
            if (callback) callback(true);
          }
        };
        putRequest.onerror = (event) => {
          console.error('Error enabling word:', event.target.error);
          updateCount++;
          if (updateCount === totalWords) {
            if (callback) callback(false);
          }
        };
      });
    };
    
    getAllRequest.onerror = (event) => {
      console.error('Error getting words for enable all operation:', event.target.error);
      if (callback) callback(false);
    };
  }, [db, storeName]);

  // Función para resetear todas las estadísticas
  const resetAllStats = useCallback((callback) => {
    if (!db) {
      console.warn('Database not ready yet');
      if (callback) callback(false);
      return;
    }
    
    const transaction = db.transaction([storeName], 'readwrite');
    const store = transaction.objectStore(storeName);
    const getAllRequest = store.getAll();
    
    getAllRequest.onsuccess = () => {
      const allWords = getAllRequest.result;
      let updateCount = 0;
      let totalWords = allWords.length;
      
      if (totalWords === 0) {
        console.log('No words to reset stats');
        if (callback) callback(true);
        return;
      }
      
      // Resetear estadísticas de todas las palabras
      allWords.forEach((word) => {
        word.correctCount = 0;
        word.totalAttempts = 0;
        word.successRate = 0;
        
        const putRequest = store.put(word);
        putRequest.onsuccess = () => {
          updateCount++;
          if (updateCount === totalWords) {
            console.log(`Successfully reset stats for all ${totalWords} words`);
            if (callback) callback(true);
          }
        };
        putRequest.onerror = (event) => {
          console.error('Error resetting word stats:', event.target.error);
          updateCount++;
          if (updateCount === totalWords) {
            if (callback) callback(false);
          }
        };
      });
    };
    
    getAllRequest.onerror = (event) => {
      console.error('Error getting words for reset stats operation:', event.target.error);
      if (callback) callback(false);
    };
  }, [db, storeName]);

  return { 
    addWord, 
    getAllWords, 
    deleteWord, 
    updateWord, 
    clearAllWords, 
    importWords, 
    updateWordStats, 
    getWordsForWeakestMode, 
    getAvailableWords,
    toggleWordAvailability,
    enableAllWords,
    resetAllStats,
    db 
  };
}
