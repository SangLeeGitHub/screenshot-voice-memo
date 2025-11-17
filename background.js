// Background service worker for handling keyboard shortcuts and coordinating actions

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "trigger-screenshot-memo") {
    console.log('Command triggered: trigger-screenshot-memo');

    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      if (!tab) {
        console.error('No active tab found');
        return;
      }

      console.log('Active tab found:', tab.id, tab.url);

      // Store the tab ID for later use
      await chrome.storage.local.set({ originalTabId: tab.id });

      // Step 1: Send spacebar signal to current tab (skip if chrome:// or extension page)
      if (!tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
        try {
          // Ensure content script is injected
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['content.js']
          });

          // Wait a bit for script to load
          await new Promise(resolve => setTimeout(resolve, 100));

          // Send spacebar signal
          await chrome.tabs.sendMessage(tab.id, { action: 'pressSpacebar' });
          console.log('Spacebar signal sent');
        } catch (error) {
          console.log('Could not send spacebar (page may not support it):', error);
          // Continue anyway
        }
      } else {
        console.log('Skipping spacebar for chrome:// or extension page');
      }

      // Step 2: Capture screenshot (works even in fullscreen)
      console.log('Capturing screenshot...');
      const screenshotDataUrl = await chrome.tabs.captureVisibleTab(null, {
        format: 'png'
      });
      console.log('Screenshot captured, size:', screenshotDataUrl.length);

      // Store screenshot
      await chrome.storage.local.set({ screenshot: screenshotDataUrl });
      console.log('Screenshot stored');

      // Step 3: Open recording window
      console.log('Opening recorder window...');
      const width = 400;
      const height = 350;

      // Get current window to calculate center position
      const currentWindow = await chrome.windows.getCurrent();
      const left = Math.round(((currentWindow.left || 0) + (currentWindow.width || 800) / 2) - width / 2);
      const top = Math.round(((currentWindow.top || 0) + (currentWindow.height || 600) / 2) - height / 2);

      const window = await chrome.windows.create({
        url: chrome.runtime.getURL('recorder.html'),
        type: 'popup',
        width: width,
        height: height,
        left: left,
        top: top
      });

      console.log('Recorder window opened:', window.id);

    } catch (error) {
      console.error('Error in trigger-screenshot-memo:', error);
      console.error('Error stack:', error.stack);
    }
  }
});

// Listen for messages from the recorder window
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  if (message.action === 'recordingComplete') {
    try {
      // Get the original tab ID
      const { originalTabId } = await chrome.storage.local.get('originalTabId');

      if (originalTabId) {
        // Focus the original tab
        const tab = await chrome.tabs.get(originalTabId);
        await chrome.windows.update(tab.windowId, { focused: true });
        await chrome.tabs.update(originalTabId, { active: true });

        // Send spacebar signal again
        await chrome.tabs.sendMessage(originalTabId, { action: 'pressSpacebar' });
      }

      // Close the recorder window
      if (sender.tab && sender.tab.windowId) {
        chrome.windows.remove(sender.tab.windowId);
      }

    } catch (error) {
      console.error('Error completing recording:', error);
    }
  }
});
