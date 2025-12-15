let raw = [];
let flagCodes = {};
let flagImages = {};
let chart;

const els = {
  xMetric: document.getElementById("xMetric"),
  resultFilter: document.getElementById("resultFilter"),
  pointStyleMode: document.getElementById("pointStyleMode"),
};

const METRIC_LABELS = {
  possession: "Possession (%)",
  shots: "Shots (Total Attempts)"
};

function colorByResult(result) {
  if (result === "W") return "#38d9a9";
  if (result === "D") return "#ffd43b";
  return "#ff6b6b";
}

function buildPoints() {
  const metric = els.xMetric.value;
  const filter = els.resultFilter.value;

  return raw
    .filter(d => (filter === "ALL" ? true : d.result === filter))
    .filter(d => d[metric] !== null && d[metric] !== undefined)
    .filter(d => d.goals !== null && d.goals !== undefined)
    .map(d => ({
      x: d[metric],
      y: d.goals,

      goals: d.goals,

      team: d.team,
      opponent: d.opponent,
      result: d.result,
      matchId: d.matchId,
      date: d.date,
      time: d.time,
      stage: d.stage,
      possession: d.possession,
      shots: d.shots,
      oppGoals: d.oppGoals
    }));
}

function render() {
  const ctx = document.getElementById("chart").getContext("2d");
  const metric = els.xMetric.value;
  const points = buildPoints();

  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "scatter",
    data: {
      datasets: [{
        label: `${METRIC_LABELS[metric]} vs Goals`,
        data: points,
        pointRadius: 7,
        pointHoverRadius: 10,
        borderWidth: 1,

        pointStyle: (context) => {
          const p = context.raw;
          if (els.pointStyleMode.value === "flags") {
            return flagImages[p.team] || "circle";
          }
          return "circle";
        },

        backgroundColor: (context) => {
          const p = context.raw;
          if (els.pointStyleMode.value === "colors") {
            return colorByResult(p.result);
          }
          return "rgba(0,0,0,0)";
        },

        borderColor: (context) => {
          const p = context.raw;
          if (els.pointStyleMode.value === "colors") {
            return colorByResult(p.result);
          }
          return "rgba(233, 238, 252, 0.35)";
        }
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        title: {
          display: true,
          text: `2022 World Cup: ${METRIC_LABELS[metric]} vs Goals`
        },
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const d = ctx.raw;

              const goalsValue = (d.goals ?? ctx.parsed.y);

              const score =
                (goalsValue !== null && goalsValue !== undefined && d.oppGoals !== null && d.oppGoals !== undefined)
                  ? `${goalsValue}:${d.oppGoals}`
                  : "score unknown";

              const header = `${d.team} vs ${d.opponent} (${d.result ?? "?"}) — ${score}`;
              const meta = `Match #${d.matchId} • ${d.stage || ""} • ${d.date} ${d.time || ""}`.trim();
              const stats = `Possession: ${d.possession ?? "—"}% • Shots: ${d.shots ?? "—"} • Goals: ${goalsValue ?? "—"}`;

              return [header, meta, stats];
            }
          }
        }
      },
      scales: {
        x: {
          title: { display: true, text: METRIC_LABELS[metric] },
          beginAtZero: true
        },
        y: {
          title: { display: true, text: "Goals" },
          beginAtZero: true,
          ticks: { stepSize: 1 }
        }
      }
    }
  });
}

function wireUI() {
  els.xMetric.addEventListener("change", render);
  els.resultFilter.addEventListener("change", render);
  els.pointStyleMode.addEventListener("change", render);
}

function loadFlags() {
  const teams = [...new Set(raw.map(d => d.team))];

  const promises = teams.map(team => new Promise((resolve) => {
    const code = flagCodes[team];
    if (!code) return resolve();

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => { flagImages[team] = img; resolve(); };
    img.onerror = () => resolve();

    img.src = `https://flagcdn.com/24x18/${code}.png`;
  }));

  return Promise.all(promises);
}

Promise.all([
  fetch("flags.json").then(r => r.json()).then(d => { flagCodes = d; }),
  fetch("data.json").then(r => r.json()).then(d => { raw = d; })
]).then(() => {
  wireUI();
  return loadFlags();
}).then(() => {
  render();
}).catch(err => console.error("Load error:", err));
