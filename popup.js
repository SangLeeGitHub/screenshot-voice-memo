// Popup script to display saved memos

const memoListEl = document.getElementById('memoList');

// Load and display memos
async function loadMemos() {
  const { memos = [] } = await chrome.storage.local.get('memos');

  if (memos.length === 0) {
    memoListEl.innerHTML = '<div class="no-memos">저장된 메모가 없습니다</div>';
    return;
  }

  memoListEl.innerHTML = '';

  // Display memos in reverse chronological order
  memos.reverse().forEach((memo, index) => {
    const actualIndex = memos.length - 1 - index; // Get actual index in storage
    const memoItem = document.createElement('div');
    memoItem.className = 'memo-item';

    const date = new Date(memo.timestamp);
    const timeString = date.toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });

    memoItem.innerHTML = `
      <div class="memo-time">${timeString}</div>
      <div class="memo-duration">녹음 시간: ${memo.duration}초</div>
      <button class="delete-btn" data-index="${actualIndex}">삭제</button>
    `;

    // Click to view memo details
    memoItem.addEventListener('click', (e) => {
      if (e.target.classList.contains('delete-btn')) {
        return; // Don't open if clicking delete
      }
      openMemoViewer(memo);
    });

    memoListEl.appendChild(memoItem);
  });

  // Add delete button listeners
  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const index = parseInt(btn.dataset.index);
      await deleteMemo(index);
    });
  });
}

async function deleteMemo(index) {
  const { memos = [] } = await chrome.storage.local.get('memos');
  memos.splice(index, 1);
  await chrome.storage.local.set({ memos });
  loadMemos();
}

function openMemoViewer(memo) {
  // Create a new window to view the memo
  const width = 800;
  const height = 600;
  const left = Math.round((screen.width - width) / 2);
  const top = Math.round((screen.height - height) / 2);

  chrome.windows.create({
    url: 'viewer.html?timestamp=' + memo.timestamp,
    type: 'popup',
    width: width,
    height: height,
    left: left,
    top: top
  });
}

// Load memos when popup opens
loadMemos();
