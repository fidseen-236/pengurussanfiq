/**
 * Generator URL chart memakai QuickChart (https://quickchart.io).
 * Tidak butuh dependency — Discord akan render gambar dari URL via setImage().
 */

function buildPlayerChartUrl(history, hostname = 'Server') {
  if (!Array.isArray(history) || history.length === 0) return null;

  const labels = history.map((h) => {
    const d = new Date(h.ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const data = history.map((h) => (h.online ? h.players : 0));

  const config = {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Pemain',
          data,
          fill: true,
          borderColor: 'rgb(124, 58, 237)',
          backgroundColor: 'rgba(124, 58, 237, 0.25)',
          tension: 0.35,
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
    },
    options: {
      title: { display: true, text: hostname, fontColor: '#e5e7eb', fontSize: 14 },
      legend: { display: false },
      scales: {
        xAxes: [{
          ticks: { fontColor: '#9ca3af', maxTicksLimit: 8 },
          gridLines: { color: 'rgba(255,255,255,0.05)' },
        }],
        yAxes: [{
          ticks: { fontColor: '#9ca3af', beginAtZero: true },
          gridLines: { color: 'rgba(255,255,255,0.05)' },
        }],
      },
    },
  };

  const json = encodeURIComponent(JSON.stringify(config));
  return `https://quickchart.io/chart?bkg=%231f2937&w=720&h=320&c=${json}`;
}

module.exports = { buildPlayerChartUrl };
