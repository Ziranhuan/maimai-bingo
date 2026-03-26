// 全局状态
let bingoData = [];
let currentBingoData = []; // 当前游戏使用的25个题目
let gameState = {
    teamA: {
        completed: new Array(25).fill(false),
        lines: []
    },
    teamB: {
        completed: new Array(25).fill(false),
        lines: []
    }
};

// 游戏配置状态
let gameConfig = {
    mode: 'simple', // 'simple' | 'fixed'
    simple: { S: 5, A: 10, B: 10 },
    fixed: new Array(25).fill('random') // ['S', 'A', 'B', 'random']
};

// 题库中各难度的题目个数
const AVAILABLE_TASKS = {
    S: 5,
    A: 10,
    B: 10
};

// 所有可能的连线定义（25个格子编号从0-24，排成5x5）
// 0  1  2  3  4
// 5  6  7  8  9
// 10 11 12 13 14
// 15 16 17 18 19
// 20 21 22 23 24

const LINE_DEFINITIONS = [
    // 五条横线
    { name: '横线1', cells: [0, 1, 2, 3, 4] },
    { name: '横线2', cells: [5, 6, 7, 8, 9] },
    { name: '横线3', cells: [10, 11, 12, 13, 14] },
    { name: '横线4', cells: [15, 16, 17, 18, 19] },
    { name: '横线5', cells: [20, 21, 22, 23, 24] },
    
    // 五条竖线
    { name: '竖线1', cells: [0, 5, 10, 15, 20] },
    { name: '竖线2', cells: [1, 6, 11, 16, 21] },
    { name: '竖线3', cells: [2, 7, 12, 17, 22] },
    { name: '竖线4', cells: [3, 8, 13, 18, 23] },
    { name: '竖线5', cells: [4, 9, 14, 19, 24] },
    
    // 两条对角线
    { name: '主对角线', cells: [0, 6, 12, 18, 24] },
    { name: '副对角线', cells: [4, 8, 12, 16, 20] }
];

// ========== 初始化 ==========
document.addEventListener('DOMContentLoaded', () => {
    loadBingoData().then(() => {
        initializeGame();
        setupEventListeners();
    });
});

// ========== 加载数据（从 data.json）==========
async function loadBingoData() {
    try {
        const response = await fetch('data.json');
        if (!response.ok) {
            throw new Error('无法加载 data.json');
        }
        bingoData = await response.json();
        console.log('✓ 成功从 data.json 加载数据，共有 ' + bingoData.length + ' 个题目');
        return bingoData;
    } catch (error) {
        console.error('❌ 加载 data.json 失败:', error);
        console.log('使用备用数据...');
        bingoData = generateDemoData();
        return bingoData;
    }
}

function generateDemoData() {
    return Array.from({ length: 25 }, (_, i) => ({
        id: i,
        level: ['S', 'A', 'B'][Math.floor(i / 5) % 3],
        content: `挑战 ${i + 1}`,
        description: `这是第 ${i + 1} 个挑战的描述`
    }));
}

// ========== 网格初始化 ==========
function initializeGrids() {
    const gridTeamA = document.getElementById('gridTeamA');
    const gridTeamB = document.getElementById('gridTeamB');
    
    gridTeamA.innerHTML = '';
    gridTeamB.innerHTML = '';
    
    // 创建25个格子
    for (let i = 0; i < 25; i++) {
        const cellA = createGridCell(i, 'teamA');
        const cellB = createGridCell(i, 'teamB');
        
        gridTeamA.appendChild(cellA);
        gridTeamB.appendChild(cellB);
    }
    
    // 初始化SVG
    initializeSVG('teamA');
    initializeSVG('teamB');
}

function createGridCell(index, team) {
    const cell = document.createElement('div');
    cell.className = 'grid-cell';
    cell.dataset.index = index;
    cell.dataset.team = team;
    
    const data = currentBingoData[index];
    const levelClass = `level-${data.level}`;
    cell.classList.add(levelClass);
    
    const levelSpan = document.createElement('span');
    levelSpan.className = 'grid-cell-level';
    levelSpan.textContent = data.level;
    cell.appendChild(levelSpan);
    
    // 事件监听
    cell.addEventListener('click', () => toggleCell(index, team));
    cell.addEventListener('mouseenter', (e) => showTooltip(e, index));
    cell.addEventListener('mouseleave', hideTooltip);
    
    return cell;
}

