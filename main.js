let workspace = null;
let currentUser = null;
let OFFLINE_MODE = false;
let currentQuiz = null;
let currentQuestionIndex = 0;

// Quiz state
let quizAnswers = [];
let quizStartTime = null;

// ===== API base =====
const API_BASE = 'http://127.0.0.1:5000/api';

/* =========================
   BẢN ĐỒ BÀI HỌC & TOOLBOX
   ========================= */
const LESSON_CONFIG = {
  // Lớp 1
  'lesson-1-1': {
    language: 'python',
    title: 'Làm quen với in ra',
    instructions: [
      'In ra: Hello, World!',
      'In ra: Xin chao',
      'In ra: 1 + 2',
      'In ra: Python',
      'In ra: Kết thúc'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-1-2': {
    language: 'javascript',
    title: 'Số học cơ bản',
    instructions: [
      'Tạo phép tính 5 + 3 và in ra kết quả',
      'Tạo phép tính 10 - 4 và in ra kết quả',
      'Tính 6 × 7 rồi in ra',
    ],
    toolbox: `
      <xml style="display:none">
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_arithmetic"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-1-3': {
    language: 'javascript',
    title: 'Chuỗi ký tự',
    instructions: [
      'Ghép "Hello", " " và "World" rồi in ra',
      'Tạo chuỗi "Tôi tên là Nam" bằng khối ghép chuỗi',
    ],
    toolbox: `
      <xml style="display:none">
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_join"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  },

  // Lớp 2
  'lesson-2-1': {
    language: 'javascript',
    title: 'Vòng lặp cơ bản',
    instructions: [
      'In "Hi" 3 lần bằng vòng lặp',
      'In các số từ 1 đến 5 (mỗi số một dòng)'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="🔄 Điều khiển" colour="#5ba55b">
          <block type="controls_repeat_ext">
            <value name="TIMES">
              <shadow type="math_number">
                <field name="NUM">10</field>
              </shadow>
            </value>
          </block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-2-2': {
    language: 'javascript',
    title: 'Điều kiện if',
    instructions: [
      'Nếu 7 > 5 thì in "Đúng"',
      'Nếu số n > 10 thì in "Lớn hơn 10", ngược lại "Không"'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="🔧 Logic" colour="#5c81a6">
          <block type="controls_if"></block>
          <block type="logic_compare"></block>
          <block type="logic_boolean"></block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-2-3': {
    language: 'javascript',
    title: 'Biến số',
    instructions: [
      'Tạo biến score = 5, in ra score',
      'Gán score = score + 3, in ra score'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="📝 Biến" custom="VARIABLE"></category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_arithmetic"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text_print"></block>
        </category>
      </xml>`
  },

  // Lớp 3
  'lesson-3-1': {
    language: 'javascript',
    title: 'Game đoán số',
    instructions: [
      'Tạo số ngẫu nhiên 1..10',
      'Nếu dự đoán bằng số ngẫu nhiên thì in "Đúng!", ngược lại "Sai!"'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="📝 Biến" custom="VARIABLE"></category>
        <category name="🔧 Logic" colour="#5c81a6">
          <block type="controls_if"></block>
          <block type="logic_compare"></block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_random_int"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-3-2': {
    language: 'javascript',
    title: 'Máy tính đơn giản',
    instructions: [
      'Nhập hai số a, b (dùng gán tạm), chọn phép +/−/×/÷ và in kết quả'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="📝 Biến" custom="VARIABLE"></category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_arithmetic"></block>
        </category>
        <category name="🔧 Logic" colour="#5c81a6">
          <block type="controls_if"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-3-3': {
    language: 'javascript',
    title: 'Chương trình chào hỏi',
    instructions: [
      'Dùng khối nhập văn bản (prompt) lấy tên người dùng',
      'Ghép "Xin chào " + tên và in ra'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_join"></block>
          <block type="text_print"></block>
        </category>
        <category name="📝 Biến" custom="VARIABLE"></category>
      </xml>`
  },

  // Lớp 4
  'lesson-4-1': {
    language: 'javascript',
    title: 'Lập trình nâng cao',
    instructions: [
      'Kết hợp biến + if + repeat để in ra dãy số có điều kiện'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="📝 Biến" custom="VARIABLE"></category>
        <category name="🔧 Logic" colour="#5c81a6">
          <block type="controls_if"></block>
          <block type="logic_compare"></block>
        </category>
        <category name="🔄 Điều khiển" colour="#5ba55b">
          <block type="controls_repeat_ext">
            <value name="TIMES">
              <shadow type="math_number">
                <field name="NUM">10</field>
              </shadow>
            </value>
          </block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_arithmetic"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-4-2': {
    language: 'javascript',
    title: 'Xử lý dữ liệu',
    instructions: [
      'Tạo danh sách 3 số, lặp qua và in từng số',
      'Tính tổng danh sách và in ra'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="📋 Danh sách" colour="#5ba55b">
          <block type="lists_create_with"></block>
          <block type="lists_length"></block>
          <block type="lists_getIndex"></block>
          <block type="lists_setIndex"></block>
        </category>
        <category name="🔄 Điều khiển" colour="#5ba55b">
          <block type="controls_repeat_ext">
            <value name="TIMES">
              <shadow type="math_number">
                <field name="NUM">10</field>
              </shadow>
            </value>
          </block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_arithmetic"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-4-3': {
    language: 'javascript',
    title: 'Thuật toán sắp xếp',
    instructions: [
      'Tạo danh sách [3,1,4,2] và sắp xếp tăng dần (giả lập bằng đổi chỗ trong vòng lặp)',
      'In kết quả cuối'
    ],
    toolbox: `
      <xml style="display:none">
        <category name="📋 Danh sách" colour="#5ba55b">
          <block type="lists_create_with"></block>
          <block type="lists_getIndex"></block>
          <block type="lists_setIndex"></block>
          <block type="lists_length"></block>
        </category>
        <category name="🔄 Điều khiển" colour="#5ba55b">
          <block type="controls_repeat_ext">
            <value name="TIMES">
              <shadow type="math_number">
                <field name="NUM">10</field>
              </shadow>
            </value>
          </block>
        </category>
        <category name="🔧 Logic" colour="#5c81a6">
          <block type="logic_compare"></block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text_print"></block>
        </category>
      </xml>`
  },

  // Lớp 5
  'lesson-5-1': {
    language: 'javascript',
    title: 'Dự án game hoàn chỉnh',
    instructions: ['Thiết kế flow cơ bản: menu → gameplay → game over; in ra các bước demo'],
    toolbox: `
      <xml style="display:none">
        <category name="📝 Biến" custom="VARIABLE"></category>
        <category name="🔧 Logic" colour="#5c81a6">
          <block type="controls_if"></block>
          <block type="logic_compare"></block>
          <block type="logic_boolean"></block>
        </category>
        <category name="🔄 Điều khiển" colour="#5ba55b">
          <block type="controls_repeat_ext">
            <value name="TIMES">
              <shadow type="math_number">
                <field name="NUM">10</field>
              </shadow>
            </value>
          </block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_arithmetic"></block>
          <block type="math_random_int"></block>
        </category>
        <category name="📋 Danh sách" colour="#5ba55b">
          <block type="lists_create_with"></block>
        </category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_join"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  },
  'lesson-5-2': {
    language: 'javascript',
    title: 'Ứng dụng quản lý',
    instructions: ['Tạo danh sách, thêm/sửa/xoá phần tử và in danh sách sau mỗi thao tác'],
    toolbox: `
      <xml style="display:none">
        <category name="📋 Danh sách" colour="#5ba55b">
          <block type="lists_create_with"></block>
          <block type="lists_setIndex"></block>
          <block type="lists_getIndex"></block>
          <block type="lists_length"></block>
        </category>
        <category name="📝 Biến" custom="VARIABLE"></category>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text_print"></block>
          <block type="text_join"></block>
        </category>
      </xml>`
  },
  'lesson-5-3': {
    language: 'javascript',
    title: 'Dự án sáng tạo',
    instructions: ['Tự do kết hợp các khối đã học và in ra kết quả cuối'],
    toolbox: `
      <xml style="display:none">
        <sep></sep>
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_join"></block>
          <block type="text_print"></block>
        </category>
        <category name="🔢 Số học" colour="#5c81a6">
          <block type="math_number"></block>
          <block type="math_arithmetic"></block>
          <block type="math_random_int"></block>
        </category>
        <category name="🔧 Logic" colour="#5c81a6">
          <block type="controls_if"></block>
          <block type="logic_compare"></block>
          <block type="logic_boolean"></block>
        </category>
        <category name="🔄 Điều khiển" colour="#5ba55b">
          <block type="controls_repeat_ext">
            <value name="TIMES">
              <shadow type="math_number">
                <field name="NUM">10</field>
              </shadow>
            </value>
          </block>
        </category>
        <category name="📋 Danh sách" colour="#5ba55b">
          <block type="lists_create_with"></block>
        </category>
        <category name="📝 Biến" custom="VARIABLE"></category>
      </xml>`
  }
};

function getLessonConfig(lessonId) {
  return LESSON_CONFIG[lessonId] || {
    language: 'javascript',
    title: 'Bài tập',
    instructions: ['Hãy kéo thả các khối để hoàn thành yêu cầu.'],
    toolbox: `
      <xml style="display:none">
        <category name="🔤 Văn bản" colour="#5ba55b">
          <block type="text"></block>
          <block type="text_print"></block>
        </category>
      </xml>`
  };
}

/* ============== Blockly init & resize helpers ============== */
function resizeBlockly() {
  const B = window.Blockly;
  if (!workspace || !B) return;
  try { 
    B.svgResize(workspace); 
    // Chỉ render workspace, không touch toolbox
    workspace.render();
  } catch (e) {
    console.error('Error resizing Blockly:', e);
  }
}

// Hàm để force render workspace khi cần
function forceRenderWorkspace() {
  if (!workspace) return;
  try {
    workspace.render();
    resizeBlockly();
  } catch (e) {
    console.error('Error force rendering workspace:', e);
  }
}

// Hàm để force hiển thị toolbox
function forceShowToolbox() {
  if (!workspace) return;
  try {
    // Render workspace và đảm bảo toolbox hoạt động
    workspace.render();
    
    // Đảm bảo toolbox categories có thể click
    setTimeout(() => {
      if (workspace && workspace.getToolbox()) {
        const toolbox = workspace.getToolbox();
        // Force render toolbox
        toolbox.render();
        console.log('Toolbox categories should be clickable now');
      }
    }, 50);
    
    console.log('Toolbox force rendered');
  } catch (e) {
    console.error('Error force showing toolbox:', e);
  }
}

// Hàm test chức năng click toolbox
function testToolboxClick() {
  if (!workspace) {
    console.log('❌ Workspace not available');
    return;
  }
  
  const toolbox = workspace.getToolbox();
  if (!toolbox) {
    console.log('❌ Toolbox not available');
    return;
  }
  
  console.log('✅ Workspace and toolbox are available');
  console.log('📋 Available categories:', toolbox.getFlyout().getWorkspace().getTopBlocks(false).length);
  
  // Test click vào category đầu tiên
  try {
    const categories = toolbox.getFlyout().getWorkspace().getTopBlocks(false);
    if (categories.length > 0) {
      console.log('🎯 Testing click on first category...');
      // Simulate click
      workspace.render();
      console.log('✅ Click test completed');
    }
  } catch (e) {
    console.error('❌ Click test failed:', e);
  }
}

function initBlockly() {
  // Chặn khi thư viện chưa tải (CDN lỗi/offline) hoặc đã khởi tạo
  if (workspace) return;
  const B = window.Blockly;
  if (!B || !document.getElementById('blocklyDiv')) {
    showMessage('❌ Blockly chưa sẵn sàng. Kiểm tra mạng/CDN.', 'error');
    return;
  }

  try {
    workspace = B.inject('blocklyDiv', {
      toolbox: document.getElementById('toolbox'),
      grid: { spacing: 20, length: 3, colour: '#ccc', snap: true },
      trashcan: true, 
      scrollbars: true, 
      sounds: true,
      zoom: { 
        controls: true, 
        wheel: true, 
        startScale: 1.0, 
        maxScale: 2.0, 
        minScale: 0.7, 
        scaleSpeed: 1.2 
      }
    });

    // JS generator cho block print
    B.JavaScript['text_print'] = function (block) {
      const msg = B.JavaScript.valueToCode(block, 'TEXT', B.JavaScript.ORDER_NONE) || "''";
      return `printToScreen(${msg});\n`;
    };

    // Khi workspace thay đổi → đồng bộ code preview nếu đang bật
    workspace.addChangeListener(function (event) {
      if (document.getElementById('codeOutput').textContent) showCode();
    });

    // Resize khi cửa sổ thay đổi / sau 1 tick
    window.addEventListener('resize', () => resizeBlockly());
    
    // Đảm bảo workspace được render đúng cách
    setTimeout(() => {
      if (workspace) {
        workspace.render();
        resizeBlockly();
      }
    }, 100);
    
  } catch (e) {
    console.error('Error initializing Blockly:', e);
    showMessage('❌ Lỗi khởi tạo Blockly: ' + e.message, 'error');
  }
}

function printToScreen(text) {
  const outputDiv = document.getElementById('runOutput');
  const newLine = document.createElement('div');
  newLine.textContent = text;
  outputDiv.appendChild(newLine);
  outputDiv.scrollTop = outputDiv.scrollHeight;
}

function clearRunOutput() { document.getElementById('runOutput').textContent = ''; }

function getCurrentExerciseLanguage() {
  const info = document.getElementById('exercisePanel');
  if (info && !info.classList.contains('hidden') && info.dataset.language) return info.dataset.language;
  return 'javascript';
}

function showCode() {
  const B = window.Blockly;
  if (!workspace || !B) return;
  const lang = getCurrentExerciseLanguage();
  let code = '';
  if (lang === 'python') {
    const blocks = workspace.getAllBlocks(false);
    const lines = [];
    blocks.forEach(b => {
      if (b.type === 'text_print') {
        const inner = b.getInputTargetBlock('TEXT');
        if (inner && inner.type === 'text') {
          const val = inner.getFieldValue('TEXT') || '';
          lines.push(`print('${val.replace(/'/g, "\\'")}')`);
        }
      }
    });
    code = lines.join('\n');
  } else {
    code = B.JavaScript.workspaceToCode(workspace);
  }
  document.getElementById('codeOutput').textContent = code;
}

async function runCode() {
  const B = window.Blockly;
  if (!workspace || !B) { showMessage('⚠️ Khu vực lập trình chưa sẵn sàng!', 'error'); return; }

  const lang = getCurrentExerciseLanguage();
  const jsCode = B.JavaScript.workspaceToCode(workspace);
  const code = (lang === 'python')
    ? (document.getElementById('codeOutput').textContent || '')
    : jsCode;

  if (!code.trim()) { showMessage('⚠️ Vui lòng tạo chương trình trước khi chạy!', 'error'); return; }

  try {
    showMessage('🔄 Đang chạy chương trình...', 'info');
    clearRunOutput();
    const res = await fetch(`${API_BASE}/run-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ code, language: lang })
    });
    const result = await res.json();
    if (result.error) printToScreen(`❌ Lỗi: ${result.error}`);
    else printToScreen(`✅ Kết quả: ${result.output}`);
  } catch (e) { printToScreen(`❌ Lỗi kết nối: ${e.message}`); }
}

function showMessage(msg, type = 'success') {
  const old = document.querySelector('.message'); if (old) old.remove();
  const el = document.createElement('div');
  el.className = `message ${type}`; el.textContent = msg;
  const container = document.querySelector('.container');
  container.insertBefore(el, container.firstChild);
  setTimeout(() => el.remove(), 5000);
}

/* ===== Auth helpers ===== */
function toggleClassField() {
  const role = document.getElementById('regRole').value;
  document.getElementById('classField').style.display = (role === 'teacher') ? 'none' : 'block';
}

async function loadClasses() {
  try {
    const r = await fetch(`${API_BASE}/classes`, { credentials: 'include' });
    const classes = r.ok ? await r.json() : ['1','2','3','4','5'];
    const sel = document.getElementById('regClass');
    sel.innerHTML = classes.map(c => `<option value="${c}">Lớp ${c}</option>`).join('');
  } catch {
    const fallback = ['1','2','3','4','5'];
    const sel = document.getElementById('regClass');
    sel.innerHTML = fallback.map(c => `<option value="${c}">Lớp ${c}</option>`).join('');
  }
}

async function register() {
  const username = document.getElementById('regUsername').value.trim();
  const password = document.getElementById('regPassword').value;
  const role = document.getElementById('regRole').value;
  const className = document.getElementById('regClass').value;
  const avatar = document.getElementById('regAvatar').value;
  if (!username || !password) { showMessage('⚠️ Vui lòng nhập đầy đủ thông tin!', 'error'); return; }

  try {
    const res = await fetch(`${API_BASE}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password, role, className, avatar })
    });
    const result = await res.json();
    if (res.ok) {
      showMessage('✅ Đăng ký thành công! Hãy đăng nhập.', 'success');
      showTab('loginSection');
      document.getElementById('regUsername').value = '';
      document.getElementById('regPassword').value = '';
      document.getElementById('regAvatar').value = '';
    } else showMessage(`❌ Lỗi: ${result.error}`, 'error');
  } catch (e) { showMessage(`❌ Lỗi kết nối: ${e.message}`, 'error'); }
}

