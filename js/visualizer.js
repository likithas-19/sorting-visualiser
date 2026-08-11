// Visualizer Engine State
export const visualizerState = {
  array: [],
  initialArray: [], // Stores initial array before sorting, for exact resets
  size: 50,
  speed: 50, // in milliseconds
  comparisons: 0,
  swaps: 0,
  activeAlgorithm: "bubble",
  status: "idle", // 'idle', 'sorting', 'paused', 'finished'
  history: [], // Stores results of completed runs: { algorithm, size, comparisons, swaps, time }
  
  // Timer State
  timerInterval: null,
  startTime: null,
  elapsedTime: 0
};

// Control Flags for Async Loop
let cancellationRequested = false;
let isPaused = false;
let pausePromiseResolve = null;

// DOM Selectors
let container = null;
let comparisonsEl = null;
let swapsEl = null;
let timeEl = null;
let statusEl = null;
let logMessageEl = null;
let progressFillEl = null;
let progressTextEl = null;

// Initialize Visualizer DOM references
export function initVisualizerElements() {
  container = document.getElementById("bars-container");
  comparisonsEl = document.getElementById("stat-comparisons");
  swapsEl = document.getElementById("stat-swaps");
  timeEl = document.getElementById("stat-time");
  statusEl = document.getElementById("stat-status");
  logMessageEl = document.getElementById("log-message");
  progressFillEl = document.getElementById("progress-fill");
  progressTextEl = document.getElementById("progress-text");
}

// Helpers for Delays and Pause States
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function checkPauseAndCancellation() {
  if (cancellationRequested) {
    throw new Error("SORTING_CANCELLED");
  }
  if (isPaused) {
    visualizerState.status = "paused";
    updateUIStatus();
    logAction("Sorting paused. Click resume to continue.");
    await new Promise(resolve => {
      pausePromiseResolve = resolve;
    });
    visualizerState.status = "sorting";
    updateUIStatus();
    logAction("Sorting resumed...");
  }
}

async function delay() {
  await checkPauseAndCancellation();
  await sleep(visualizerState.speed);
  await checkPauseAndCancellation();
}

// Timer Functions
function startTimer() {
  visualizerState.startTime = Date.now() - visualizerState.elapsedTime;
  visualizerState.timerInterval = setInterval(() => {
    const elapsedMs = Date.now() - visualizerState.startTime;
    visualizerState.elapsedTime = elapsedMs;
    if (timeEl) {
      timeEl.textContent = (elapsedMs / 1000).toFixed(2) + "s";
    }
  }, 10);
}

function stopTimer() {
  if (visualizerState.timerInterval) {
    clearInterval(visualizerState.timerInterval);
    visualizerState.timerInterval = null;
  }
}

function resetTimer() {
  stopTimer();
  visualizerState.elapsedTime = 0;
  if (timeEl) {
    timeEl.textContent = "0.00s";
  }
}

// UI State Synchronization
function logAction(message) {
  if (logMessageEl) {
    logMessageEl.textContent = message;
  }
}

function updateProgress(percent) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (progressFillEl) progressFillEl.style.width = clamped + "%";
  if (progressTextEl) progressTextEl.textContent = clamped + "%";
}

function updateUIStatus() {
  if (statusEl) {
    statusEl.textContent = visualizerState.status.toUpperCase();
    
    // Color code status
    statusEl.className = "stat-value";
    if (visualizerState.status === "sorting") {
      statusEl.style.color = "var(--secondary)";
    } else if (visualizerState.status === "paused") {
      statusEl.style.color = "var(--warning)";
    } else if (visualizerState.status === "finished") {
      statusEl.style.color = "var(--success)";
    } else {
      statusEl.style.color = "var(--text-muted)";
    }
  }
}

function incrementComparisons() {
  visualizerState.comparisons++;
  if (comparisonsEl) {
    comparisonsEl.textContent = visualizerState.comparisons;
  }
}

