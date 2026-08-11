import { visualizerState } from './visualizer.js';
import { showToast } from './main.js';

let timeChart = null;
let opsChart = null;

// Theoretical DAA Sorting Data
const algoDAAMeta = {
  bubble: {
    name: "Bubble Sort",
    timeComplexity: "Best: O(n) | Avg: O(n²) | Worst: O(n²)",
    spaceComplexity: "O(1)",
    stability: "Stable",
    inplace: "Yes"
  },
  selection: {
    name: "Selection Sort",
    timeComplexity: "Best: O(n²) | Avg: O(n²) | Worst: O(n²)",
    spaceComplexity: "O(1)",
    stability: "Unstable",
    inplace: "Yes"
  },
  insertion: {
    name: "Insertion Sort",
    timeComplexity: "Best: O(n) | Avg: O(n²) | Worst: O(n²)",
    spaceComplexity: "O(1)",
    stability: "Stable",
    inplace: "Yes"
  },
  merge: {
    name: "Merge Sort",
    timeComplexity: "Best: O(n log n) | Avg: O(n log n) | Worst: O(n log n)",
    spaceComplexity: "O(n)",
    stability: "Stable",
    inplace: "No"
  },
  quick: {
    name: "Quick Sort",
    timeComplexity: "Best: O(n log n) | Avg: O(n log n) | Worst: O(n²)",
    spaceComplexity: "O(log n)",
    stability: "Unstable",
    inplace: "Yes"
  }
};

// Colors configuration based on active theme
function getThemeChartOptions() {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  const textColor = isLight ? "#4b5563" : "#9ca3af";
  const gridColor = isLight ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.06)";
  
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: textColor,
          font: { family: 'Outfit', size: 12, weight: '500' }
        }
      },
      tooltip: {
        backgroundColor: isLight ? '#ffffff' : '#1e293b',
        titleColor: isLight ? '#1f2937' : '#f3f4f6',
        bodyColor: isLight ? '#4b5563' : '#9ca3af',
        borderColor: isLight ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)',
        borderWidth: 1,
        titleFont: { family: 'Outfit', weight: '700' },
        bodyFont: { family: 'Outfit' }
      }
    },
    scales: {
      x: {
        grid: { color: gridColor },
        ticks: { 
          color: textColor,
          font: { family: 'Outfit', weight: '500' }
        }
      },
      y: {
        grid: { color: gridColor },
        ticks: { 
          color: textColor,
          font: { family: 'Outfit' }
        }
      }
    }
  };
}

export function initCompareDashboard() {
  // Listen for completed runs
  window.addEventListener("runCompleted", () => {
    updateCompareDashboard();
  });

  // Listen for theme switch to recalculate color schemes
  window.addEventListener("themeChanged", () => {
    if (timeChart && opsChart) {
      updateChartStyles();
    }
  });

  // Attach button triggers
  const btnReport = document.getElementById("btn-download-report");
  const btnSave = document.getElementById("btn-save-comparison");
  
  if (btnReport) btnReport.addEventListener("click", downloadPDFReport);
  if (btnSave) btnSave.addEventListener("click", saveHistoryJSON);
  
  // Render initial empty table
  buildTable();
}

export function updateCompareDashboard() {
  buildTable();
  buildCharts();
}

function buildTable() {
  const tbody = document.getElementById("comparison-table-body");
  if (!tbody) return;
  tbody.innerHTML = "";

  const algos = ["bubble", "selection", "insertion", "merge", "quick"];
  
  algos.forEach(key => {
    const meta = algoDAAMeta[key];
    
    // Find latest run for this algorithm
    const runs = visualizerState.history.filter(r => r.algorithm === key);
    const latestRun = runs.length > 0 ? runs[runs.length - 1] : null;
    
    const row = document.createElement("tr");
    
    // Badges for stability/inplace
    const stabilityBadge = meta.stability === "Stable" 
      ? `<span class="badge badge-stable">Stable</span>` 
      : `<span class="badge badge-unstable">Unstable</span>`;
      
    const inplaceBadge = meta.inplace === "Yes"
      ? `<span class="badge badge-inplace">In-Place</span>`
      : `<span class="badge badge-not-inplace">O(n) Extra</span>`;

    // Fetch actual statistics
    const actualComps = latestRun ? latestRun.comparisons.toLocaleString() : `<span style="color: var(--text-muted); font-style: italic;">No Data</span>`;
    const actualSwaps = latestRun ? latestRun.swaps.toLocaleString() : `<span style="color: var(--text-muted); font-style: italic;">No Data</span>`;
    const actualTime = latestRun ? `${latestRun.timeMs.toFixed(0)} ms (${latestRun.time.toFixed(2)}s)` : `<span style="color: var(--text-muted); font-style: italic;">No Data</span>`;
    
    row.innerHTML = `
      <td style="font-weight: 700; color: var(--text-main);">${meta.name}</td>
      <td><code>${meta.timeComplexity}</code></td>
      <td><code>${meta.spaceComplexity}</code></td>
      <td>${stabilityBadge}</td>
      <td>${inplaceBadge}</td>
      <td style="font-weight: 600; text-align: center;">${actualComps}</td>
      <td style="font-weight: 600; text-align: center;">${actualSwaps}</td>
      <td style="font-weight: 700; color: var(--primary); text-align: right;">${actualTime}</td>
    `;
    
    tbody.appendChild(row);
  });
}