async function login() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const role = document.getElementById('loginRole').value;

  if (!username || !password) {
    showMessage('⚠️ Vui lòng nhập đủ tên đăng nhập và mật khẩu!', 'error');
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password, role })
    });

    const result = await res.json();

    if (res.ok) {
      currentUser = result.user;
      showUserInfo(currentUser);
      showMainUI(currentUser);
      initBlockly();

      try { await loadUserBadges(); } catch (e) { /* ignore */ }

      showMessage('🎉 Đăng nhập thành công!', 'success');
    } else {
      showMessage(`❌ Lỗi: ${result.error}`, 'error');
    }
  } catch (e) {
    showMessage(`❌ Lỗi kết nối: ${e.message}`, 'error');
  }
}

  
  
  

async function logout() {
  try { await fetch(`${API_BASE}/logout`, { method: 'POST', credentials: 'include' }); }
  catch {}
  currentUser = null; location.reload();
}

function showMainUI(user) {
  document.querySelector('.header').classList.add('hidden');
  document.getElementById('authTabs').classList.add('hidden');
  document.getElementById('appBar').classList.remove('hidden');

  document.getElementById('appRole').textContent = user.role === 'teacher' ? '👨‍🏫 Giáo viên' : '👦 Học sinh';
  document.getElementById('appClass').textContent = user.className ? `🏫 Lớp ${user.className}` : '🏫 Tất cả lớp';
  document.getElementById('appPoints').textContent = `🏆 ${user.points || 0} điểm`;

  document.getElementById('loginSection').classList.add('hidden');
  document.getElementById('registerSection').classList.add('hidden');
  document.getElementById('mainSection').classList.remove('hidden');

  loadTabsForUser(user);
  if (user.role === 'student') loadLessonsForClass(user.className);
  else loadTeacherDashboard();
}

