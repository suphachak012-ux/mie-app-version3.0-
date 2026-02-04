let myChart = null, myBarChart = null;
let history = JSON.parse(localStorage.getItem('mie_history')) || [];
let categoryTotals = JSON.parse(localStorage.getItem('mie_totals')) || [0, 0, 0, 0, 0];
let userName = localStorage.getItem('mie_user_name') || "ผู้ใช้งาน";
let income = parseFloat(localStorage.getItem('mie_income')) || 0;
let budget = parseFloat(localStorage.getItem('mie_budget')) || 0;
let profilePic = localStorage.getItem('mie_profile_pic') || "https://files.catbox.moe/g7v3o5.png";

// สีพาเลทแบบ Modern Pastel
const colors = ['#6366f1', '#f59e0b', '#ec4899', '#10b981', '#8b5cf6'];
const labels = ['ค่าข้าว', 'เดินทาง', 'แฟชั่น', 'น้ำ/ไฟ', 'จิปาถะ'];

function changePage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
    document.getElementById(pageId + '-page').style.display = 'block';
    
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    const activeBtn = document.querySelector(`.nav-item[onclick*="${pageId}"]`);
    if(activeBtn) activeBtn.classList.add('active');

    if(pageId === 'home') updateUI();
    if(pageId === 'summary') updateBarChart();
    if(pageId === 'profile') updateProfileUI();
}

function openModal(type) { 
    const modal = document.getElementById('addModal');
    const title = document.getElementById('modalTitle');
    const typeInput = document.getElementById('itemType');
    const catWrapper = document.getElementById('category-wrapper');
    const btnSave = document.getElementById('btnSave');

    typeInput.value = type;
    if (type === 'income') {
        title.innerText = "เพิ่มรายรับ 💰";
        catWrapper.style.display = "none";
        btnSave.style.background = "#10b981";
    } else {
        title.innerText = "เพิ่มรายจ่าย 💸";
        catWrapper.style.display = "block";
        btnSave.style.background = "#6366f1";
    }
    modal.style.display = 'flex'; 
}

function closeModal() { document.getElementById('addModal').style.display = 'none'; }

