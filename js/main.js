import {
  visualizerState,
  initVisualizerElements,
  generateRandomArray,
  setCustomArray,
  renderArray,
  startSorting,
  pauseSorting,
  resumeSorting,
  resetBoard
} from './visualizer.js';
import { initCompareDashboard, updateCompareDashboard } from './compare.js';

// DOM Initializer
document.addEventListener("DOMContentLoaded", () => {
  // Init core components
  initTheme();
  initRouting();
  initVisualizerControls();
  initModals();
  initToast();
  initFAB();
  
  // Initialize visualizer DOM links
  initVisualizerElements();
  
  // Generate default array on load
  generateRandomArray(visualizerState.size);
  
  // Init comparison graphs
  initCompareDashboard();
});

// 1. Theme Toggle System
function initTheme() {
  const themeToggle = document.getElementById("theme-toggle");
  const htmlNode = document.documentElement;
  
  // Load saved theme preference
  const savedTheme = localStorage.getItem("theme") || "dark";
  htmlNode.setAttribute("data-theme", savedTheme);
  updateThemeIcon(themeToggle, savedTheme);
  
  themeToggle.addEventListener("click", () => {
    const currentTheme = htmlNode.getAttribute("data-theme");
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    
    htmlNode.setAttribute("data-theme", nextTheme);
    localStorage.setItem("theme", nextTheme);
    updateThemeIcon(themeToggle, nextTheme);
    showToast(`Switched to ${nextTheme} mode!`, "info");
    
    // Broadcast event for charts to redraw with new grid colors
    window.dispatchEvent(new Event("themeChanged"));
  });
}

function updateThemeIcon(btn, theme) {
  const icon = btn.querySelector("i");
  if (theme === "dark") {
    icon.className = "fa-solid fa-sun";
    btn.setAttribute("data-tooltip", "Switch to Light Mode");
  } else {
    icon.className = "fa-solid fa-moon";
    btn.setAttribute("data-tooltip", "Switch to Dark Mode");
  }
}

// 2. SPA Routing
function initRouting() {
  const navLinks = document.getElementById("nav-links");
  const navItems = document.querySelectorAll(".nav-item");
  const mobileToggle = document.getElementById("mobile-menu-toggle");
  const logoNav = document.getElementById("logo-nav");
  
  // Handle Logo Click
  logoNav.addEventListener("click", (e) => {
    e.preventDefault();
    navigateTo("home");
  });

  // Handle Home buttons
  document.getElementById("btn-start-visualizing").addEventListener("click", () => navigateTo("visualizer"));
  document.getElementById("btn-go-compare").addEventListener("click", () => navigateTo("compare"));

  // Navigation Links
  navItems.forEach(item => {
    const link = item.querySelector("a");
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetView = item.getAttribute("data-view");
      navigateTo(targetView);
      
      // Close mobile drawer if active
      if (navLinks.classList.contains("active")) {
        navLinks.classList.remove("active");
        mobileToggle.querySelector("i").className = "fa-solid fa-bars";
      }
    });
  });

  // Mobile Hamburger Toggle
  mobileToggle.addEventListener("click", () => {
    navLinks.classList.toggle("active");
    const icon = mobileToggle.querySelector("i");
    if (navLinks.classList.contains("active")) {
      icon.className = "fa-solid fa-xmark";
    } else {
      icon.className = "fa-solid fa-bars";
    }
  });

  // Hash/Popstate support
  window.addEventListener("hashchange", () => {
    const hash = window.location.hash.substring(1) || "home";
    navigateTo(hash, false);
  });

  // Initial routing check
  const initialHash = window.location.hash.substring(1) || "home";
  navigateTo(initialHash, false);
}

