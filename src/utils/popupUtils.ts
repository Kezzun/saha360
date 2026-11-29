import React from 'react';

/**
 * Opens a URL or map link in a compact window centered in the middle of the screen
 * without covering the entire screen.
 */
export function openCompactPopup(rawUrl: string, e?: React.MouseEvent) {
  if (e) e.preventDefault();
  if (!rawUrl || rawUrl === '-' || rawUrl.trim() === '') return;

  const url = rawUrl.startsWith('http')
    ? rawUrl
    : `https://maps.google.com/?q=${encodeURIComponent(rawUrl)}`;

  // Centered window dimensions
  const width = Math.min(1000, Math.round(window.screen.width * 0.85));
  const height = Math.min(750, Math.round(window.screen.height * 0.85));

  // Calculate centered top & left positions
  const left = Math.max(0, Math.round((window.screen.width - width) / 2));
  const top = Math.max(0, Math.round((window.screen.height - height) / 2));

  const popup = window.open(
    url,
    '_blank',
    `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes,status=yes,toolbar=no,menubar=no`
  );

  if (popup) {
    popup.focus();
  }
}