// ========== 事件监听设置 ==========
function setupEventListeners() {
    document.getElementById('resetBtn').addEventListener('click', resetGame);
    document.getElementById('initBtn').addEventListener('click', showConfigModal);
    
    // 配置菜单事件
    setupConfigModalListeners();
}

// ========== 随机抽取25个题目 ==========
function selectRandomBingoData() {
    // 使用默认配置进行选择
    selectRandomBingoDataWithConfig(gameConfig);
}

// ========== 初始化新游戏 ==========
function initializeGame() {
    selectRandomBingoData();
    
    // 重置游戏状态
    gameState.teamA.completed = new Array(25).fill(false);
    gameState.teamB.completed = new Array(25).fill(false);
    gameState.teamA.lines = [];
    gameState.teamB.lines = [];
    
    // 重新初始化网格
    initializeGrids();
    
    // 更新统计信息
    updateStats();
    
    console.log('新游戏已生成，已随机抽取25个题目');
}

// ========== 格子点击处理 ==========
function toggleCell(index, team) {
    gameState[team].completed[index] = !gameState[team].completed[index];
    updateCellUI(index, team);
    detectLines(team);
    updateStats();
}

function updateCellUI(index, team) {
    const cellSelector = `[data-index="${index}"][data-team="${team}"]`;
    const cell = document.querySelector(cellSelector);
    
    if (gameState[team].completed[index]) {
        cell.classList.add('completed');
    } else {
        cell.classList.remove('completed');
    }
}

// ========== 连线检测 ==========
function detectLines(team) {
    gameState[team].lines = [];
    const completed = gameState[team].completed;
    
    LINE_DEFINITIONS.forEach((line, lineIndex) => {
        const isComplete = line.cells.every(cellIndex => completed[cellIndex]);
        if (isComplete) {
            gameState[team].lines.push(lineIndex);
        }
    });
    
    drawLines(team);
}

// ========== SVG 线条绘制 ==========
function initializeSVG(team) {
    const svgElement = document.getElementById(`lines${capitalizeFirstLetter(team)}`);
    svgElement.innerHTML = '';
    svgElement.setAttribute('viewBox', '0 0 350 350');
}

function drawLines(team) {
    const svgElement = document.getElementById(`lines${capitalizeFirstLetter(team)}`);
    svgElement.innerHTML = '';
    
    const cellSize = 66; // 350 / 5 + gap
    const cellCenterOffset = 33;
    const startOffset = 10 + cellCenterOffset;
    
    gameState[team].lines.forEach((lineIndex) => {
        const line = LINE_DEFINITIONS[lineIndex];
        const cells = line.cells;
        
        // 计算第一个和最后一个格子的中心坐标
        const firstCell = cells[0];
        const lastCell = cells[cells.length - 1];
        
        const x1 = (firstCell % 5) * cellSize + startOffset;
        const y1 = Math.floor(firstCell / 5) * cellSize + startOffset;
        
        const x2 = (lastCell % 5) * cellSize + startOffset;
        const y2 = Math.floor(lastCell / 5) * cellSize + startOffset;
        
        // 绘制线条
        const svgLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        svgLine.setAttribute('x1', x1);
        svgLine.setAttribute('y1', y1);
        svgLine.setAttribute('x2', x2);
        svgLine.setAttribute('y2', y2);
        svgLine.setAttribute('stroke', team === 'teamA' ? '#ff6b6b' : '#4ecdc4');
        svgLine.setAttribute('stroke-width', '6');
        svgLine.setAttribute('stroke-linecap', 'round');
        svgLine.setAttribute('opacity', '0.8');
        
        svgElement.appendChild(svgLine);
        
        // 添加动画效果
        const animation = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
        animation.setAttribute('attributeName', 'stroke-width');
        animation.setAttribute('from', '6');
        animation.setAttribute('to', '8');
        animation.setAttribute('dur', '0.6s');
        animation.setAttribute('repeatCount', 'indefinite');
        animation.setAttribute('values', '6;8;6');
        svgLine.appendChild(animation);
    });
}