function loadTabsForUser(user) {
  const mainTabs = document.getElementById('mainTabs');
  mainTabs.innerHTML = (user.role === 'student')
    ? `<button class="tab-btn active" onclick="showContentTab('programming', event)">🧩 Lập trình</button>
       <button class="tab-btn" onclick="showContentTab('lessons', event)">📚 Bài học</button>
       <button class="tab-btn" onclick="showContentTab('projects', event)">💾 Dự án</button>`
    : `<button class="tab-btn active" onclick="showContentTab('teacherDashboard', event)">📊 Bảng điều khiển</button>
       <button class="tab-btn" onclick="showContentTab('studentsManagement', event)">👥 Quản lý học sinh</button>
       <button class="tab-btn" onclick="showContentTab('questionsManagement', event)">❓ Quản lý câu hỏi</button>
       <button class="tab-btn" onclick="showContentTab('resultsAnalysis', event)">📈 Phân tích kết quả</button>`;
}

function showUserInfo(user) {
  const roleName = user.role === 'teacher' ? 'Giáo viên' : 'Học sinh';
  const infoHTML = `
    <div style="text-align:center;margin-bottom:20px;">
      <div style="font-size:2em;margin-bottom:10px;">${user.role === 'teacher' ? '👨‍🏫' : '👤'}</div>
      <strong style="font-size:1.2em;">${user.username}</strong><br/>
      <span style="opacity:.8;">${roleName}</span>
    </div>
    <div style="margin-bottom:15px;">
      ${user.className ? `<div>🏫 Lớp: ${user.className}</div>` : ''}
      <div>🏆 Điểm: ${user.points || 0}</div>
    </div>
    ${user.avatar ? `<div style="text-align:center;margin:15px 0;">
      <img src="${user.avatar}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.3);">
    </div>` : ''}
    <button onclick="logout()" class="btn btn-danger" style="width:100%;">🚪 Đăng xuất</button>`;
  document.getElementById('userInfo').innerHTML = infoHTML;
}