function incrementSwaps() {
  visualizerState.swaps++;
  if (swapsEl) {
    swapsEl.textContent = visualizerState.swaps;
  }
}

// Array Generation and Rendering
export function generateRandomArray(size) {
  cancelSorting();
  visualizerState.size = size;
  visualizerState.array = [];
  
  for (let i = 0; i < size; i++) {
    // Random integer between 5 and 100
    visualizerState.array.push(Math.floor(Math.random() * 96) + 5);
  }
  
  visualizerState.initialArray = [...visualizerState.array];
  renderArray();
  resetStats();
  logAction(`Generated a new random array of size ${size}.`);
}

export function setCustomArray(customArr) {
  cancelSorting();
  visualizerState.array = [...customArr];
  visualizerState.size = customArr.length;
  visualizerState.initialArray = [...visualizerState.array];
  
  renderArray();
  resetStats();
  
  // Update array size slider dynamically
  const sizeSlider = document.getElementById("array-size");
  const sizeInput = document.getElementById("array-size-input");
  const statSize = document.getElementById("stat-size");
  if (sizeSlider) sizeSlider.value = visualizerState.size;
  if (sizeInput) sizeInput.value = visualizerState.size;
  if (statSize) statSize.textContent = visualizerState.size;
  
  logAction(`Loaded custom array of size ${visualizerState.size}.`);
}

export function resetStats() {
  resetTimer();
  visualizerState.comparisons = 0;
  visualizerState.swaps = 0;
  visualizerState.status = "idle";
  
  if (comparisonsEl) comparisonsEl.textContent = "0";
  if (swapsEl) swapsEl.textContent = "0";
  updateUIStatus();
  updateProgress(0);
}

export function renderArray() {
  if (!container) return;
  container.innerHTML = "";
  
  // Apply bar transition speed matching current delay speed
  // For speeds below 50ms, disable CSS transitions to prevent lag
  const barTransition = visualizerState.speed >= 50 ? `height ${(visualizerState.speed / 1000).toFixed(2)}s ease` : 'none';
  document.documentElement.style.setProperty('--animation-speed', (visualizerState.speed / 1000).toFixed(2) + "s");
  
  // Decide whether to show values permanently based on array size
  if (visualizerState.size <= 25) {
    container.classList.add("show-labels");
  } else {
    container.classList.remove("show-labels");
  }
  
  visualizerState.array.forEach((val, idx) => {
    const bar = document.createElement("div");
    bar.classList.add("sorting-bar");
    bar.style.height = `${val}%`;
    bar.style.transition = barTransition;
    bar.id = `bar-${idx}`;
    
    const label = document.createElement("span");
    label.classList.add("bar-value");
    label.textContent = val;
    bar.appendChild(label);
    
    container.appendChild(bar);
  });
}

// DOM Helper functions for Bar updates
function highlightComparing(idx1, idx2) {
  const bar1 = document.getElementById(`bar-${idx1}`);
  const bar2 = document.getElementById(`bar-${idx2}`);
  if (bar1) bar1.classList.add("comparing");
  if (bar2) bar2.classList.add("comparing");
}

function removeComparing(idx1, idx2) {
  const bar1 = document.getElementById(`bar-${idx1}`);
  const bar2 = document.getElementById(`bar-${idx2}`);
  if (bar1) bar1.classList.remove("comparing");
  if (bar2) bar2.classList.remove("comparing");
}

function highlightSwapping(idx1, idx2) {
  const bar1 = document.getElementById(`bar-${idx1}`);
  const bar2 = document.getElementById(`bar-${idx2}`);
  if (bar1) bar1.classList.add("swapping");
  if (bar2) bar2.classList.add("swapping");
}

function removeSwapping(idx1, idx2) {
  const bar1 = document.getElementById(`bar-${idx1}`);
  const bar2 = document.getElementById(`bar-${idx2}`);
  if (bar1) bar1.classList.remove("swapping");
  if (bar2) bar2.classList.remove("swapping");
}