// ========== 提示气泡 ==========
function showTooltip(e, index) {
    const tooltip = document.getElementById('tooltip');
    const data = currentBingoData[index];
    
    document.getElementById('tooltipTitle').textContent = `${data.level} - ${data.content}`;
    document.getElementById('tooltipDesc').textContent = data.description;
    
    tooltip.classList.remove('hidden');
    
    // 跟随鼠标
    const rect = e.target.getBoundingClientRect();
    tooltip.style.left = (rect.right + 10) + 'px';
    tooltip.style.top = (rect.top + rect.height / 2 - tooltip.offsetHeight / 2) + 'px';
}

function hideTooltip() {
    document.getElementById('tooltip').classList.add('hidden');
}

// 鼠标移动时更新提示位置
document.addEventListener('mousemove', (e) => {
    const tooltip = document.getElementById('tooltip');
    if (!tooltip.classList.contains('hidden')) {
        // 如果提示超出屏幕右边，显示在左边
        tooltip.style.left = (e.clientX + 10) + 'px';
        tooltip.style.top = (e.clientY + 10) + 'px';
        
        if (e.clientX + 320 > window.innerWidth) {
            tooltip.style.left = (e.clientX - 310) + 'px';
        }
    }
});

// ========== 统计更新 ==========
function updateStats() {
    const teamACompleted = gameState.teamA.completed.filter(Boolean).length;
    const teamBCompleted = gameState.teamB.completed.filter(Boolean).length;
    const teamALines = gameState.teamA.lines.length;
    const teamBLines = gameState.teamB.lines.length;
    
    document.getElementById('teamAStats').textContent = `${teamACompleted}/25`;
    document.getElementById('teamBStats').textContent = `${teamBCompleted}/25`;
    document.getElementById('teamALines').textContent = `${teamALines}/9`;
    document.getElementById('teamBLines').textContent = `${teamBLines}/9`;
}

// ========== 配置菜单相关函数 ==========
function showConfigModal() {
    document.getElementById('configModalOverlay').classList.remove('hidden');
    document.getElementById('configModal').classList.remove('hidden');
    
    // 初始化固定模式网格
    initializeFixedGrid();
    
    // 更新验证状态
    updateSimpleModeValidation();
    updateFixedModeValidation();
}

function hideConfigModal() {
    document.getElementById('configModalOverlay').classList.add('hidden');
    document.getElementById('configModal').classList.add('hidden');
}

function setupConfigModalListeners() {
    // 关闭按钮
    document.getElementById('configModalClose').addEventListener('click', hideConfigModal);
    document.getElementById('configModalOverlay').addEventListener('click', hideConfigModal);
    
    // 页签切换
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            switchTab(tabName);
        });
    });
    
    // 简易模式输入框变化
    ['countS', 'countA', 'countB'].forEach(id => {
        document.getElementById(id).addEventListener('change', updateSimpleModeValidation);
        document.getElementById(id).addEventListener('input', updateSimpleModeValidation);
    });
    
    // 重置按钮
    document.getElementById('configResetBtn').addEventListener('click', resetConfig);
    
    // 生成游戏按钮
    document.getElementById('configGenerateBtn').addEventListener('click', generateGameFromConfig);
    
    // ESC键关闭弹窗
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !document.getElementById('configModal').classList.contains('hidden')) {
            hideConfigModal();
        }
    });
}

function switchTab(tabName) {
    // 更新按钮样式
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    
    // 更新内容显示
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    
    if (tabName === 'simple') {
        document.getElementById('simpleMode').classList.add('active');
        gameConfig.mode = 'simple';
    } else {
        document.getElementById('fixedMode').classList.add('active');
        gameConfig.mode = 'fixed';
    }
    
    // 更新验证
    if (tabName === 'simple') {
        updateSimpleModeValidation();
    } else {
        updateFixedModeValidation();
    }
}

function initializeFixedGrid() {
    const gridContainer = document.getElementById('fixedGrid');
    gridContainer.innerHTML = '';
    
    for (let i = 0; i < 25; i++) {
        const cell = document.createElement('div');
        cell.className = 'fixed-cell';
        cell.dataset.index = i;
        
        const level = gameConfig.fixed[i] || 'random';
        cell.classList.add(`level-${level}`);
        cell.textContent = level === 'random' ? '随机' : level;
        
        cell.addEventListener('click', () => toggleFixedCellLevel(i));
        gridContainer.appendChild(cell);
    }
}