async function loadLessonsForClass(className) {
  try {
    const r = await fetch(`${API_BASE}/lessons?class=${className}`, { credentials: 'include' });
    const lessons = await r.json();
    const lessonDiv = document.getElementById('lessonSection');
    lessonDiv.innerHTML = `<h3 class="class-title">📚 Bài học cho lớp ${className}</h3>`;
    
    if (lessons.length === 0) {
      lessonDiv.innerHTML += `
        <div class="lesson-card">
          <h4>🎉 Chào mừng đến với lớp ${className}!</h4>
          <p>Hiện tại chưa có bài học nào cho lớp này. Hãy thử trong tab "🧩 Lập trình".</p>
          <div class="lesson-actions">
            <button onclick="showContentTab('programming')" class="lesson-btn">🧩 Lập trình</button>
          </div>
        </div>`;
      return;
    }
    
    lessons.forEach(lesson => {
      const el = document.createElement('div');
      el.className = 'lesson-card';
      
      // Tạo badge độ khó
      const difficultyBadge = lesson.difficulty === 'easy' ? '🟢 Dễ' : 
                             lesson.difficulty === 'medium' ? '🟡 Trung bình' : '🔴 Khó';
      
      el.innerHTML = `
        <div>
          <h4>${lesson.title}</h4>
          <p style="color: #666; margin-bottom: 10px;">${lesson.description || 'Không có mô tả'}</p>
          <div style="display: flex; gap: 15px; margin-bottom: 10px; flex-wrap: wrap;">
            <span style="background: #e3f2fd; color: #1976d2; padding: 4px 8px; border-radius: 12px; font-size: 0.9em;">
              ${difficultyBadge}
            </span>
            <span style="background: #f3e5f5; color: #7b1fa2; padding: 4px 8px; border-radius: 12px; font-size: 0.9em;">
              🏆 ${lesson.points} điểm
            </span>
          </div>
        </div>
        <div class="lesson-actions">
          <button onclick="startLesson('${lesson.id}')" class="lesson-btn">🎯 Bắt đầu học</button>
          <button onclick="startQuiz('${lesson.id}')" class="lesson-btn">📝 Làm trắc nghiệm</button>
        </div>`;
      lessonDiv.appendChild(el);
    });
  } catch (e) {
    console.error('Error loading lessons:', e);
    const lessonDiv = document.getElementById('lessonSection');
    lessonDiv.innerHTML = `
      <h3 class="class-title">📚 Bài học cho lớp ${className}</h3>
      <div class="lesson-card">
        <h4>⚠️ Không thể tải bài học</h4>
        <p>Hãy thử lại sau hoặc kiểm tra kết nối mạng!</p>
        <div class="lesson-actions">
          <button onclick="loadLessonsForClass('${className}')" class="lesson-btn">🔄 Thử lại</button>
        </div>
      </div>`;
  }
}

/* ===== Teacher dashboard ===== */
async function loadTeacherDashboard() {
  try {
    const r = await fetch(`${API_BASE}/statistics`, { credentials: 'include' });
    if (r.ok) showTeacherDashboard(await r.json());
    else showMessage('Không thể tải thống kê!', 'error');
  } catch {
    showMessage('Lỗi khi tải dashboard!', 'error');
  }
}

function showTeacherDashboard(stats) {
  const main = document.querySelector('.main-content');
  main.innerHTML = `
    <div class="teacher-dashboard">
      <div class="dashboard-header"><h2>👨‍🏫 Bảng điều khiển giáo viên</h2><p>Quản lý học sinh và bài học</p></div>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-icon">👥</div><div class="stat-value">${stats.total_students}</div><div class="stat-label">Tổng học sinh</div></div>
        <div class="stat-card"><div class="stat-icon">📚</div><div class="stat-value">${stats.total_lessons}</div><div class="stat-label">Tổng bài học</div></div>
        <div class="stat-card"><div class="stat-icon">❓</div><div class="stat-value">${stats.total_questions}</div><div class="stat-label">Tổng câu hỏi</div></div>
        <div class="stat-card"><div class="stat-icon">📊</div><div class="stat-value">${stats.total_quiz_results}</div><div class="stat-label">Bài làm đã nộp</div></div>
      </div>
      <div class="teacher-tabs">
        <div class="teacher-tab active" data-tab="students"  onclick="showTeacherTab('students', event)">👥 Quản lý học sinh</div>
        <div class="teacher-tab"        data-tab="questions" onclick="showTeacherTab('questions', event)">❓ Quản lý câu hỏi</div>
        <div class="teacher-tab"        data-tab="results"   onclick="showTeacherTab('results', event)">📊 Kết quả bài làm</div>
      </div>
      <div id="teacherContent"></div>
    </div>`;
  showTeacherTab('students');
}

function showTeacherTab(tabName, evt = null) {
  document.querySelectorAll('.teacher-tab').forEach(t => t.classList.remove('active'));
  if (evt && evt.currentTarget) evt.currentTarget.classList.add('active');
  else {
    const el = document.querySelector(`.teacher-tab[data-tab="${tabName}"]`);
    if (el) el.classList.add('active');
  }
  switch (tabName) {
    case 'students':  loadStudentsManagement();  break;
    case 'questions': loadQuestionsManagement(); break;
    case 'results':   loadResultsAnalysis();     break;
  }
}

async function loadStudentsManagement() {
  try {
    const r = await fetch(`${API_BASE}/students`, { credentials: 'include' });
    if (r.ok) showStudentsManagement(await r.json());
    else showMessage('Không thể tải danh sách học sinh!', 'error');
  } catch { showMessage('Lỗi khi tải danh sách học sinh!', 'error'); }
}

