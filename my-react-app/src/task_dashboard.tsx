import React, { createContext, useContext, useState, useMemo, ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Link, Outlet } from 'react-router-dom';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// ==========================================
// 1. 型定義 (要件1)
// ==========================================
export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export type FilterType = 'all' | 'active' | 'completed';

interface TaskStore {
  tasks: Task[];
  addTask: (title: string) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
}

// ==========================================
// 2. Zustand ストア (要件2)
// ==========================================
export const useTaskStore = create<TaskStore>()(
  persist(
    (set) => ({
      tasks: [],
      addTask: (title: string) =>
        set((state) => ({
          tasks: [
            ...state.tasks,
            {
              id: crypto.randomUUID(),
              title,
              completed: false,
              createdAt: new Date().toISOString(),
            },
          ],
        })),
      deleteTask: (id: string) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
        })),
      toggleTask: (id: string) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id ? { ...task, completed: !task.completed } : task
          ),
        })),
    }),
    {
      name: 'task-dashboard-storage',
    }
  )
);

// ==========================================
// 3. ThemeContext (要件3)
// ==========================================
interface ThemeContextType {
  theme: 'light' | 'dark';
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const toggle = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// ==========================================
// 4. カスタムフック (要件7)
// ==========================================
export function useFilteredTasks(tasks: Task[], filter: FilterType): Task[] {
  return useMemo(() => {
    switch (filter) {
      case 'active':
        return tasks.filter((task) => !task.completed);
      case 'completed':
        return tasks.filter((task) => task.completed);
      case 'all':
      default:
        return tasks;
    }
  }, [tasks, filter]);
}

// ==========================================
// 5. 子コンポーネント群 (要件8: 3つ以上の分割 & 型安全Props)
// ==========================================

// 子コンポーネント①: Header
function Header() {
  const { theme, toggle } = useTheme();

  return (
    <header
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '1rem',
        borderBottom: '1px solid #ccc',
      }}
    >
      <nav style={{ display: 'flex', gap: '1rem' }}>
        <Link to="/">ダッシュボード</Link>
        <Link to="/tasks">タスク一覧</Link>
      </nav>
      <button onClick={toggle}>
        現在のテーマ: {theme === 'light' ? '☀️ Light' : '🌙 Dark'}
      </button>
    </header>
  );
}

// 子コンポーネント②: Layout
function Layout() {
  const { theme } = useTheme();

  const containerStyle: React.CSSProperties = {
    minHeight: '100vh',
    backgroundColor: theme === 'light' ? '#ffffff' : '#1a202c',
    color: theme === 'light' ? '#1a202c' : '#f7fafc',
    transition: 'all 0.2s',
  };

  return (
    <div style={containerStyle}>
      <Header />
      <main style={{ padding: '1.5rem', maxWidth: '800px', margin: '0 auto' }}>
        <Outlet />
      </main>
    </div>
  );
}

// 子コンポーネント③: StatCard（統計カード）
interface StatCardProps {
  label: string;
  count: number;
}

function StatCard({ label, count }: StatCardProps) {
  return (
    <div
      style={{
        border: '1px solid #ccc',
        borderRadius: '8px',
        padding: '1rem',
        flex: 1,
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>{label}</div>
      <div style={{ fontSize: '2rem', fontWeight: 'bold', marginTop: '0.5rem' }}>
        {count}
      </div>
    </div>
  );
}

// 子コンポーネント④: TaskForm（追加フォーム）
interface TaskFormProps {
  onAdd: (title: string) => void;
}

function TaskForm({ onAdd }: TaskFormProps) {
  const [title, setTitle] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setTitle('');
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="新しいタスクを入力..."
        style={{ flex: 1, padding: '0.5rem' }}
      />
      <button type="submit" style={{ padding: '0.5rem 1rem' }}>
        追加
      </button>
    </form>
  );
}

// 子コンポーネント⑤: TaskItem（個別タスク行）
interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

function TaskItem({ task, onToggle, onDelete }: TaskItemProps) {
  return (
    <li
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0.75rem',
        borderBottom: '1px solid #eee',
      }}
    >
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => onToggle(task.id)}
        />
        <span style={{ textDecoration: task.completed ? 'line-through' : 'none' }}>
          {task.title}
        </span>
      </label>
      <button onClick={() => onDelete(task.id)} style={{ color: 'red' }}>
        削除
      </button>
    </li>
  );
}

// ==========================================
// 6. ページコンポーネント (要件5, 6)
// ==========================================

// ダッシュボードページ
export function DashboardPage() {
  const tasks = useTaskStore((state) => state.tasks);

  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const activeCount = totalCount - completedCount;

  return (
    <div>
      <h2>ダッシュボード</h2>
      <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
        <StatCard label="総タスク数" count={totalCount} />
        <StatCard label="完了済み" count={completedCount} />
        <StatCard label="未完了" count={activeCount} />
      </div>
    </div>
  );
}

// タスク一覧ページ
export function TaskListPage() {
  const { tasks, addTask, deleteTask, toggleTask } = useTaskStore();
  const [filter, setFilter] = useState<FilterType>('all');

  const filteredTasks = useFilteredTasks(tasks, filter);

  return (
    <div>
      <h2>タスク一覧</h2>
      <TaskForm onAdd={addTask} />

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
        <button onClick={() => setFilter('all')} disabled={filter === 'all'}>
          すべて
        </button>
        <button onClick={() => setFilter('active')} disabled={filter === 'active'}>
          未完了
        </button>
        <button onClick={() => setFilter('completed')} disabled={filter === 'completed'}>
          完了済み
        </button>
      </div>

      {filteredTasks.length === 0 ? (
        <p>該当するタスクはありません。</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {filteredTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={toggleTask}
              onDelete={deleteTask}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

// ==========================================
// 7. ルーティングと全体統合 (要件4)
// ==========================================
export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="tasks" element={<TaskListPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