function setPivot(idx, active = true) {
  const bar = document.getElementById(`bar-${idx}`);
  if (bar) {
    if (active) bar.classList.add("pivot");
    else bar.classList.remove("pivot");
  }
}

function setMinIndex(idx, active = true) {
  const bar = document.getElementById(`bar-${idx}`);
  if (bar) {
    if (active) bar.classList.add("min-index");
    else bar.classList.remove("min-index");
  }
}

function markSorted(idx) {
  const bar = document.getElementById(`bar-${idx}`);
  if (bar) {
    bar.classList.remove("comparing", "swapping", "pivot", "min-index");
    bar.classList.add("sorted");
  }
}

function markAllSorted() {
  for (let i = 0; i < visualizerState.size; i++) {
    markSorted(i);
  }
}

function clearAllHighlights() {
  for (let i = 0; i < visualizerState.size; i++) {
    const bar = document.getElementById(`bar-${i}`);
    if (bar) {
      bar.classList.remove("comparing", "swapping", "pivot", "min-index", "sorted");
    }
  }
}

// Controller Actions
export async function startSorting() {
  if (visualizerState.status === "sorting") return;
  
  // If we were paused, resume instead
  if (visualizerState.status === "paused") {
    resumeSorting();
    return;
  }
  
  cancellationRequested = false;
  isPaused = false;
  resetStats();
  
  visualizerState.status = "sorting";
  updateUIStatus();
  startTimer();
  
  // Enable pause button, disable size slider, select dropdown, custom array options
  toggleControlDOMStates(true);
  
  try {
    switch (visualizerState.activeAlgorithm) {
      case "bubble":
        await runBubbleSort();
        break;
      case "selection":
        await runSelectionSort();
        break;
      case "insertion":
        await runInsertionSort();
        break;
      case "merge":
        await runMergeSort();
        break;
      case "quick":
        await runQuickSort();
        break;
    }
    
    // Sort complete successfully!
    stopTimer();
    markAllSorted();
    visualizerState.status = "finished";
    updateUIStatus();
    updateProgress(100);
    logAction(`Successfully sorted using ${getAlgorithmFriendlyName(visualizerState.activeAlgorithm)}!`);
    
    // Save to history
    saveRunToHistory();
    
  } catch (error) {
    stopTimer();
    if (error.message === "SORTING_CANCELLED") {
      logAction("Sorting run cancelled by user.");
      visualizerState.status = "idle";
      updateUIStatus();
      updateProgress(0);
      restoreInitialArray();
    } else {
      console.error(error);
      logAction("An error occurred during sorting.");
    }
  } finally {
    toggleControlDOMStates(false);
  }
}

export function pauseSorting() {
  if (visualizerState.status !== "sorting") return;
  isPaused = true;
  document.getElementById("btn-pause").disabled = true;
  document.getElementById("btn-resume").disabled = false;
}

export function resumeSorting() {
  if (visualizerState.status !== "paused") return;
  isPaused = false;
  document.getElementById("btn-pause").disabled = false;
  document.getElementById("btn-resume").disabled = true;
  if (pausePromiseResolve) {
    pausePromiseResolve();
  }
}

export function cancelSorting() {
  cancellationRequested = true;
  isPaused = false;
  if (pausePromiseResolve) {
    pausePromiseResolve(); // unblock if paused
  }
  stopTimer();
}

export function resetBoard() {
  cancelSorting();
  setTimeout(() => {
    restoreInitialArray();
    resetStats();
    logAction("Visualizer reset. Ready to start.");
  }, 50);
}

function restoreInitialArray() {
  visualizerState.array = [...visualizerState.initialArray];
  renderArray();
  clearAllHighlights();
}

