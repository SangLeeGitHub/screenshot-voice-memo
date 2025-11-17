// Voice recorder logic with microphone permissions

let mediaRecorder = null;
let audioChunks = [];
let startTime = null;
let timerInterval = null;
let audioContext = null;
let analyser = null;
let animationId = null;

const statusEl = document.getElementById('status');
const timerEl = document.getElementById('timer');
const stopBtn = document.getElementById('stopBtn');
const errorEl = document.getElementById('error');
const permissionPromptEl = document.getElementById('permissionPrompt');
const visualizerEl = document.getElementById('visualizer');
const bars = visualizerEl.querySelectorAll('.bar');

// Initialize recording when page loads
window.addEventListener('load', async () => {
  console.log('Recorder page loaded');
  try {
    await startRecording();
  } catch (error) {
    console.error('Failed to start recording:', error);
    showError('녹음 시작 실패: ' + error.message);
  }
});

async function startRecording() {
  try {
    console.log('Requesting microphone permission...');

    // Request microphone permission
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    console.log('Microphone permission granted');

    // Set up audio context for visualization
    audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(stream);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    // Start visualization
    visualize();

    // Set up MediaRecorder
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';

    console.log('Using MIME type:', mimeType);

    mediaRecorder = new MediaRecorder(stream, { mimeType });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
        console.log('Audio chunk received:', event.data.size, 'bytes');
      }
    };

    mediaRecorder.onstop = async () => {
      console.log('Recording stopped, processing...');

      // Create blob from recorded chunks
      const audioBlob = new Blob(audioChunks, { type: mimeType });
      console.log('Audio blob created:', audioBlob.size, 'bytes');

      // Get screenshot from storage
      const { screenshot } = await chrome.storage.local.get('screenshot');
      console.log('Screenshot retrieved from storage');

      // Store the recording and screenshot
      const timestamp = new Date().toISOString();
      const memoData = {
        audio: await blobToBase64(audioBlob),
        screenshot: screenshot,
        timestamp: timestamp,
        duration: Math.floor((Date.now() - startTime) / 1000)
      };

      console.log('Memo data prepared, saving...');

      // Save to storage
      const { memos = [] } = await chrome.storage.local.get('memos');
      memos.push(memoData);
      await chrome.storage.local.set({ memos });

      console.log('Memo saved to storage, total memos:', memos.length);

      // Clean up
      stream.getTracks().forEach(track => track.stop());
      if (audioContext) {
        audioContext.close();
      }
      cancelAnimationFrame(animationId);

      console.log('Sending recordingComplete message...');

      // Notify background script that recording is complete
      chrome.runtime.sendMessage({ action: 'recordingComplete' }, (response) => {
        console.log('Message sent, response:', response);
      });
    };

    mediaRecorder.onerror = (event) => {
      console.error('MediaRecorder error:', event.error);
      showError('녹음 오류: ' + event.error.message);
    };

    // Start recording
    mediaRecorder.start();
    console.log('Recording started');

    startTime = Date.now();
    updateTimer();

    statusEl.textContent = '녹음 중...';
    statusEl.classList.add('recording');

  } catch (error) {
    console.error('Error in startRecording:', error);

    if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      permissionPromptEl.style.display = 'block';
      showError('마이크 권한이 거부되었습니다.');
    } else {
      showError('마이크 접근 오류: ' + error.message);
    }
    throw error;
  }
}

function updateTimer() {
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    timerEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }, 1000);
}

function visualize() {
  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);

  function draw() {
    animationId = requestAnimationFrame(draw);
    analyser.getByteFrequencyData(dataArray);

    // Update bars based on frequency data
    bars.forEach((bar, index) => {
      const dataIndex = Math.floor(index * bufferLength / bars.length);
      const value = dataArray[dataIndex];
      const height = Math.max(5, (value / 255) * 50);
      bar.style.height = height + 'px';
    });
  }

  draw();
}

function showError(message) {
  errorEl.textContent = message;
  errorEl.style.display = 'block';
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Stop recording button
stopBtn.addEventListener('click', () => {
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    clearInterval(timerInterval);
    mediaRecorder.stop();
    statusEl.textContent = '저장 중...';
    statusEl.classList.remove('recording');
    stopBtn.disabled = true;
  }
});