function toggleFixedCellLevel(index) {
    const levels = ['random', 'S', 'A', 'B'];
    const currentLevel = gameConfig.fixed[index] || 'random';
    const currentIndex = levels.indexOf(currentLevel);
    const nextLevel = levels[(currentIndex + 1) % levels.length];
    
    gameConfig.fixed[index] = nextLevel;
    
    // 更新UI
    const cell = document.querySelector(`[data-index="${index}"].fixed-cell`);
    cell.classList.remove(`level-${currentLevel}`);
    cell.classList.add(`level-${nextLevel}`);
    cell.textContent = nextLevel === 'random' ? '随机' : nextLevel;
    
    updateFixedModeValidation();
}

function updateSimpleModeValidation() {
    const countS = parseInt(document.getElementById('countS').value) || 0;
    const countA = parseInt(document.getElementById('countA').value) || 0;
    const countB = parseInt(document.getElementById('countB').value) || 0;
    const total = countS + countA + countB;
    
    // 保存配置
    gameConfig.simple = { S: countS, A: countA, B: countB };
    
    const statusEl = document.getElementById('simpleModeStatus');
    const generateBtn = document.getElementById('configGenerateBtn');
    
    // 检查总数
    if (total !== 25) {
        const diff = 25 - total;
        const diffText = diff > 0 ? `缺少${diff}个` : `多余${Math.abs(diff)}个`;
        statusEl.textContent = `❌ 总数不对：${total}/25 (${diffText})`;
        statusEl.classList.add('invalid');
        statusEl.classList.remove('valid');
        generateBtn.disabled = true;
        return;
    }
    
    // 检查题库是否充足
    if (countS > AVAILABLE_TASKS.S || countA > AVAILABLE_TASKS.A || countB > AVAILABLE_TASKS.B) {
        let msg = '❌ 题库不足：';
        if (countS > AVAILABLE_TASKS.S) msg += `S需${countS}但仅有${AVAILABLE_TASKS.S} `;
        if (countA > AVAILABLE_TASKS.A) msg += `A需${countA}但仅有${AVAILABLE_TASKS.A} `;
        if (countB > AVAILABLE_TASKS.B) msg += `B需${countB}但仅有${AVAILABLE_TASKS.B}`;
        statusEl.textContent = msg;
        statusEl.classList.add('invalid');
        statusEl.classList.remove('valid');
        generateBtn.disabled = true;
        return;
    }
    
    // 验证通过
    statusEl.textContent = `✓ 配置有效：S${countS} + A${countA} + B${countB} = 25`;
    statusEl.classList.remove('invalid');
    statusEl.classList.add('valid');
    generateBtn.disabled = false;
}

function updateFixedModeValidation() {
    const fixedConfig = gameConfig.fixed;
    const countS = fixedConfig.filter(l => l === 'S').length;
    const countA = fixedConfig.filter(l => l === 'A').length;
    const countB = fixedConfig.filter(l => l === 'B').length;
    const countRandom = fixedConfig.filter(l => l === 'random').length;
    const total = countS + countA + countB + countRandom;
    
    const statusEl = document.getElementById('fixedModeStatus');
    const generateBtn = document.getElementById('configGenerateBtn');
    
    if (total !== 25) {
        statusEl.textContent = `❌ 网格不完整：已设置${total}/25`;
        statusEl.classList.add('invalid');
        statusEl.classList.remove('valid');
        generateBtn.disabled = true;
        return;
    }
    
    // 验证通过（不限制难度数量，由题库后期补充）
    statusEl.textContent = `✓ 配置有效：S${countS} + A${countA} + B${countB} + 随机${countRandom} = 25`;
    statusEl.classList.remove('invalid');
    statusEl.classList.add('valid');
    generateBtn.disabled = false;
}

function resetConfig() {
    // 重置为默认配置
    gameConfig.simple = { S: 5, A: 10, B: 10 };
    gameConfig.fixed = new Array(25).fill('random');
    gameConfig.mode = 'simple';
    
    // 更新UI
    document.getElementById('countS').value = 5;
    document.getElementById('countA').value = 10;
    document.getElementById('countB').value = 10;
    
    // 切换到简易模式
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === 'simple');
    });
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById('simpleMode').classList.add('active');
    
    updateSimpleModeValidation();
}

