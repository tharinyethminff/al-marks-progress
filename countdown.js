(() => {
  const target = Date.parse('2027-08-01T00:00:00+05:30');
  const ids = ['days','hours','minutes','seconds'];
  const start = Date.parse('2026-12-30T00:00:00+05:30');
  const grid = document.querySelector('.countdown-grid');
  function tick() {
    const progress = Math.max(0, Math.min(1, (Date.now()-start)/(target-start)));
    const scale = 1 + .35 * progress;
    const rgb = [96,165,250].map((v,i)=>Math.round(v+([255,65,70][i]-v)*progress));
    grid.style.setProperty('--days-scale', scale.toFixed(5));
    grid.style.setProperty('--days-color', `rgb(${rgb.join(',')})`);
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const values = [Math.floor(s/86400), Math.floor(s/3600)%24, Math.floor(s/60)%60, s%60];
    ids.forEach((id,i) => document.getElementById('cd-'+id).textContent = String(values[i]).padStart(2,'0'));
  }
  tick(); setInterval(tick, 1000);
})();