function toggleControlDOMStates(sortingActive) {
  document.getElementById("btn-start").disabled = sortingActive;
  document.getElementById("btn-pause").disabled = !sortingActive;
  document.getElementById("btn-resume").disabled = true; // always disable resume initially
  document.getElementById("algorithm-select").disabled = sortingActive;
  document.getElementById("array-size").disabled = sortingActive;
  document.getElementById("btn-generate").disabled = sortingActive;
  document.getElementById("btn-custom").disabled = sortingActive;
}

// ----------------------------------------------------
// ALGORITHM IMPLEMENTATIONS (Asynchronous DAA Hooks)
// ----------------------------------------------------

// 1. Bubble Sort
async function runBubbleSort() {
  const n = visualizerState.array.length;
  let swapped;
  
  for (let i = 0; i < n - 1; i++) {
    swapped = false;
    logAction(`Starting Outer Pass ${i + 1}. Placing next largest element...`);
    
    for (let j = 0; j < n - i - 1; j++) {
      highlightComparing(j, j + 1);
      incrementComparisons();
      logAction(`Comparing elements at index ${j} (${visualizerState.array[j]}) and index ${j+1} (${visualizerState.array[j+1]})`);
      
      await delay();
      
      if (visualizerState.array[j] > visualizerState.array[j + 1]) {
        highlightSwapping(j, j + 1);
        logAction(`Swapping index ${j} and index ${j+1} (${visualizerState.array[j]} > ${visualizerState.array[j+1]})`);
        
        // Swap values
        const temp = visualizerState.array[j];
        visualizerState.array[j] = visualizerState.array[j + 1];
        visualizerState.array[j + 1] = temp;
        
        // Update DOM heights
        updateBarHeight(j, visualizerState.array[j]);
        updateBarHeight(j + 1, visualizerState.array[j + 1]);
        incrementSwaps();
        
        await delay();
        removeSwapping(j, j + 1);
        swapped = true;
      }
      
      removeComparing(j, j + 1);
    }
    
    // The element at n-i-1 is in its final sorted position
    markSorted(n - i - 1);
    updateProgress(((i + 1) / (n - 1)) * 100);
    
    if (!swapped) {
      logAction("Optimized Check: No swaps occurred in this pass. Array is sorted!");
      break;
    }
  }
}

// 2. Selection Sort
async function runSelectionSort() {
  const n = visualizerState.array.length;
  
  for (let i = 0; i < n - 1; i++) {
    let minIdx = i;
    logAction(`Pass ${i+1}: Scan from index ${i} to locate the minimum element.`);
    setMinIndex(minIdx, true);
    
    for (let j = i + 1; j < n; j++) {
      highlightComparing(j, minIdx);
      incrementComparisons();
      logAction(`Comparing index ${j} (${visualizerState.array[j]}) with current min at index ${minIdx} (${visualizerState.array[minIdx]})`);
      
      await delay();
      
      if (visualizerState.array[j] < visualizerState.array[minIdx]) {
        setMinIndex(minIdx, false); // clear previous min
        removeComparing(j, minIdx);
        
        minIdx = j;
        setMinIndex(minIdx, true);
        logAction(`New minimum element found at index ${minIdx} (Value: ${visualizerState.array[minIdx]})`);
        await delay();
      } else {
        removeComparing(j, minIdx);
      }
    }
    
    if (minIdx !== i) {
      highlightSwapping(i, minIdx);
      logAction(`Swapping index ${i} (${visualizerState.array[i]}) with minimum index ${minIdx} (${visualizerState.array[minIdx]})`);
      
      const temp = visualizerState.array[i];
      visualizerState.array[i] = visualizerState.array[minIdx];
      visualizerState.array[minIdx] = temp;
      
      updateBarHeight(i, visualizerState.array[i]);
      updateBarHeight(minIdx, visualizerState.array[minIdx]);
      incrementSwaps();
      
      await delay();
      removeSwapping(i, minIdx);
    }
    
    setMinIndex(minIdx, false);
    markSorted(i);
    updateProgress(((i + 1) / n) * 100);
  }
}

