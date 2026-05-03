import { initializeApp } from "https://www.gstatic.com/firebasejs/12.12.1/firebase-app.js";
import {
  getDatabase, ref, push, update, remove, onValue, query, orderByChild
} from "https://www.gstatic.com/firebasejs/12.12.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAQ5RiiFDmioKXkFIzGjG7jbhoZywTxO94",
  authDomain: "todolist2-back-end.firebaseapp.com",
  projectId: "todolist2-back-end",
  storageBucket: "todolist2-back-end.firebasestorage.app",
  messagingSenderId: "591610506055",
  appId: "1:591610506055:web:41a32ec7cf4a22b3f47a62",
  databaseURL: "https://todolist2-back-end-default-rtdb.firebaseio.com/"
};

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);
const todosRef = ref(db, 'todos');

let todos  = [];
let filter = 'all';

const input      = document.getElementById('todo-input');
const addBtn     = document.getElementById('add-btn');
const list       = document.getElementById('todo-list');
const statsEl    = document.getElementById('stats');
const clearBtn   = document.getElementById('clear-btn');
const filterBtns = document.querySelectorAll('.filter-btn');

// Realtime Database 실시간 구독
onValue(query(todosRef, orderByChild('createdAt')),
  snapshot => {
    todos = [];
    snapshot.forEach(child => {
      todos.push({ id: child.key, ...child.val() });
    });
    render();
  },
  err => {
    list.innerHTML = `<p class="empty" style="color:#c62828;">Firebase 연결 오류: ${err.message}</p>`;
    console.error(err);
  }
);

function filtered() {
  if (filter === 'active') return todos.filter(t => !t.done);
  if (filter === 'done')   return todos.filter(t => t.done);
  return todos;
}

function render() {
  const items = filtered();
  const total = todos.length;
  const done  = todos.filter(t => t.done).length;
  statsEl.textContent = `총 ${total}개 · 완료 ${done}개 · 미완료 ${total - done}개`;

  list.innerHTML = '';

  if (items.length === 0) {
    list.innerHTML = '<p class="empty">할일이 없습니다 🎉</p>';
    return;
  }

  items.forEach(todo => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.done ? ' done' : '');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = todo.done;
    cb.addEventListener('change', () => {
      update(ref(db, `todos/${todo.id}`), { done: cb.checked });
    });

    const span = document.createElement('span');
    span.className = 'todo-text';
    span.textContent = todo.text;

    const actions = document.createElement('div');
    actions.className = 'actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn-edit';
    editBtn.textContent = '수정';
    editBtn.addEventListener('click', () => startEdit(todo, span, editBtn));

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-delete';
    delBtn.textContent = '삭제';
    delBtn.addEventListener('click', () => remove(ref(db, `todos/${todo.id}`)));

    actions.append(editBtn, delBtn);
    li.append(cb, span, actions);
    list.appendChild(li);
  });
}

function startEdit(todo, span, editBtn) {
  const editInput = document.createElement('input');
  editInput.className = 'edit-input';
  editInput.value = todo.text;

  const saveBtn = document.createElement('button');
  saveBtn.className = 'btn-save';
  saveBtn.textContent = '저장';

  span.replaceWith(editInput);
  editBtn.replaceWith(saveBtn);
  editInput.focus();

  function commitEdit() {
    const val = editInput.value.trim();
    if (val && val !== todo.text) {
      update(ref(db, `todos/${todo.id}`), { text: val });
    } else {
      render();
    }
  }

  saveBtn.addEventListener('click', commitEdit);
  editInput.addEventListener('keydown', e => {
    if (e.key === 'Enter')  commitEdit();
    if (e.key === 'Escape') render();
  });
}

addBtn.addEventListener('click', addTodo);
input.addEventListener('keydown', e => { if (e.key === 'Enter') addTodo(); });

async function addTodo() {
  const text = input.value.trim();
  if (!text) return;
  addBtn.disabled = true;
  try {
    input.value = '';
    await push(todosRef, { text, done: false, createdAt: Date.now() });
  } catch (err) {
    input.value = text;
    alert(`추가 실패: ${err.message}`);
    console.error(err);
  } finally {
    addBtn.disabled = false;
    input.focus();
  }
}

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filter = btn.dataset.filter;
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    render();
  });
});

clearBtn.addEventListener('click', async () => {
  const updates = {};
  todos.filter(t => t.done).forEach(t => { updates[`todos/${t.id}`] = null; });
  if (Object.keys(updates).length > 0) {
    await update(ref(db), updates);
  }
});