function navigateTo(viewId, updateHash = true) {
  const sections = document.querySelectorAll(".view-section");
  const navItems = document.querySelectorAll(".nav-item");
  
  let targetSection = document.getElementById(viewId);
  if (!targetSection) {
    viewId = "home";
    targetSection = document.getElementById("home");
  }

  // Hide all sections, show target
  sections.forEach(s => s.classList.remove("active"));
  targetSection.classList.add("active");

  // Highlight active nav item
  navItems.forEach(item => {
    if (item.getAttribute("data-view") === viewId) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  // Update hash if requested
  if (updateHash) {
    window.location.hash = viewId;
  }
  
  // Custom actions per page loads
  if (viewId === "compare") {
    // Re-render and size charts when Comparison page is loaded
    setTimeout(() => {
      updateCompareDashboard();
    }, 100);
  }
  
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// 3. Visualizer Control Panel Handlers
function initVisualizerControls() {
  const sizeSlider = document.getElementById("array-size");
  const sizeInput = document.getElementById("array-size-input");
  const speedSlider = document.getElementById("animation-speed");
  const speedVal = document.getElementById("speed-val");
  const algoSelect = document.getElementById("algorithm-select");
  const statAlgoLabel = document.getElementById("stat-algorithm");
  
  // Array Size Slider
  sizeSlider.addEventListener("input", (e) => {
    const size = parseInt(e.target.value);
    if (sizeInput) sizeInput.value = size;
    document.getElementById("stat-size").textContent = size;
    visualizerState.size = size;
    generateRandomArray(size);
  });

  // Array Size Number Input
  if (sizeInput) {
    sizeInput.addEventListener("input", (e) => {
      let size = parseInt(e.target.value);
      if (isNaN(size)) return; // wait for full typing
      if (size < 5) size = 5;
      if (size > 150) size = 150;
      
      sizeSlider.value = size;
      document.getElementById("stat-size").textContent = size;
      visualizerState.size = size;
      generateRandomArray(size);
    });

    sizeInput.addEventListener("change", (e) => {
      let size = parseInt(e.target.value);
      if (isNaN(size) || size < 5) size = 5;
      if (size > 150) size = 150;
      e.target.value = size;
      sizeSlider.value = size;
      document.getElementById("stat-size").textContent = size;
      visualizerState.size = size;
      generateRandomArray(size);
    });
  }

  // Animation Speed Slider
  speedSlider.addEventListener("input", (e) => {
    const speed = parseInt(e.target.value);
    speedVal.textContent = speed + "ms";
    visualizerState.speed = speed;
    
    // Dynamically adjust animation durations of bars
    document.documentElement.style.setProperty('--animation-speed', (speed / 1000).toFixed(2) + "s");
  });

  // Algorithm Selector Dropdown
  algoSelect.addEventListener("change", (e) => {
    const val = e.target.value;
    visualizerState.activeAlgorithm = val;
    statAlgoLabel.textContent = getAlgoFullName(val);
    resetBoard();
  });

  // Action Buttons
  document.getElementById("btn-generate").addEventListener("click", () => {
    generateRandomArray(visualizerState.size);
  });
  
  document.getElementById("btn-start").addEventListener("click", () => {
    startSorting();
  });

  document.getElementById("btn-pause").addEventListener("click", () => {
    pauseSorting();
  });

  document.getElementById("btn-resume").addEventListener("click", () => {
    resumeSorting();
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    resetBoard();
  });
}

function getAlgoFullName(key) {
  const names = {
    bubble: "Bubble Sort",
    selection: "Selection Sort",
    insertion: "Insertion Sort",
    merge: "Merge Sort",
    quick: "Quick Sort"
  };
  return names[key] || "Unknown";
}

// 4. Custom Array Entry Modal
function initModals() {
  const modal = document.getElementById("custom-array-modal");
  const openBtn = document.getElementById("btn-custom");
  const closeBtn = document.getElementById("btn-modal-close");
  const cancelBtn = document.getElementById("btn-modal-cancel");
  const submitBtn = document.getElementById("btn-modal-submit");
  const inputField = document.getElementById("custom-array-input");
  const errorMsg = document.getElementById("custom-array-error");
  
  const openModal = () => {
    inputField.value = visualizerState.array.join(", ");
    errorMsg.style.display = "none";
    modal.classList.add("active");
    inputField.focus();
  };

  const closeModal = () => {
    modal.classList.remove("active");
  };

  openBtn.addEventListener("click", openModal);
  closeBtn.addEventListener("click", closeModal);
  cancelBtn.addEventListener("click", closeModal);

  // Close modal when clicking background overlay
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  // Parse and validate custom array input
  submitBtn.addEventListener("click", () => {
    const val = inputField.value.trim();
    if (!val) {
      errorMsg.textContent = "Please enter some numbers.";
      errorMsg.style.display = "block";
      return;
    }
    
    // Split by commas, filter spaces, parse integers
    const parts = val.split(",").map(p => p.trim());
    const numbers = [];
    let hasError = false;
    
    for (let i = 0; i < parts.length; i++) {
      const num = parseInt(parts[i]);
      if (isNaN(num) || num <= 0 || parts[i] === "") {
        hasError = true;
        break;
      }
      if (num < 5 || num > 100) {
        errorMsg.textContent = "All values must be between 5 and 100 (height limits).";
        errorMsg.style.display = "block";
        return;
      }
      numbers.push(num);
    }
    
    if (hasError) {
      errorMsg.textContent = "Invalid format. Enter numbers separated by commas only (e.g. 10, 25, 60).";
      errorMsg.style.display = "block";
      return;
    }
    
    if (numbers.length < 10 || numbers.length > 100) {
      errorMsg.textContent = "Array size must be between 10 and 100 elements.";
      errorMsg.style.display = "block";
      return;
    }
    
    // Success! Load Custom Array
    setCustomArray(numbers);
    showToast(`Custom array of size ${numbers.length} loaded!`, "success");
    closeModal();
  });
}





// 6. Toast Notification Utilities
let toastContainer = null;
function initToast() {
  toastContainer = document.getElementById("toast-container");
}

export function showToast(message, type = "info") {
  if (!toastContainer) return;
  
  const toast = document.createElement("div");
  toast.classList.add("toast", `toast-${type}`);
  
  let iconClass = "fa-circle-info";
  if (type === "success") iconClass = "fa-circle-check";
  if (type === "error") iconClass = "fa-triangle-exclamation";
  if (type === "warning") iconClass = "fa-circle-exclamation";
  
  toast.innerHTML = `
    <i class="fa-solid ${iconClass}"></i>
    <span>${message}</span>
  `;
  
  toastContainer.appendChild(toast);
  
  // Auto remove toast after 3.5s
  setTimeout(() => {
    toast.style.animation = "slideIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) reverse";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3500);
}

// 7. FAB Actions
function initFAB() {
  const fabTop = document.getElementById("fab-top");
  const fabSave = document.getElementById("fab-save-run");
  
  // Top Button Visibility
  window.addEventListener("scroll", () => {
    if (window.scrollY > 300) {
      fabTop.style.display = "flex";
    } else {
      fabTop.style.display = "none";
    }
  });

  // Smooth scroll to top
  fabTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Manual save of run results
  fabSave.addEventListener("click", () => {
    if (visualizerState.status === "finished") {
      showToast("Run metrics saved successfully! View on the Comparison Page.", "success");
    } else if (visualizerState.status === "sorting") {
      showToast("Sorting in progress. Wait for it to finish first.", "warning");
    } else {
      showToast("No active finished run to save yet.", "warning");
    }
  });
}