// 3. Insertion Sort
async function runInsertionSort() {
  const n = visualizerState.array.length;
  markSorted(0); // first element is sorted by default
  
  for (let i = 1; i < n; i++) {
    const key = visualizerState.array[i];
    let j = i - 1;
    logAction(`Selecting Key element: ${key} at index ${i}. Checking left sorted partition...`);
    
    // Highlight pivot key
    setPivot(i, true);
    await delay();
    
    while (j >= 0 && visualizerState.array[j] > key) {
      highlightComparing(j, j + 1);
      incrementComparisons();
      logAction(`Comparing ${visualizerState.array[j]} at index ${j} with key ${key}. Shifting right...`);
      
      await delay();
      
      // Shift element to the right
      visualizerState.array[j + 1] = visualizerState.array[j];
      updateBarHeight(j + 1, visualizerState.array[j + 1]);
      incrementSwaps(); // Count shifts as swaps/moves in metrics
      
      removeComparing(j, j + 1);
      highlightSwapping(j, j + 1);
      await delay();
      removeSwapping(j, j + 1);
      
      j = j - 1;
    }
    
    // Insert key
    visualizerState.array[j + 1] = key;
    updateBarHeight(j + 1, key);
    logAction(`Inserting key ${key} into position ${j + 1}`);
    
    setPivot(i, false);
    
    // Mark everything up to i as temporarily sorted style
    for (let k = 0; k <= i; k++) {
      markSorted(k);
    }
    
    updateProgress((i / (n - 1)) * 100);
    await delay();
  }
}

// 4. Merge Sort
async function runMergeSort() {
  const n = visualizerState.array.length;
  let totalWritesEstimate = n * Math.log2(n);
  let currentWritesCount = 0;
  
  await mergeSortHelper(0, n - 1);
  
  async function mergeSortHelper(l, r) {
    if (l < r) {
      const m = Math.floor((l + r) / 2);
      await mergeSortHelper(l, m);
      await mergeSortHelper(m + 1, r);
      await merge(l, m, r);
    }
  }
  
  async function merge(l, m, r) {
    const leftArr = visualizerState.array.slice(l, m + 1);
    const rightArr = visualizerState.array.slice(m + 1, r + 1);
    
    let i = 0, j = 0, k = l;
    
    logAction(`Splitting and merging sub-arrays: Left [${l}..${m}] & Right [${m+1}..${r}]`);
    
    while (i < leftArr.length && j < rightArr.length) {
      highlightComparing(l + i, m + 1 + j);
      incrementComparisons();
      
      await delay();
      
      if (leftArr[i] <= rightArr[j]) {
        logAction(`Element ${leftArr[i]} is smaller. Placing into index ${k}.`);
        visualizerState.array[k] = leftArr[i];
        i++;
      } else {
        logAction(`Element ${rightArr[j]} is smaller. Placing into index ${k}.`);
        visualizerState.array[k] = rightArr[j];
        j++;
      }
      
      // Update DOM
      updateBarHeight(k, visualizerState.array[k]);
      highlightSwapping(k, k);
      incrementSwaps(); // count array writes as swaps/moves
      
      await delay();
      removeSwapping(k, k);
      removeComparing(l + i - 1, m + 1 + j - 1);
      
      // Mark temporary merge range items as sorted colors
      markSorted(k);
      
      k++;
      currentWritesCount++;
      updateProgress((currentWritesCount / totalWritesEstimate) * 100);
    }
    
    // Copy remaining elements
    while (i < leftArr.length) {
      visualizerState.array[k] = leftArr[i];
      updateBarHeight(k, visualizerState.array[k]);
      incrementSwaps();
      markSorted(k);
      i++;
      k++;
      currentWritesCount++;
      updateProgress((currentWritesCount / totalWritesEstimate) * 100);
      await delay();
    }
    
    while (j < rightArr.length) {
      visualizerState.array[k] = rightArr[j];
      updateBarHeight(k, visualizerState.array[k]);
      incrementSwaps();
      markSorted(k);
      j++;
      k++;
      currentWritesCount++;
      updateProgress((currentWritesCount / totalWritesEstimate) * 100);
      await delay();
    }
  }
}

