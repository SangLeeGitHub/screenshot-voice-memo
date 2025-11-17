// Content script that runs on all pages to handle spacebar signals

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'pressSpacebar') {
    // Simulate spacebar key press
    const spacebarEvent = new KeyboardEvent('keydown', {
      key: ' ',
      code: 'Space',
      keyCode: 32,
      which: 32,
      bubbles: true,
      cancelable: true
    });

    // Dispatch to the active element or document body
    const target = document.activeElement || document.body;
    target.dispatchEvent(spacebarEvent);

    // Also dispatch keyup event for completeness
    const spacebarUpEvent = new KeyboardEvent('keyup', {
      key: ' ',
      code: 'Space',
      keyCode: 32,
      which: 32,
      bubbles: true,
      cancelable: true
    });

    target.dispatchEvent(spacebarUpEvent);

    sendResponse({ success: true });
  }

  return true; // Keep the message channel open for async response
});
