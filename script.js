// --- Navegación ---
document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.module').forEach(m => m.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.target).classList.add('active');
    });
});

// --- Estadística ---
const dataInput = document.getElementById('dataInput');
const freqTableBody = document.querySelector('#freqTable tbody');
let charts = {};

document.getElementById('genRandomBtn').addEventListener('click', () => {
    const data = Array.from({length: 20}, () => Math.floor(Math.random() * 100) + 1);
    dataInput.value = data.join(', ');
});

document.getElementById('clearBtn').addEventListener('click', () => {
    dataInput.value = '';
    document.getElementById('resultsArea').classList.add('hidden');
    Object.values(charts).forEach(c => c && c.destroy());
});

document.getElementById('calcStatsBtn').addEventListener('click', () => {
    const data = dataInput.value.split(/[\s,]+/).map(Number).filter(n => !isNaN(n)).sort((a,b) => a-b);
    if (data.length < 2) return alert("Ingresa más datos.");
    
    // Cálculos Básicos
    const n = data.length;
    const sum = data.reduce((a,b) => a+b, 0);
    const mean = sum/n;
    const median = n%2===0 ? (data[n/2-1]+data[n/2])/2 : data[Math.floor(n/2)];
    
    const freqMap = {};
    data.forEach(v => freqMap[v] = (freqMap[v]||0)+1);
    let maxFreq = Math.max(...Object.values(freqMap));
    const modes = Object.keys(freqMap).filter(k => freqMap[k] === maxFreq);
    
    document.getElementById('mean').innerText = mean.toFixed(2);
    document.getElementById('median').innerText = median.toFixed(2);
    document.getElementById('mode').innerText = modes.length === n ? "Sin moda" : modes.join(', ');
    document.getElementById('min').innerText = data[0];
    document.getElementById('max').innerText = data[n-1];
    document.getElementById('range').innerText = data[n-1] - data[0];

    // Tabla de Frecuencias (Sturges)
    let k = Math.round(1 + 3.322 * Math.log10(n));
    const range = data[n-1] - data[0];
    const width = Math.ceil(range / k) || 1;
    
    let current = data[0];
    const classes = [];
    freqTableBody.innerHTML = '';
    let cFi = 0;

    for(let i=0; i<k; i++) {
        const lower = current;
        const upper = current + width;
        const fi = data.filter(x => i===k-1 ? (x>=lower && x<=upper) : (x>=lower && x<upper)).length;
        cFi += fi;
        const fr = fi/n;
        const xi = (lower+upper)/2;

        classes.push({ label: `${lower}-${upper}`, fi, Fi: cFi, xi });
        freqTableBody.innerHTML += `<tr><td>${lower}-${upper}</td><td>${xi.toFixed(1)}</td><td>${fi}</td><td>${cFi}</td><td>${fr.toFixed(3)}</td><td>${(cFi/n).toFixed(3)}</td></tr>`;
        current += width;
    }

    renderCharts(classes);
    document.getElementById('resultsArea').classList.remove('hidden');
});

function renderCharts(classes) {
    const labels = classes.map(c => c.label);
    const fiData = classes.map(c => c.fi);
    const FiData = classes.map(c => c.Fi);
    
    const config = (type, label, data, color) => ({
        type, data: { labels, datasets: [{ label, data, backgroundColor: color, borderColor: color, tension: 0.3, fill: true }] },
        options: { responsive: true, scales: { y: { beginAtZero: true } } }
    });

    Object.values(charts).forEach(c => c && c.destroy());
    
    charts.hist = new Chart(document.getElementById('histogramChart'), config('bar', 'fi', fiData, '#c4e8ff'));
    charts.poly = new Chart(document.getElementById('polygonChart'), config('line', 'fi', fiData, '#d5cdf8'));
    charts.ogive = new Chart(document.getElementById('ogiveChart'), config('line', 'Fi', FiData, '#f4e0b6'));
    
    // Pareto
    const sorted = [...classes].sort((a,b) => b.fi - a.fi);
    let acc = 0;
    const paretoFi = sorted.map(c => c.fi);
    const paretoPct = sorted.map(c => { acc += c.fi; return (acc/FiData[FiData.length-1])*100; });

    charts.pareto = new Chart(document.getElementById('paretoChart'), {
        type: 'bar',
        data: { 
            labels: sorted.map(c => c.label), 
            datasets: [
                { label: 'fi', data: paretoFi, backgroundColor: '#bbf9ec', yAxisID: 'y' },
                { label: '% Acum', data: paretoPct, type: 'line', borderColor: '#f8d0d3', yAxisID: 'y1' }
            ] 
        },
        options: { scales: { y1: { position: 'right', max: 100 } } }
    });
}