function generateGameFromConfig() {
    // 隐藏配置菜单
    hideConfigModal();
    
    // 根据配置生成题目
    selectRandomBingoDataWithConfig(gameConfig);
    
    // 初始化游戏
    initializeGrids();
    updateStats();
    
    console.log('✓ 根据配置生成了新游戏');
}

function selectRandomBingoDataWithConfig(config) {
    console.log('根据配置生成题目，模式:', config.mode);
    
    if (bingoData.length === 0) {
        console.error('没有可用的题目数据');
        return;
    }
    
    // 对题目按难度分类
    const tasksByLevel = {
        S: bingoData.filter(task => task.level === 'S'),
        A: bingoData.filter(task => task.level === 'A'),
        B: bingoData.filter(task => task.level === 'B')
    };
    
    currentBingoData = new Array(25);
    
    if (config.mode === 'simple') {
        // 简易模式：按指定数量随机选择，位置随机
        const { S, A, B } = config.simple;
        
        // 随机选择各难度题目
        const selectedS = selectTasksByLevel('S', S, tasksByLevel);
        const selectedA = selectTasksByLevel('A', A, tasksByLevel);
        const selectedB = selectTasksByLevel('B', B, tasksByLevel);
        
        // 合并所有题目并打乱位置
        const allSelectedTasks = [...selectedS, ...selectedA, ...selectedB];
        allSelectedTasks.sort(() => Math.random() - 0.5);
        
        // 放入currentBingoData
        allSelectedTasks.forEach((task, idx) => {
            currentBingoData[idx] = task;
        });
        
    } else {
        // 固定模式：根据位置要求分配
        const needS = [];
        const needA = [];
        const needB = [];
        const needRandom = [];
        
        config.fixed.forEach((level, idx) => {
            if (level === 'S') needS.push(idx);
            else if (level === 'A') needA.push(idx);
            else if (level === 'B') needB.push(idx);
            else needRandom.push(idx);
        });
        
        // 为每个位置分配题目
        const selectedS = selectTasksByLevel('S', needS.length, tasksByLevel);
        needS.forEach((idx, taskIdx) => {
            currentBingoData[idx] = selectedS[taskIdx];
        });
        
        const selectedA = selectTasksByLevel('A', needA.length, tasksByLevel);
        needA.forEach((idx, taskIdx) => {
            currentBingoData[idx] = selectedA[taskIdx];
        });
        
        const selectedB = selectTasksByLevel('B', needB.length, tasksByLevel);
        needB.forEach((idx, taskIdx) => {
            currentBingoData[idx] = selectedB[taskIdx];
        });
        
        // 随机位置：从所有题目中随机选择
        const allTasks = [...bingoData];
        const selectedRandom = [];
        for (let i = 0; i < needRandom.length; i++) {
            const randomIdx = Math.floor(Math.random() * allTasks.length);
            selectedRandom.push(allTasks[randomIdx]);
        }
        needRandom.forEach((idx, taskIdx) => {
            currentBingoData[idx] = selectedRandom[taskIdx];
        });
    }
    
    console.log('已抽取 25 个题目:', currentBingoData);
}

function selectTasksByLevel(level, count, tasksByLevel) {
    let available = [...tasksByLevel[level]];
    const selected = [];
    
    for (let i = 0; i < count; i++) {
        if (available.length === 0) {
            // 题目不足，重新加入所有该难度的题目
            available = [...tasksByLevel[level]];
        }
        const randomIdx = Math.floor(Math.random() * available.length);
        selected.push(available[randomIdx]);
        available.splice(randomIdx, 1);
    }
    
    return selected;
}

// ========== 重置游戏 ==========
function resetGame() {
    if (confirm('确定要重置游戏吗？所有进度将被清空。')) {
        gameState.teamA.completed = new Array(25).fill(false);
        gameState.teamB.completed = new Array(25).fill(false);
        gameState.teamA.lines = [];
        gameState.teamB.lines = [];
        
        // 更新UI
        document.querySelectorAll('.grid-cell').forEach(cell => {
            cell.classList.remove('completed');
        });
        
        initializeSVG('teamA');
        initializeSVG('teamB');
        updateStats();
    }
}

// ========== 工具函数 ==========
function capitalizeFirstLetter(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}