function buildCharts() {
  const ctxTime = document.getElementById("chart-time");
  const ctxOps = document.getElementById("chart-operations");
  if (!ctxTime || !ctxOps) return;
  
  const algos = ["bubble", "selection", "insertion", "merge", "quick"];
  const labels = ["Bubble Sort", "Selection Sort", "Insertion Sort", "Merge Sort", "Quick Sort"];
  
  // Extract latest data
  const timeData = algos.map(key => {
    const runs = visualizerState.history.filter(r => r.algorithm === key);
    return runs.length > 0 ? parseFloat(runs[runs.length - 1].timeMs.toFixed(1)) : 0;
  });
  
  const compData = algos.map(key => {
    const runs = visualizerState.history.filter(r => r.algorithm === key);
    return runs.length > 0 ? runs[runs.length - 1].comparisons : 0;
  });

  const swapData = algos.map(key => {
    const runs = visualizerState.history.filter(r => r.algorithm === key);
    return runs.length > 0 ? runs[runs.length - 1].swaps : 0;
  });

  const chartOpts = getThemeChartOptions();
  
  // 1. Time Chart
  if (timeChart) {
    timeChart.data.datasets[0].data = timeData;
    timeChart.options = chartOpts;
    timeChart.update();
  } else {
    timeChart = new Chart(ctxTime, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Execution Time (ms)',
          data: timeData,
          backgroundColor: 'rgba(139, 92, 246, 0.4)',
          borderColor: '#8b5cf6',
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: chartOpts
    });
  }
  
  // 2. Operations Chart (Comparisons vs Swaps)
  if (opsChart) {
    opsChart.data.datasets[0].data = compData;
    opsChart.data.datasets[1].data = swapData;
    opsChart.options = chartOpts;
    opsChart.update();
  } else {
    opsChart = new Chart(ctxOps, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Comparisons',
            data: compData,
            backgroundColor: 'rgba(6, 182, 212, 0.4)',
            borderColor: '#06b6d4',
            borderWidth: 2,
            borderRadius: 6
          },
          {
            label: 'Swaps / Shifts',
            data: swapData,
            backgroundColor: 'rgba(236, 72, 153, 0.4)',
            borderColor: '#ec4899',
            borderWidth: 2,
            borderRadius: 6
          }
        ]
      },
      options: chartOpts
    });
  }
}

function updateChartStyles() {
  const chartOpts = getThemeChartOptions();
  if (timeChart) {
    timeChart.options = chartOpts;
    timeChart.update();
  }
  if (opsChart) {
    opsChart.options = chartOpts;
    opsChart.update();
  }
}

// PDF Exporter using html2pdf
function downloadPDFReport() {
  const element = document.getElementById("printable-report-area");
  if (!element) return;
  
  showToast("Rendering performance report PDF...", "info");
  
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  const pdfBg = isLight ? "#f3f4f6" : "#0b0f19";
  
  const opt = {
    margin: [10, 10, 10, 10],
    filename: `DAA_Sorting_Performance_Report_${Date.now()}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      useCORS: true, 
      backgroundColor: pdfBg,
      logging: false
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };
  
  // Make minor visual overrides for print styling layout
  element.style.padding = "15px";
  
  html2pdf().set(opt).from(element).save()
    .then(() => {
      showToast("PDF report successfully downloaded!", "success");
      element.style.padding = "";
    })
    .catch(err => {
      console.error(err);
      showToast("Failed to output PDF report.", "error");
      element.style.padding = "";
    });
}

// JSON Exporter
function saveHistoryJSON() {
  if (visualizerState.history.length === 0) {
    showToast("Please run at least one sort simulation before saving.", "warning");
    return;
  }
  
  const reportObj = {
    projectName: "Visualization and Comparative Analysis of Sorting Algorithms",
    course: "Design and Analysis of Algorithms (DAA) Mini Project",
    exportedAt: new Date().toLocaleString(),
    runsCount: visualizerState.history.length,
    runHistory: visualizerState.history
  };
  
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reportObj, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", dataStr);
  downloadAnchor.setAttribute("download", `DAA_Sorting_Session_History_${Date.now()}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  
  showToast("Run history configuration successfully exported!", "success");
}