function saveData() {
    const nameInput = document.getElementById('itemName');
    const amountInput = document.getElementById('itemAmount');
    const catInput = document.getElementById('itemCategory');
    const typeInput = document.getElementById('itemType');

    if (nameInput.value && !isNaN(parseFloat(amountInput.value))) {
        const amt = parseFloat(amountInput.value);
        const type = typeInput.value;
        const now = new Date();
        const dStr = `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
        
        if (type === 'expense') {
            const cat = parseInt(catInput.value);
            categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
        } else {
            income += amt;
            localStorage.setItem('mie_income', income);
        }
        
        history.push({ 
            name: nameInput.value, 
            amount: amt, 
            catIndex: type === 'expense' ? parseInt(catInput.value) : -1, 
            date: dStr,
            type: type 
        });

        localStorage.setItem('mie_history', JSON.stringify(history));
        localStorage.setItem('mie_totals', JSON.stringify(categoryTotals));
        
        closeModal();
        nameInput.value = ''; amountInput.value = '';
        updateUI();
        changePage('home');
    }
}

function deleteItem(index) {
    if(confirm("ต้องการลบรายการนี้ใช่หรือไม่?")) {
        const actualIndex = history.length - 1 - index;
        const item = history[actualIndex];

        if (item.type === 'expense') {
            categoryTotals[item.catIndex] -= item.amount;
        } else {
            income -= item.amount;
            localStorage.setItem('mie_income', income);
        }

        history.splice(actualIndex, 1);
        localStorage.setItem('mie_history', JSON.stringify(history));
        localStorage.setItem('mie_totals', JSON.stringify(categoryTotals));
        updateUI();
    }
}

function updateUI() {
    const totalSpent = categoryTotals.reduce((a, b) => (parseFloat(a)||0) + (parseFloat(b)||0), 0);
    const balance = income - totalSpent;

    document.getElementById('status-area').innerHTML = `
        <div class="balance-card">
            <div class="bal-item"><span>รายรับ</span><strong>฿${income.toLocaleString()}</strong></div>
            <div class="bal-item"><span>จ่ายไป</span><strong>฿${totalSpent.toLocaleString()}</strong></div>
            <div class="bal-item primary"><span>คงเหลือ</span><strong>฿${balance.toLocaleString()}</strong></div>
        </div>`;

    const ctx = document.getElementById('myChart');
    if(!ctx) return;
    if(myChart) myChart.destroy();
    myChart = new Chart(ctx.getContext('2d'), {
        type: 'doughnut', // เปลี่ยนเป็นวงกลมแบบมีรูให้ดูทันสมัยขึ้น
        data: {
            labels: labels,
            datasets: [{ data: categoryTotals, backgroundColor: colors, borderRadius: 5, borderOuterWidth: 0 }]
        },
        plugins: [ChartDataLabels],
        options: {
            responsive: true, maintainAspectRatio: false,
            cutout: '70%',
            plugins: {
                legend: { position: 'bottom', labels: { font: { family: 'Kanit', size: 10 }, usePointStyle: true } },
                datalabels: {
                    color: '#fff', font: { weight: 'bold', size: 11 },
                    formatter: (v, ctx) => {
                        let sum = ctx.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                        return (sum > 0 && v > 0) ? (v * 100 / sum).toFixed(0) + "%" : null;
                    }
                }
            }
        }
    });

    document.getElementById('item-list').innerHTML = history.slice().reverse().map((item, idx) => `
        <div class="item-row">
            <div style="display: flex; flex-direction: column;">
                <span>${item.name}</span>
                <small>${item.date}</small>
            </div>
            <div style="display: flex; align-items: center; gap: 12px;">
                <strong style="color: ${item.type === 'income' ? '#10b981' : '#ef4444'}">
                    ${item.type === 'income' ? '+' : ''}${item.amount.toLocaleString()}
                </strong>
                <span onclick="deleteItem(${idx})" style="cursor:pointer; font-size:14px; filter: grayscale(1);">🗑️</span>
            </div>
        </div>
    `).join('');
}

function updateBarChart() {
    const ctx = document.getElementById('barChart');
    if(!ctx) return;
    const now = new Date();
    document.getElementById('year-title').innerText = `สถิติปี ${now.getFullYear() + 543}`;

    let monthlyExp = new Array(12).fill(0);
    let catM = [0, 0, 0, 0, 0];

    history.forEach(item => {
        const [d, m, y] = item.date.split('/');
        if (parseInt(y) === now.getFullYear() && item.type === 'expense') {
            monthlyExp[parseInt(m)-1] += (item.amount || 0);
            if(parseInt(m)-1 === now.getMonth()) catM[item.catIndex] += item.amount;
        }
    });

    if (myBarChart) myBarChart.destroy();
    myBarChart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'],
            datasets: [{ label: 'ยอดใช้จ่าย', data: monthlyExp, backgroundColor: '#6366f1', borderRadius: 8 }]
        },
        options: { 
            responsive: true, maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, grid: { display: false } }, x: { grid: { display: false } } }
        }
    });

    const mTotal = monthlyExp[now.getMonth()];
    let budgetText = "";
    if(budget > 0) {
        const remain = budget - mTotal;
        budgetText = remain >= 0 ? `<br><span style="color:#10b981">✅ เหลืองบประมาณ: ฿${remain.toLocaleString()}</span>` 
                                 : `<br><span style="color:#ef4444">⚠️ เกินงบไป: ฿${Math.abs(remain).toLocaleString()}</span>`;
    }

    let detailHtml = `<strong>เดือนนี้คุณใช้ไป ฿${(mTotal||0).toLocaleString()}</strong>${budgetText}<br><div style="margin-top:10px; border-top:1px solid #ddd; padding-top:10px;">`;
    labels.forEach((l, i) => {
        if(catM[i] > 0) detailHtml += `<div style="display:flex; justify-content:space-between"><span>${l}:</span> <span>${catM[i].toLocaleString()} บ. (${(catM[i]*100/mTotal).toFixed(1)}%)</span></div>`;
    });
    document.getElementById('monthly-summary').innerHTML = mTotal > 0 ? detailHtml + "</div>" : "เดือนนี้ยังไม่มีข้อมูลการใช้จ่าย";
}

function updateProfileUI() {
    document.getElementById('display-name').innerText = userName;
    document.getElementById('show-income').innerText = income.toLocaleString() + " บ.";
    document.getElementById('show-budget').innerText = budget.toLocaleString() + " บ.";
    document.getElementById('profile-img-display').src = profilePic;
}

function changeProfileImage(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            profilePic = e.target.result;
            localStorage.setItem('mie_profile_pic', profilePic);
            updateProfileUI();
        }
        reader.readAsDataURL(file);
    }
}

function setFinance() {
    const inc = prompt("รายรับรวมทั้งหมดของคุณ:", income);
    const bud = prompt("ตั้งงบประมาณรายจ่ายต่อเดือน:", budget);
    if(inc !== null) {
        income = parseFloat(inc) || 0;
        budget = parseFloat(bud) || 0;
        localStorage.setItem('mie_income', income);
        localStorage.setItem('mie_budget', budget);
        updateProfileUI();
        updateUI();
    }
}

function editName() {
    const n = prompt("กรุณากรอกชื่อของคุณ:", userName);
    if(n) { userName = n; localStorage.setItem('mie_user_name', n); updateProfileUI(); }
}

function resetAll() { if(confirm("ต้องการล้างข้อมูลทั้งหมดและเริ่มใหม่ใช่หรือไม่?")) { localStorage.clear(); location.reload(); } }

window.onload = () => { updateProfileUI(); updateUI(); };