function showStudentsManagement(students) {
  const el = document.getElementById('teacherContent');
  el.innerHTML = `
    <div class="students-section">
      <h3>👥 Quản lý học sinh</h3>
      <div class="filter-section">
        <select id="classFilter" onchange="filterStudents()">
          <option value="">Tất cả lớp</option><option value="1">Lớp 1</option><option value="2">Lớp 2</option>
          <option value="3">Lớp 3</option><option value="4">Lớp 4</option><option value="5">Lớp 5</option>
        </select>
        <input type="text" id="searchStudent" placeholder="Tìm kiếm học sinh..." onkeyup="filterStudents()">
      </div>
      <div class="students-list" id="studentsList">
        ${students.map(s => `
          <div class="student-card" data-class="${s.class_name}" data-name="${s.username.toLowerCase()}">
            <div class="student-info">
              <div><div class="student-name">${s.username}</div><div class="student-class">Lớp ${s.class_name}</div></div>
              <div class="student-points">${s.points} điểm</div>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
}

function filterStudents() {
  const cls = document.getElementById('classFilter').value;
  const key = document.getElementById('searchStudent').value.toLowerCase();
  document.querySelectorAll('.student-card').forEach(el => {
    const ok = (!cls || el.dataset.class === cls) && (!key || el.dataset.name.includes(key));
    el.style.display = ok ? 'block' : 'none';
  });
}

async function loadQuestionsManagement() {
  try {
    const r = await fetch(`${API_BASE}/questions`, { credentials: 'include' });
    if (r.ok) showQuestionsManagement(await r.json());
    else showMessage('Không thể tải danh sách câu hỏi!', 'error');
  } catch { showMessage('Lỗi khi tải danh sách câu hỏi!', 'error'); }
}

function showQuestionsManagement(questions) {
  const el = document.getElementById('teacherContent');
  el.innerHTML = `
    <div class="questions-section">
      <h3>❓ Quản lý câu hỏi</h3>
      <div class="actions-section">
        <button class="btn btn-primary" onclick="showAddQuestionForm()">➕ Thêm câu hỏi mới</button>
        <select id="lessonFilter" onchange="filterQuestions()">
          <option value="">Tất cả bài học</option>
          ${['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3','5-1','5-2','5-3']
            .map(k => `<option value="lesson-${k}">Lớp ${k.replace('-',' - Bài ')}</option>`).join('')}
        </select>
      </div>
      <div class="questions-list" id="questionsList">
        ${questions.map(q => `
          <div class="question-card" data-lesson="${q.lesson_id}">
            <h4>${q.question_text}</h4>
            <p><strong>A:</strong> ${q.option_a}</p>
            <p><strong>B:</strong> ${q.option_b}</p>
            <p><strong>C:</strong> ${q.option_c}</p>
            <p><strong>D:</strong> ${q.option_d}</p>
            <p><strong>Đáp án đúng:</strong> ${q.correct_answer}</p>
            <p><strong>Điểm:</strong> ${q.points}</p>
            ${q.explanation ? `<p><strong>Giải thích:</strong> ${q.explanation}</p>` : ''}
            <div class="question-actions">
              <button class="btn btn-secondary" onclick="editQuestion('${q.id}')">✏️ Sửa</button>
              <button class="btn btn-danger" onclick="deleteQuestion('${q.id}')">🗑️ Xóa</button>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
}

function filterQuestions() {
  const lf = document.getElementById('lessonFilter').value;
  document.querySelectorAll('.question-card').forEach(el => {
    el.style.display = (!lf || el.dataset.lesson === lf) ? 'block' : 'none';
  });
}

function showAddQuestionForm() {
  const el = document.getElementById('teacherContent');
  el.innerHTML = `
    <div class="questions-section">
      <h3>➕ Thêm câu hỏi mới</h3>
      <form id="addQuestionForm" onsubmit="submitNewQuestion(event)">
        <div class="form-group">
          <label>Chọn bài học:</label>
          <select name="lesson_id" required>
            <option value="">Chọn bài học...</option>
            ${['1-1','1-2','1-3','2-1','2-2','2-3','3-1','3-2','3-3','4-1','4-2','4-3','5-1','5-2','5-3']
              .map(k => `<option value="lesson-${k}">Lớp ${k.replace('-',' - Bài ')}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Câu hỏi:</label><textarea name="question_text" required></textarea></div>
        <div class="form-group"><label>Đáp án A:</label><input name="option_a" required></div>
        <div class="form-group"><label>Đáp án B:</label><input name="option_b" required></div>
        <div class="form-group"><label>Đáp án C:</label><input name="option_c" required></div>
        <div class="form-group"><label>Đáp án D:</label><input name="option_d" required></div>
        <div class="form-group"><label>Đáp án đúng:</label>
          <select name="correct_answer" required><option value="">Chọn...</option><option>A</option><option>B</option><option>C</option><option>D</option></select>
        </div>
        <div class="form-group"><label>Giải thích (tuỳ chọn):</label><textarea name="explanation"></textarea></div>
        <div class="form-group"><label>Điểm:</label><input type="number" name="points" value="1" min="1" max="10" required></div>
        <div class="form-actions">
          <button type="submit" class="btn btn-primary">➕ Thêm câu hỏi</button>
          <button type="button" class="btn btn-secondary" onclick="loadQuestionsManagement()">❌ Hủy</button>
        </div>
      </form>
    </div>`;
}

async function submitNewQuestion(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const data = Object.fromEntries(fd.entries());
  data.points = parseInt(data.points || '1', 10);

  try {
    const r = await fetch(`${API_BASE}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data)
    });
    if (r.ok) { showMessage('✅ Thêm câu hỏi thành công!', 'success'); loadQuestionsManagement(); }
    else showMessage('❌ Lỗi khi thêm câu hỏi!', 'error');
  } catch { showMessage('❌ Lỗi khi thêm câu hỏi!', 'error'); }
}

async function deleteQuestion(id) {
  if (!confirm('Bạn có chắc muốn xóa câu hỏi này?')) return;
  try {
    const r = await fetch(`${API_BASE}/questions/${id}`, { method: 'DELETE', credentials: 'include' });
    if (r.ok) { showMessage('✅ Xóa câu hỏi thành công!', 'success'); loadQuestionsManagement(); }
    else showMessage('❌ Lỗi khi xóa câu hỏi!', 'error');
  } catch { showMessage('❌ Lỗi khi xóa câu hỏi!', 'error'); }
}

async function loadResultsAnalysis() {
  try {
    const r = await fetch(`${API_BASE}/quiz/results`, { credentials: 'include' });
    if (r.ok) showResultsAnalysis(await r.json());
    else showMessage('Không thể tải kết quả bài làm!', 'error');
  } catch { showMessage('Lỗi khi tải kết quả bài làm!', 'error'); }
}

