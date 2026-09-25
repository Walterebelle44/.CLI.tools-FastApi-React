import { useEffect, useState } from 'react';
import { api, type Item } from './api';
import './App.css';

function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [newItem, setNewItem] = useState('');
  const [apiStatus, setApiStatus] = useState<'checking' | 'ok' | 'error'>('checking');

  useEffect(() => {
    api
      .health()
      .then(() => setApiStatus('ok'))
      .catch(() => setApiStatus('error'));

    api.listItems().then(setItems).catch(() => setApiStatus('error'));
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    const created = await api.createItem(trimmed);
    setItems((prev) => [...prev, created]);
    setNewItem('');
  }

  async function handleToggle(item: Item) {
    const updated = await api.toggleItem(item.id, !item.done);
    setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
  }

  async function handleDelete(id: number) {
    await api.deleteItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  return (
    <div className="app">
      <h1>{{APP_NAME}}</h1>
      <p className="api-status">
        API :{' '}
        {apiStatus === 'checking' && 'vérification…'}
        {apiStatus === 'ok' && <span className="ok">connectée ✓</span>}
        {apiStatus === 'error' && (
          <span className="error">
            injoignable — vérifie que le backend tourne sur http://localhost:8000
          </span>
        )}
      </p>

      <form onSubmit={handleAdd} className="add-form">
        <input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Nouvel élément…"
        />
        <button type="submit">Ajouter</button>
      </form>

      <ul className="item-list">
        {items.map((item) => (
          <li key={item.id} className={item.done ? 'done' : ''}>
            <label>
              <input type="checkbox" checked={item.done} onChange={() => handleToggle(item)} />
              {item.name}
            </label>
            <button onClick={() => handleDelete(item.id)} aria-label="Supprimer">
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