// 5. Quick Sort
async function runQuickSort() {
  const n = visualizerState.array.length;
  let sortedPivotsCount = 0;
  
  await quickSortHelper(0, n - 1);
  
  async function quickSortHelper(low, high) {
    if (low < high) {
      const pi = await partition(low, high);
      markSorted(pi); // Pivot is in its final sorted position
      sortedPivotsCount++;
      updateProgress((sortedPivotsCount / n) * 100);
      
      await quickSortHelper(low, pi - 1);
      await quickSortHelper(pi + 1, high);
    } else if (low === high) {
      markSorted(low); // single element partition is sorted
      sortedPivotsCount++;
      updateProgress((sortedPivotsCount / n) * 100);
    }
  }
  
  async function partition(low, high) {
    const pivot = visualizerState.array[high];
    setPivot(high, true);
    logAction(`Selecting pivot: ${pivot} at index ${high}. Partitioning array...`);
    
    let i = low - 1;
    setMinIndex(low, true); // track partitioning boundary visual
    
    for (let j = low; j < high; j++) {
      highlightComparing(j, high);
      incrementComparisons();
      logAction(`Comparing ${visualizerState.array[j]} at index ${j} with pivot ${pivot}`);
      
      await delay();
      
      if (visualizerState.array[j] < pivot) {
        i++;
        setMinIndex(i, false);
        highlightSwapping(i, j);
        logAction(`Value ${visualizerState.array[j]} < pivot. Swapping index ${i} and index ${j}.`);
        
        const temp = visualizerState.array[i];
        visualizerState.array[i] = visualizerState.array[j];
        visualizerState.array[j] = temp;
        
        updateBarHeight(i, visualizerState.array[i]);
        updateBarHeight(j, visualizerState.array[j]);
        incrementSwaps();
        
        await delay();
        removeSwapping(i, j);
        setMinIndex(i + 1, true);
      }
      
      removeComparing(j, high);
    }
    
    // Put pivot in place
    setMinIndex(i + 1, false);
    highlightSwapping(i + 1, high);
    logAction(`Placing pivot ${pivot} to its final sorted position at index ${i + 1}`);
    
    const temp = visualizerState.array[i + 1];
    visualizerState.array[i + 1] = visualizerState.array[high];
    visualizerState.array[high] = temp;
    
    updateBarHeight(i + 1, visualizerState.array[i + 1]);
    updateBarHeight(high, visualizerState.array[high]);
    incrementSwaps();
    
    await delay();
    removeSwapping(i + 1, high);
    setPivot(high, false);
    
    return i + 1;
  }
}

// Helpers
function updateBarHeight(index, val) {
  const bar = document.getElementById(`bar-${index}`);
  if (bar) {
    bar.style.height = `${val}%`;
    const label = bar.querySelector(".bar-value");
    if (label) {
      label.textContent = val;
    }
  }
}

function saveRunToHistory() {
  const timeSec = (visualizerState.elapsedTime / 1000);
  const runRecord = {
    id: Date.now(),
    algorithm: visualizerState.activeAlgorithm,
    size: visualizerState.size,
    comparisons: visualizerState.comparisons,
    swaps: visualizerState.swaps,
    time: timeSec,
    timeMs: visualizerState.elapsedTime,
    timestamp: new Date().toLocaleTimeString()
  };
  visualizerState.history.push(runRecord);
  
  // Custom event to notify comparison dashboard to rebuild
  const event = new CustomEvent("runCompleted", { detail: runRecord });
  window.dispatchEvent(event);
}

function getAlgorithmFriendlyName(key) {
  const names = {
    bubble: "Bubble Sort",
    selection: "Selection Sort",
    insertion: "Insertion Sort",
    merge: "Merge Sort",
    quick: "Quick Sort"
  };
  return names[key] || "Unknown";
}