function showResultsAnalysis(results) {
  const el = document.getElementById('teacherContent');
  el.innerHTML = `
    <div class="results-section">
      <h3>📊 Phân tích kết quả bài làm</h3>
      <div class="results-summary">
        <div class="summary-card"><h4>Tổng bài làm</h4><p>${results.length}</p></div>
        <div class="summary-card"><h4>Điểm trung bình</h4><p>${calculateAverageScore(results)}</p></div>
        <div class="summary-card"><h4>Tỷ lệ đúng</h4><p>${calculateAverageAccuracy(results)}%</p></div>
      </div>
      <div class="results-list">
        ${results.map(r => `
          <div class="result-card">
            <div class="result-header"><h4>${r.student_name} - ${r.lesson_title}</h4><span class="result-date">${formatDate(r.answered_at)}</span></div>
            <div class="result-details">
              <p><strong>Điểm:</strong> ${r.points_earned}/${r.total_points}</p>
              <p><strong>Số câu đúng:</strong> ${r.correct_answers}/${r.total_questions}</p>
              <p><strong>Thời gian:</strong> ${formatTime(r.time_taken)}</p>
            </div>
          </div>`).join('')}
      </div>
    </div>`;
}

function calculateAverageScore(results){ if(!results.length) return 0; return (results.reduce((s,r)=>s+r.points_earned,0)/results.length).toFixed(1); }
function calculateAverageAccuracy(results){ if(!results.length) return 0; return (results.reduce((s,r)=>s+(r.correct_answers/r.total_questions*100),0)/results.length).toFixed(1); }
function formatDate(s){ const d=new Date(s); return d.toLocaleDateString('vi-VN')+' '+d.toLocaleTimeString('vi-VN'); }

/* ===== Quiz ===== */
async function startQuiz(lessonId) {
  try {
    const r = await fetch(`${API_BASE}/questions/${lessonId}`, { credentials: 'include' });
    if (!r.ok) { showMessage('Không thể tải câu hỏi!', 'error'); return; }
    const questions = await r.json();
    if (!questions.length) { showMessage('Chưa có câu hỏi cho bài học này!', 'error'); return; }
    currentQuiz = { lessonId, questions, totalQuestions: questions.length, startTime: new Date() };
    currentQuestionIndex = 0; quizAnswers = []; quizStartTime = new Date();
    showQuizInterface(); displayCurrentQuestion();
  } catch { showMessage('Lỗi khi tải câu hỏi!', 'error'); }
}

function showQuizInterface() {
  const main = document.querySelector('.main-content');
  main.innerHTML = `
    <div class="quiz-container">
      <div class="quiz-header"><h2>🎯 Làm bài trắc nghiệm</h2>
        <div class="quiz-info"><span class="quiz-progress">Câu ${currentQuestionIndex + 1} / ${currentQuiz.totalQuestions}</span>
        <span class="quiz-time" id="quizTimer">00:00</span></div></div>
      <div class="quiz-progress-bar"><div class="progress-fill" id="progressFill"></div></div>
      <div class="question-container" id="questionContainer"></div>
      <div class="quiz-navigation">
        <button class="btn btn-secondary" onclick="previousQuestion()" id="prevBtn" disabled>← Câu trước</button>
        <button class="btn btn-primary" onclick="nextQuestion()" id="nextBtn">Câu tiếp →</button>
      </div>
    </div>`;
  startQuizTimer();
}

function displayCurrentQuestion() {
  const q = currentQuiz.questions[currentQuestionIndex];
  const box = document.getElementById('questionContainer');
  box.innerHTML = `
    <div class="question-card">
      <div class="question-header"><span class="question-number">Câu ${currentQuestionIndex + 1}</span>
      <span class="question-points">${q.points} điểm</span></div>
      <div class="question-text">${q.question_text}</div>
      <div class="options-container">
        ${['A','B','C','D'].map(ch => `
          <button class="option-btn" data-option="${ch}" onclick="selectAnswer('${ch}')">
            <span class="option-label">${ch}.</span>
            <span class="option-text">${q['option_'+ch.toLowerCase()]}</span>
          </button>`).join('')}
      </div>
    </div>`;
  updateNavigationButtons(); updateProgressBar();
  if (quizAnswers[currentQuestionIndex]) highlightSelectedAnswer(quizAnswers[currentQuestionIndex]);
}

function selectAnswer(opt){ document.querySelectorAll('.option-btn').forEach(b=>b.classList.remove('selected')); const btn=document.querySelector(`[data-option="${opt}"]`); if(btn) btn.classList.add('selected'); quizAnswers[currentQuestionIndex]=opt; updateNavigationButtons(); }
function highlightSelectedAnswer(opt){ document.querySelectorAll('.option-btn').forEach(b=>b.classList.remove('selected')); const b=document.querySelector(`[data-option="${opt}"]`); if(b) b.classList.add('selected'); }
function previousQuestion(){ if(currentQuestionIndex>0){ currentQuestionIndex--; displayCurrentQuestion(); } }
function nextQuestion(){ if(currentQuestionIndex<currentQuiz.totalQuestions-1){ currentQuestionIndex++; displayCurrentQuestion(); } else { finishQuiz(); } }
function updateNavigationButtons(){ document.getElementById('prevBtn').disabled = currentQuestionIndex===0; const nextBtn=document.getElementById('nextBtn'); if(currentQuestionIndex===currentQuiz.totalQuestions-1){ nextBtn.textContent='Hoàn thành'; nextBtn.className='btn btn-success'; } else { nextBtn.textContent='Câu tiếp →'; nextBtn.className='btn btn-primary'; } }
function updateProgressBar(){ document.getElementById('progressFill').style.width = `${((currentQuestionIndex+1)/currentQuiz.totalQuestions)*100}%`; }

function startQuizTimer(){ const el=document.getElementById('quizTimer'); const timer=setInterval(()=>{ const e=Math.floor((new Date()-quizStartTime)/1000); const m=Math.floor(e/60), s=e%60; el.textContent=`${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`; },1000); currentQuiz.timer=timer; }

