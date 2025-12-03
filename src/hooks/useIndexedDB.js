import { useEffect, useState, useCallback } from 'react';

export default function useIndexedDB(dbName = 'WordBankDB', storeName = 'words') {
  const [db, setDb] = useState(null);

  useEffect(() => {
    // Versión 5: añade store 'prepositions' y mantiene migraciones previas
    const request = window.indexedDB.open(dbName, 5);

    request.onerror = (event) => {
      console.error('IndexedDB error:', event.target.errorCode);
    };

    request.onsuccess = (event) => {
      setDb(event.target.result);
    };

    request.onupgradeneeded = (event) => {
      const database = event.target.result;
      const oldVersion = event.oldVersion || 0;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
      }
      if (!database.objectStoreNames.contains('transformations')) {
        database.createObjectStore('transformations', { keyPath: 'id', autoIncrement: true });
      }
      if (!database.objectStoreNames.contains('fillblanks')) {
        database.createObjectStore('fillblanks', { keyPath: 'id', autoIncrement: true });
      }
      if (!database.objectStoreNames.contains('prepositions')) {
        database.createObjectStore('prepositions', { keyPath: 'id', autoIncrement: true });
      }
      // Migración a v3: asegurar que cada registro tenga 'transformations' y 'translations' como arrays separados
      if (oldVersion < 3 && database.objectStoreNames.contains('transformations')) {
        const transStore = event.currentTarget.transaction.objectStore('transformations');
        const getAllReq = transStore.getAll();
        getAllReq.onsuccess = () => {
          const items = getAllReq.result || [];
          items.forEach(item => {
            let updated = { ...item };
            // Si no existe transformations, usar 'translations' previa como transformations por compatibilidad
            if (!Array.isArray(updated.transformations)) {
              if (Array.isArray(updated.translations)) {
                updated.transformations = [...updated.translations];
              } else if (typeof updated.translations === 'string') {
                updated.transformations = updated.translations.split(',').map(s=>s.trim()).filter(Boolean);
              } else {
                updated.transformations = [];
              }
            }
            // Asegurar 'translations' como array independiente (antes era primera traducción o no existía)
            if (!Array.isArray(updated.translations)) {
              const first = Array.isArray(updated.transformations) && updated.transformations.length > 0 ? updated.transformations[0] : '';
              updated.translations = first ? [first] : [];
            }
            transStore.put(updated);
          });
        };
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

  // API Transformations aislada
  const getAllTransformations = useCallback((callback) => {
    if (!db) { console.warn('Database not ready yet'); callback([]); return; }
    const tx = db.transaction(['transformations'], 'readonly');
    const store = tx.objectStore('transformations');
    const req = store.getAll();
    req.onsuccess = () => {
      const list = req.result.map(t => ({
        ...t,
        transformations: Array.isArray(t.transformations) ? t.transformations : [],
        translations: Array.isArray(t.translations) ? t.translations : []
      }));
      // Más recientes primero
      list.sort((a,b) => (b.id||0) - (a.id||0));
      callback(list);
    };
    req.onerror = () => { console.error('Error retrieving transformations'); callback([]); };
  }, [db]);

  const addTransformation = useCallback((original, transformationsInput, translationsInput, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const o = (original||'').trim();
    const toArray = (v) => Array.isArray(v)
      ? v.map(s=>String(s).trim()).filter(Boolean)
      : String(v||'').split(',').map(s=>s.trim()).filter(Boolean);
    const transfs = toArray(transformationsInput);
    const transls = toArray(translationsInput);
    if (!o || (transfs.length===0 && transls.length===0)) { if (callback) callback(false); return; }
    const tx = db.transaction(['transformations'], 'readwrite');
    const store = tx.objectStore('transformations');
    const obj = { original: o, transformations: transfs, translations: transls };
    const addReq = store.add(obj);
    addReq.onsuccess = () => { if (callback) callback(true); };
    addReq.onerror = () => { console.error('Error adding transformation'); if (callback) callback(false); };
  }, [db]);

  const deleteTransformation = useCallback((id, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const tx = db.transaction(['transformations'], 'readwrite');
    const store = tx.objectStore('transformations');
    const delReq = store.delete(id);
    delReq.onsuccess = () => { if (callback) callback(true); };
    delReq.onerror = () => { console.error('Error deleting transformation'); if (callback) callback(false); };
  }, [db]);

  const updateTransformation = useCallback((obj, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    if (!obj || !obj.id) { console.warn('Invalid transformation object'); if (callback) callback(false); return; }
    const tx = db.transaction(['transformations'], 'readwrite');
    const store = tx.objectStore('transformations');
    const putReq = store.put(obj);
    putReq.onsuccess = () => { if (callback) callback(true); };
    putReq.onerror = () => { console.error('Error updating transformation'); if (callback) callback(false); };
  }, [db]);

  const clearAllTransformations = useCallback((callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const tx = db.transaction(['transformations'], 'readwrite');
    const store = tx.objectStore('transformations');
    const clr = store.clear();
    clr.onsuccess = () => { if (callback) callback(true); };
    clr.onerror = () => { console.error('Error clearing transformations'); if (callback) callback(false); };
  }, [db]);

  const importTransformations = useCallback((list, callback) => {
    if (!db || !Array.isArray(list)) { console.warn('Database not ready or invalid list'); if (callback) callback(false); return; }
    clearAllTransformations(() => {
      const tx = db.transaction(['transformations'], 'readwrite');
      const store = tx.objectStore('transformations');
      let done = 0; const total = list.length;
      if (total === 0) { if (callback) callback(true); return; }
      list.forEach((item, idx) => {
        const original = (item.original || item.word || '').trim();
        const toArray = (v) => Array.isArray(v)
          ? v.map(s=>String(s).trim()).filter(Boolean)
          : (typeof v === 'string' ? v.split(',').map(s=>s.trim()).filter(Boolean) : []);
        // Compatibilidad: aceptar 'transformation' (string|array) y 'transformations' (array)
        const transformations = Array.isArray(item.transformations)
          ? toArray(item.transformations)
          : toArray(item.transformation);
        // Compatibilidad: aceptar 'translation' (string|array) y 'translations' (array)
        const translations = Array.isArray(item.translations)
          ? toArray(item.translations)
          : toArray(item.translation);
        const obj = { id: Date.now() + idx, original, transformations, translations };
        const req = store.add(obj);
        req.onsuccess = () => { done++; if (done === total && callback) callback(true); };
        req.onerror = () => { console.error('Error importing transformation'); done++; if (done === total && callback) callback(false); };
      });
    });
  }, [db, clearAllTransformations]);

  // Fill the Blanks API
  const getAllFillBlanks = useCallback((callback) => {
    if (!db) { console.warn('Database not ready yet'); callback([]); return; }
    const tx = db.transaction(['fillblanks'], 'readonly');
    const store = tx.objectStore('fillblanks');
    const req = store.getAll();
    req.onsuccess = () => {
      const list = (req.result || []).map(it => ({ ...it }));
      list.sort((a,b)=>(b.id||0)-(a.id||0));
      callback(list);
    };
    req.onerror = () => { console.error('Error retrieving fill blanks'); callback([]); };
  }, [db]);

  const addFillBlank = useCallback((original, translation, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const o = (original||'').trim();
    const t = (translation||'').trim();
    if (!o || !t) { if (callback) callback(false); return; }
    const tx = db.transaction(['fillblanks'], 'readwrite');
    const store = tx.objectStore('fillblanks');
    const obj = { original: o, translation: t };
    const addReq = store.add(obj);
    addReq.onsuccess = () => { if (callback) callback(true); };
    addReq.onerror = () => { console.error('Error adding fill blank'); if (callback) callback(false); };
  }, [db]);

  const updateFillBlank = useCallback((obj, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    if (!obj || !obj.id) { console.warn('Invalid fill blank object'); if (callback) callback(false); return; }
    const tx = db.transaction(['fillblanks'], 'readwrite');
    const store = tx.objectStore('fillblanks');
    const putReq = store.put(obj);
    putReq.onsuccess = () => { if (callback) callback(true); };
    putReq.onerror = () => { console.error('Error updating fill blank'); if (callback) callback(false); };
  }, [db]);

  const deleteFillBlank = useCallback((id, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const tx = db.transaction(['fillblanks'], 'readwrite');
    const store = tx.objectStore('fillblanks');
    const delReq = store.delete(id);
    delReq.onsuccess = () => { if (callback) callback(true); };
    delReq.onerror = () => { console.error('Error deleting fill blank'); if (callback) callback(false); };
  }, [db]);

  const clearAllFillBlanks = useCallback((callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const tx = db.transaction(['fillblanks'], 'readwrite');
    const store = tx.objectStore('fillblanks');
    const clr = store.clear();
    clr.onsuccess = () => { if (callback) callback(true); };
    clr.onerror = () => { console.error('Error clearing fill blanks'); if (callback) callback(false); };
  }, [db]);

  const importFillBlanks = useCallback((list, callback) => {
    if (!db || !Array.isArray(list)) { console.warn('Database not ready or invalid list'); if (callback) callback(false); return; }
    clearAllFillBlanks(() => {
      const tx = db.transaction(['fillblanks'], 'readwrite');
      const store = tx.objectStore('fillblanks');
      let done = 0; const total = list.length;
      if (total === 0) { if (callback) callback(true); return; }
      list.forEach((item, idx) => {
        const original = (item.original || item.word || '').trim();
        const translation = (item.translation || '').trim();
        if (!original || !translation) { done++; if (done === total && callback) callback(false); return; }
        const obj = { id: Date.now() + idx, original, translation };
        const req = store.add(obj);
        req.onsuccess = () => { done++; if (done === total && callback) callback(true); };
        req.onerror = () => { console.error('Error importing fill blank'); done++; if (done === total && callback) callback(false); };
      });
    });
  }, [db, clearAllFillBlanks]);

  // Prepositions API
  const getAllPrepositions = useCallback((callback) => {
    if (!db) { console.warn('Database not ready yet'); callback([]); return; }
    const tx = db.transaction(['prepositions'], 'readonly');
    const store = tx.objectStore('prepositions');
    const req = store.getAll();
    req.onsuccess = () => {
      const list = (req.result || []).map(it => ({ ...it }));
      list.sort((a,b)=>(b.id||0)-(a.id||0));
      callback(list);
    };
    req.onerror = () => { console.error('Error retrieving prepositions'); callback([]); };
  }, [db]);

  const addPreposition = useCallback((preposition, translation, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const p = (preposition||'').trim();
    const t = (translation||'').trim();
    if (!p || !t) { if (callback) callback(false); return; }
    const tx = db.transaction(['prepositions'], 'readwrite');
    const store = tx.objectStore('prepositions');
    const obj = { preposition: p, translation: t };
    const addReq = store.add(obj);
    addReq.onsuccess = () => { if (callback) callback(true); };
    addReq.onerror = () => { console.error('Error adding preposition'); if (callback) callback(false); };
  }, [db]);

  const updatePreposition = useCallback((obj, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    if (!obj || !obj.id) { console.warn('Invalid preposition object'); if (callback) callback(false); return; }
    const tx = db.transaction(['prepositions'], 'readwrite');
    const store = tx.objectStore('prepositions');
    const putReq = store.put(obj);
    putReq.onsuccess = () => { if (callback) callback(true); };
    putReq.onerror = () => { console.error('Error updating preposition'); if (callback) callback(false); };
  }, [db]);

  const deletePreposition = useCallback((id, callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const tx = db.transaction(['prepositions'], 'readwrite');
    const store = tx.objectStore('prepositions');
    const delReq = store.delete(id);
    delReq.onsuccess = () => { if (callback) callback(true); };
    delReq.onerror = () => { console.error('Error deleting preposition'); if (callback) callback(false); };
  }, [db]);

  const clearAllPrepositions = useCallback((callback) => {
    if (!db) { console.warn('Database not ready yet'); if (callback) callback(false); return; }
    const tx = db.transaction(['prepositions'], 'readwrite');
    const store = tx.objectStore('prepositions');
    const clr = store.clear();
    clr.onsuccess = () => { if (callback) callback(true); };
    clr.onerror = () => { console.error('Error clearing prepositions'); if (callback) callback(false); };
  }, [db]);

  const importPrepositions = useCallback((list, callback) => {
    if (!db || !Array.isArray(list)) { console.warn('Database not ready or invalid list'); if (callback) callback(false); return; }
    clearAllPrepositions(() => {
      const tx = db.transaction(['prepositions'], 'readwrite');
      const store = tx.objectStore('prepositions');
      let done = 0; const total = list.length;
      if (total === 0) { if (callback) callback(true); return; }
      list.forEach((item, idx) => {
        const preposition = (item.preposition || '').trim();
        const translation = (item.translation || '').trim();
        if (!preposition || !translation) { done++; if (done === total && callback) callback(false); return; }
        const obj = { id: Date.now() + idx, preposition, translation };
        const req = store.add(obj);
        req.onsuccess = () => { done++; if (done === total && callback) callback(true); };
        req.onerror = () => { console.error('Error importing preposition'); done++; if (done === total && callback) callback(false); };
      });
    });
  }, [db, clearAllPrepositions]);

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
    // Transformations
    getAllTransformations,
    addTransformation,
    deleteTransformation,
    updateTransformation,
    clearAllTransformations,
    importTransformations,
    // Fill the Blanks
    getAllFillBlanks,
    addFillBlank,
    updateFillBlank,
    deleteFillBlank,
    clearAllFillBlanks,
    importFillBlanks,
    // Prepositions
    getAllPrepositions,
    addPreposition,
    updatePreposition,
    deletePreposition,
    clearAllPrepositions,
    importPrepositions,
    db 
  };
}
