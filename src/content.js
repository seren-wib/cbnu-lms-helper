// A file opened directly on the LMS page no longer counts as new.
function onOpen(event) {
  if (event.button > 1) return;
  const link = event.target.closest?.('a[href*="/mod/ubfile/view.php"]');
  const id = link?.href.match(/[?&]id=(\d+)/)?.[1];
  if (id) chrome.runtime.sendMessage({ type: 'opened', id }).catch(() => {});
}
document.addEventListener('click', onOpen, true);
document.addEventListener('auxclick', onOpen, true);