// --- Conjuntos ---
document.getElementById('calcSetsBtn').addEventListener('click', () => {
    const A = document.getElementById('setA').value.split(',').map(s => s.trim()).filter(Boolean);
    const B = document.getElementById('setB').value.split(',').map(s => s.trim()).filter(Boolean);
    
    const union = [...new Set([...A, ...B])];
    const inter = A.filter(x => B.includes(x));
    const diffAB = A.filter(x => !B.includes(x));
    const diffBA = B.filter(x => !A.includes(x));

    document.getElementById('resUnion').innerText = `{ ${union.join(', ')} }`;
    document.getElementById('resIntersection').innerText = `{ ${inter.join(', ')} }`;
    document.getElementById('resDiffAB').innerText = `{ ${diffAB.join(', ')} }`;
    document.getElementById('resDiffBA').innerText = `{ ${diffBA.join(', ')} }`;
    document.getElementById('setsResults').classList.remove('hidden');
});

// --- Probabilidad & Árbol ---
document.getElementById('calcProbBtn').addEventListener('click', () => {
    const fav = parseFloat(document.getElementById('probFav').value);
    const tot = parseFloat(document.getElementById('probTotal').value);
    if(tot > 0) document.getElementById('probResult').innerText = `${(fav/tot*100).toFixed(2)}%`;
});

document.getElementById('drawTreeBtn').addEventListener('click', () => {
    const canvas = document.getElementById('treeCanvas');
    const ctx = canvas.getContext('2d');
    const levels = parseInt(document.getElementById('treeLevels').value);
    const branches = parseInt(document.getElementById('treeBranches').value);
    
    ctx.clearRect(0,0,800,400);
    const draw = (x, y, lvl, vSpace) => {
        if(lvl >= levels) return;
        const nextX = x + 150;
        const step = vSpace / branches;
        for(let i=0; i<branches; i++) {
            const nextY = y + (i - (branches-1)/2) * vSpace;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nextX, nextY);
            ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 2; ctx.stroke();
            ctx.beginPath(); ctx.arc(nextX, nextY, 6, 0, 7); ctx.fillStyle = "#c4e8ff"; ctx.fill(); ctx.stroke();
            draw(nextX, nextY, lvl+1, step);
        }
    };
    ctx.beginPath(); ctx.arc(50, 200, 6, 0, 7); ctx.fill(); ctx.stroke();
    draw(50, 200, 0, 180);
});

// --- Combinatoria ---
const fact = n => n <= 1 ? 1 : n * fact(n-1);
document.getElementById('calcPermBtn').addEventListener('click', () => {
    const n = parseInt(document.getElementById('comboN').value);
    const r = parseInt(document.getElementById('comboR').value);
    if(n >= r) {
        document.getElementById('permResult').innerText = `P(${n},${r}) = ${fact(n)/fact(n-r)}`;
        document.getElementById('comboResults').classList.remove('hidden');
    }
});
document.getElementById('calcCombBtn').addEventListener('click', () => {
    const n = parseInt(document.getElementById('comboN').value);
    const r = parseInt(document.getElementById('comboR').value);
    if(n >= r) {
        document.getElementById('combResult').innerText = `C(${n},${r}) = ${fact(n)/(fact(r)*fact(n-r))}`;
        document.getElementById('comboResults').classList.remove('hidden');
    }
});
