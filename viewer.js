// Viewer script to display a specific memo

const contentEl = document.getElementById('content');

async function loadMemo() {
  try {
    // Get timestamp from URL
    const params = new URLSearchParams(window.location.search);
    const timestamp = params.get('timestamp');

    if (!timestamp) {
      throw new Error('No timestamp provided');
    }

    // Load memos from storage
    const { memos = [] } = await chrome.storage.local.get('memos');

    // Find the memo with matching timestamp
    const memo = memos.find(m => m.timestamp === timestamp);

    if (!memo) {
      throw new Error('Memo not found');
    }

    // Display the memo
    displayMemo(memo);

  } catch (error) {
    contentEl.innerHTML = `<div class="error">메모를 불러올 수 없습니다: ${error.message}</div>`;
  }
}

function displayMemo(memo) {
  const date = new Date(memo.timestamp);
  const timeString = date.toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  contentEl.innerHTML = `
    <h1>📝 보이스 메모</h1>
    <div class="timestamp">${timeString}</div>

    <div class="screenshot-section">
      <h2>📸 스크린샷</h2>
      <img src="${memo.screenshot}" alt="Screenshot" class="screenshot">
    </div>

    <div class="audio-section">
      <h2>🎤 녹음 (${memo.duration}초)</h2>
      <audio controls src="${memo.audio}"></audio>
    </div>

    <div style="margin-top: 20px;">
      <button class="download-btn" id="downloadScreenshot">스크린샷 다운로드</button>
      <button class="download-btn" id="downloadAudio">녹음 다운로드</button>
    </div>
  `;

  // Add download listeners
  document.getElementById('downloadScreenshot').addEventListener('click', () => {
    downloadFile(memo.screenshot, `screenshot-${memo.timestamp}.png`);
  });

  document.getElementById('downloadAudio').addEventListener('click', () => {
    downloadFile(memo.audio, `recording-${memo.timestamp}.webm`);
  });
}

function downloadFile(dataUrl, filename) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// Load the memo when page loads
loadMemo();
