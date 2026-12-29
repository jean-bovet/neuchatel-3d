export function settingsTabs() {
 const settingsPanel = document.querySelector<HTMLElement>('#settings-panel')!;
 const settingsButton = document.querySelector<HTMLButtonElement>('#settings')!;
 settingsButton.onclick = () => {
  const open = !settingsPanel.classList.toggle('hidden');
  settingsButton.setAttribute('aria-expanded', String(open));
  // The menu that held the button closes, so the keyboard moves into the panel.
  if (open) settingsPanel.querySelector<HTMLElement>('[aria-selected=true]')!.focus({preventScroll: true});
 };
 // Scene, Graphics and Performance: one tab shows at a time.
 const tabs = Array.from(settingsPanel.querySelectorAll<HTMLElement>('[role=tab]'));
 tabs.forEach((tab, i) => {
  tab.onclick = () =>
   tabs.forEach(other => {
    other.setAttribute('aria-selected', String(other === tab));
    document.getElementById(other.getAttribute('aria-controls')!)!.hidden = other !== tab;
   });
  tab.onkeydown = e => {
   const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
   if (!step) return;
   const next = tabs[(i + step + tabs.length) % tabs.length];
   next.focus();
   next.click();
  };
 });
 return {settingsPanel, settingsButton};
}