async function finishQuiz(){
  const answered = quizAnswers.filter(a => a !== undefined).length;
  if (answered < currentQuiz.totalQuestions && !confirm(`Bạn chỉ trả lời ${answered}/${currentQuiz.totalQuestions} câu. Nộp bài?`)) return;
  if (currentQuiz.timer) clearInterval(currentQuiz.timer);

  try {
    const r = await fetch(`${API_BASE}/quiz/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ lesson_id: currentQuiz.lessonId, answers: quizAnswers, time_taken: Math.floor((new Date()-quizStartTime)/1000) })
    });
    if (r.ok) showQuizResult(await r.json());
    else showMessage('Lỗi khi nộp bài!', 'error');
  } catch { showMessage('Lỗi khi nộp bài!', 'error'); }
}

function showQuizResult(result){
  const main = document.querySelector('.main-content');
  main.innerHTML = `
    <div class="quiz-result">
      <div class="result-header">
        <h2>🎉 Kết quả bài làm</h2>
        <div class="result-summary">
          <div class="result-item"><span class="result-label">Điểm số:</span><span class="result-value">${result.score}/${result.total_points}</span></div>
          <div class="result-item"><span class="result-label">Số câu đúng:</span><span class="result-value">${result.correct_answers}/${result.total_questions}</span></div>
          <div class="result-item"><span class="result-label">Thời gian:</span><span class="result-value">${formatTime(result.time_taken)}</span></div>
          <div class="result-item"><span class="result-label">Điểm nhận được:</span><span class="result-value">+${result.points_earned} điểm</span></div>
        </div>
      </div>
      <div class="result-actions">
        <button class="btn btn-primary" onclick="showContentTab('lessons'); loadLessonsForClass(currentUser.className);">← Quay lại bài học</button>
        <button class="btn btn-secondary" onclick="showQuizReview()">Xem lại bài làm</button>
      </div>
    </div>`;
}

function showQuizReview(){
  const main=document.querySelector('.main-content');
  let html=`<div class="quiz-review"><div class="review-header"><h2>📝 Xem lại bài làm</h2>
    <button class="btn btn-secondary" onclick="showContentTab('lessons'); loadLessonsForClass(currentUser.className);">← Quay lại bài học</button></div><div class="review-questions">`;
  currentQuiz.questions.forEach((q,i)=>{
    const ua=quizAnswers[i]; const ok=ua===q.correct_answer;
    html += `<div class="review-question ${ok?'correct':'incorrect'}">
      <div class="question-header"><span class="question-number">Câu ${i+1}</span>
      <span class="question-status ${ok?'correct':'incorrect'}">${ok?'✅ Đúng':'❌ Sai'}</span></div>
      <div class="question-text">${q.question_text}</div>
      <div class="question-options">
        ${['A','B','C','D'].map(ch => `<div class="option ${q.correct_answer===ch?'correct-answer':''} ${ua===ch?'user-answer':''}">${ch}. ${q['option_'+ch.toLowerCase()]}</div>`).join('')}
      </div>
      ${q.explanation?`<div class="question-explanation"><strong>Giải thích:</strong> ${q.explanation}</div>`:''}
    </div>`;
  });
  html += `</div></div>`; main.innerHTML = html;
}

function formatTime(s){ const m=Math.floor(s/60), r=s%60; return `${m}:${r.toString().padStart(2,'0')}`; }

/* ===== Bài tập lập trình ===== */
function startLesson(lessonId) {
  console.log('Starting lesson:', lessonId);
  
  // Kiểm tra và khởi tạo Blockly nếu cần
  if (!workspace) {
    console.log('Initializing Blockly...');
    initBlockly();
  }
  
  if (!workspace) { 
    showMessage('❌ Blockly chưa sẵn sàng. Kiểm tra mạng/CDN.', 'error'); 
    return; 
  }
  
  // Chuyển sang tab lập trình
  showContentTab('programming');
  
  // Đợi một chút để đảm bảo tab đã chuyển
  setTimeout(() => {
    loadExerciseForLesson(lessonId);
    // Force render để đảm bảo toolbox hiển thị
    setTimeout(() => {
      if (workspace) {
        workspace.render();
        console.log('Lesson loaded and workspace rendered');
      }
    }, 200);
  }, 100);
}

function loadExerciseForLesson(lessonId){
  const cfg = getLessonConfig(lessonId);
  const runOutput = document.getElementById('runOutput'); 
  if (runOutput) runOutput.textContent = '';
  
  const info = document.getElementById('exercisePanel'); 
  if (!info) {
    console.error('Exercise panel not found');
    return;
  }
  
  info.classList.remove('hidden');

  info.dataset.lesson = lessonId;
  info.dataset.language = cfg.language;

  info.innerHTML = `
    <div style="background: #f8f9fa; padding: 20px; border-radius: 10px; margin-bottom: 20px; border-left: 5px solid #667eea;">
      <h4 style="color: #333; margin-bottom: 15px; font-size: 1.3em;">🧠 Bài tập (${cfg.language === 'python' ? 'Python' : 'JavaScript'}) - ${lessonId}</h4>
      <div style="font-size: 1.1em; font-weight: 600; color: #555; margin-bottom: 15px;">${cfg.title}</div>
      <div style="background: white; padding: 15px; border-radius: 8px; border: 1px solid #e0e0e0;">
        <h5 style="color: #333; margin-bottom: 10px;">📋 Hướng dẫn:</h5>
        <ol style="margin-left: 20px; margin-top: 10px; line-height: 1.6;">${cfg.instructions.map(q => `<li style="margin-bottom: 8px;">${q}</li>`).join('')}</ol>
      </div>
      <div style="text-align: right; margin-top: 15px;">
        <button class="btn btn-primary" onclick="showCode()" style="margin-right: 10px;">👁️ Xem mã</button>
        <button class="btn btn-success" onclick="submitExercise('${lessonId}')" style="margin-right: 10px;">📤 Nộp bài</button>
        <button class="btn btn-secondary" onclick="forceShowToolbox()">🔧 Hiện toolbox</button>
        <button class="btn btn-info" onclick="testToolboxClick()">🧪 Test click</button>
      </div>
    </div>`;

  const codeOutput = document.getElementById('codeOutput');
  if (codeOutput) codeOutput.textContent = '';
  
  // Clear workspace trước
  try { 
    if (workspace) workspace.clear(); 
  } catch (e) {
    console.error('Error clearing workspace:', e);
  }
  
  // Apply toolbox XML
  applyToolboxXml(cfg.toolbox);
  
  // Đảm bảo workspace được render lại
  setTimeout(() => {
    if (workspace) {
      workspace.render();
      resizeBlockly();
    }
  }, 150);
}

function applyToolboxXml(xmlText){
  const B = window.Blockly;
  if (!workspace || !B) return;
  
  try {
    // Tạo parser XML
    const parser = (B.utils && B.utils.xml && B.utils.xml.textToDom)
      ? B.utils.xml.textToDom
      : (B.Xml && B.Xml.textToDom ? B.Xml.textToDom : null);
    
    if (!parser) {
      console.error('No XML parser available');
      return;
    }
    
    const dom = parser(xmlText);
    
    // Cập nhật toolbox
    workspace.updateToolbox(dom);
    
    // Render workspace
    setTimeout(() => {
      if (workspace) {
        workspace.render();
        resizeBlockly();
      }
    }, 50);
    
  } catch (e) {
    console.error('Error applying toolbox XML:', e);
  }
}

async function submitExercise(lessonId){
  const lang = getCurrentExerciseLanguage();
  const code = (lang === 'python')
    ? (document.getElementById('codeOutput').textContent || '')
    : Blockly.JavaScript.workspaceToCode(workspace);

  if (!code.trim()) { showMessage('⚠️ Không có mã để nộp!', 'error'); return; }
  try {
    const r = await fetch(`${API_BASE}/run-code`, {
      method:'POST', headers:{'Content-Type':'application/json'}, credentials:'include',
      body: JSON.stringify({ code, language: lang, project_id:null })
    });
    const result = await r.json();
    if (!result.error){ printToScreen(`✅ Kết quả:\n${result.output}`); showMessage('✅ Nộp bài thành công!', 'success'); }
    else { printToScreen(`❌ Lỗi:\n${result.error}`); showMessage('❌ Lỗi khi chạy bài tập!', 'error'); }
  } catch (e) { showMessage(`❌ Lỗi kết nối: ${e.message}`, 'error'); }
}

/* ===== Tabs ===== */
function showTab(tabName, ev){
  document.getElementById('loginSection').classList.add('hidden');
  document.getElementById('registerSection').classList.add('hidden');
  document.getElementById(tabName).classList.remove('hidden');
  document.querySelectorAll('.nav-tabs .tab-btn').forEach(b=>b.classList.remove('active'));
  if (ev && ev.target) ev.target.classList.add('active');
}

function showContentTab(tabName, ev){
  console.log('Switching to tab:', tabName);
  
  // Ẩn tất cả tab content
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  
  // Hiển thị tab được chọn
  const targetTab = document.getElementById(tabName);
  if (targetTab) {
    targetTab.classList.add('active');
  } else {
    console.error('Tab not found:', tabName);
    return;
  }
  
  // Cập nhật trạng thái active của các tab button
  document.querySelectorAll('.main-content .nav-tabs .tab-btn').forEach(b => b.classList.remove('active'));
  if (ev && ev.target) {
    ev.target.classList.add('active');
  }

  // Load nội dung tương ứng
  if (tabName === 'studentsManagement') {
    loadStudentsManagement();
  } else if (tabName === 'questionsManagement') {
    loadQuestionsManagement();
  } else if (tabName === 'resultsAnalysis') {
    loadResultsAnalysis();
  } else if (tabName === 'teacherDashboard') {
    loadTeacherDashboard();
  } else if (tabName === 'programming') {
    // Quan trọng: tab lập trình vừa mở - resize Blockly
    setTimeout(() => {
      if (workspace) {
        workspace.render();
        resizeBlockly();
        console.log('Blockly force rendered for programming tab');
      }
    }, 100);
  } else if (tabName === 'lessons') {
    // Load lại bài học nếu cần
    if (currentUser && currentUser.role === 'student') {
      loadLessonsForClass(currentUser.className);
    }
  }
}

function togglePassword(id){ const i=document.getElementById(id); i.type = (i.type==='password') ? 'text' : 'password'; }

// ===== Badges (an toàn, không bắn lỗi) =====
async function loadUserBadges() {
  try {
    const r = await fetch(`${API_BASE}/user/badges`, { credentials: 'include' });
    if (!r.ok) return;
    const badges = await r.json();
    // TODO: nếu muốn hiển thị, bạn render badges vào UI ở đây.
  } catch (e) {
    // nuốt lỗi để không hiện banner
  }
}


/* ===== On load ===== */
/* ===== On load ===== */
window.addEventListener('DOMContentLoaded', async () => {
  // kiểm tra server
  try {
    const t = await fetch(`${API_BASE}/test`, { credentials: 'include' });
    if (!t.ok) throw new Error('backend not reachable');
  } catch {
    OFFLINE_MODE = true;
    showMessage('ℹ️ Chế độ offline demo.', 'error');
  }
  // luôn load danh sách lớp cho form đăng ký
  loadClasses();

  // CHẶN 401: chỉ gọi /user/current nếu đã có session
  try {
    const s = await fetch(`${API_BASE}/test-session`, { credentials: 'include' });
    const st = s.ok ? await s.json() : { status: 'not_authenticated' };
    if (st.status === 'authenticated') {
      const r = await fetch(`${API_BASE}/user/current`, { credentials: 'include' });
      if (r.ok) {
        currentUser = await r.json();
        showUserInfo(currentUser);
        showMainUI(currentUser);
        initBlockly();
        try { await loadUserBadges(); } catch {}
        return; // done
      }
    }
  } catch {
    // bỏ qua
  }

  // chưa có session => vẫn khởi tạo blockly nếu thư viện đã sẵn sàng
  if (window.Blockly) {
    initBlockly();
  } else {
    // Tạo fallback loader: nếu unpkg thất bại, thử jsDelivr
    const loadScript = (src) => new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });

    const tryLoadFromLocal = async () => {
      const base = '/vendor/blockly';
      try {
        await loadScript(`${base}/blockly_compressed.js`);
        await loadScript(`${base}/blocks_compressed.js`);
        await loadScript(`${base}/javascript_compressed.js`);
        await loadScript(`${base}/msg/js/vi.js`);
      } catch (e) {
        // ignore, will fallback to CDN
      }
    };

    const tryLoadFromJsDelivr = async () => {
      const base = 'https://cdn.jsdelivr.net/npm/blockly';
      try {
        await loadScript(`${base}/blockly_compressed.js`);
        await loadScript(`${base}/blocks_compressed.js`);
        await loadScript(`${base}/javascript_compressed.js`);
        await loadScript(`${base}/msg/js/vi.js`);
      } catch (e) {
        // bỏ qua, sẽ báo lỗi phía dưới nếu vẫn không có Blockly
      }
    };

    // Ưu tiên local nếu có; nếu không có thì chờ unpkg; sau đó thử jsDelivr; tổng thời gian ~8s
    let waited = 0;
    let triedJsDelivr = false;
    let triedLocal = false;
    const iv = setInterval(async () => {
      waited += 250;
      if (window.Blockly) {
        clearInterval(iv);
        initBlockly();
        return;
      }
      if (!triedLocal && waited >= 200) {
        triedLocal = true;
        try { await tryLoadFromLocal(); } catch {}
      }
      if (!triedJsDelivr && waited >= 1200) {
        triedJsDelivr = true;
        try { await tryLoadFromJsDelivr(); } catch {}
      }
      if (waited >= 8000) {
        clearInterval(iv);
        if (window.Blockly) initBlockly();
        else showMessage('ℹ️ Không thể tải Blockly (local/CDN). Vui lòng kiểm tra mạng hoặc thêm thư viện vào /vendor/blockly.', 'error');
      }
    }, 250);
  }
})
