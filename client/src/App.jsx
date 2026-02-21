import { useEffect, useMemo, useState } from 'react'
import { FiBarChart2, FiBox, FiUsers, FiFileText, FiCreditCard, FiSun, FiMoon } from 'react-icons/fi'

const API_BASE = 'http://192.168.1.103:3001'

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let message = await res.text()
    try { message = JSON.parse(message).message || message } catch {}
    throw new Error(message || res.statusText)
  }
  return res.json()
}

const tabs = [
  { key: 'dashboard', label: 'Dashboard', icon: <FiBarChart2 /> },
  { key: 'products', label: 'Productos', icon: <FiBox /> },
  { key: 'customers', label: 'Clientes', icon: <FiUsers /> },
  { key: 'invoices', label: 'Facturas', icon: <FiFileText /> },
  { key: 'payables', label: 'Cuentas', icon: <FiCreditCard /> },
]

function Stat({ label, value, accent }) {
  return (
    <div className="card" style={{ minWidth: 160 }}>
      <p style={{ margin: 0, color: 'var(--muted)' }}>{label}</p>
      <h2 style={{ margin: 0, color: accent || 'inherit' }}>{value}</h2>
    </div>
  )
}

function Section({ title, action, children }) {
  return (
    <div className="card" style={{ marginTop: 18 }}>
      <div className="header">
        <div>
          <h2>{title}</h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>{action?.hint}</p>
        </div>
        {action?.node}
      </div>
      <div className="divider" />
      {children}
    </div>
  )
}

function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@example.com')
  const [password, setPassword] = useState('admin123')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api('/login', { method: 'POST', body: { email, password } })
      onLogin(data.token)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card" style={{ maxWidth: 420, margin: '40px auto' }}>
      <h2>Iniciar sesión</h2>
      <p style={{ marginTop: -6, color: '#94a3b8' }}>Accede con tu usuario admin</p>
      {error && <div className="alert" style={{ marginBottom: 12 }}>{error}</div>}
      <form onSubmit={submit} className="grid" style={{ gridTemplateColumns: '1fr' }}>
        <label>
          <span>Email</span>
          <input value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          <span>Contraseña</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <button type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
      </form>
    </div>
  )
}

function ProductForm({ onCreated }) {
  const [form, setForm] = useState({ name: '', sku: '', stock: 0, reorderThreshold: 5, cost: 0, price: 0 })
  const [loading, setLoading] = useState(false)
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    await onCreated(form)
    setForm({ name: '', sku: '', stock: 0, reorderThreshold: 5, cost: 0, price: 0 })
    setLoading(false)
  }
  return (
    <form onSubmit={submit} className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
      <label><span>Nombre</span><input value={form.name} onChange={(e) => change('name', e.target.value)} required /></label>
      <label><span>SKU</span><input value={form.sku} onChange={(e) => change('sku', e.target.value)} required /></label>
      <label><span>Stock</span><input type="number" value={form.stock} onChange={(e) => change('stock', Number(e.target.value))} /></label>
      <label><span>Umbral alerta</span><input type="number" value={form.reorderThreshold} onChange={(e) => change('reorderThreshold', Number(e.target.value))} /></label>
      <label><span>Costo</span><input type="number" step="0.01" value={form.cost} onChange={(e) => change('cost', Number(e.target.value))} required /></label>
      <label><span>Precio</span><input type="number" step="0.01" value={form.price} onChange={(e) => change('price', Number(e.target.value))} required /></label>
      <div style={{ gridColumn: '1 / -1' }}>
        <button type="submit" disabled={loading}>{loading ? 'Creando...' : 'Crear producto'}</button>
      </div>
    </form>
  )
}

function CustomerForm({ onCreated }) {
  const [form, setForm] = useState({ name: '', type: 'CASH', creditLimit: 0, contactInfo: '' })
  const [loading, setLoading] = useState(false)
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    await onCreated(form)
    setForm({ name: '', type: 'CASH', creditLimit: 0, contactInfo: '' })
    setLoading(false)
  }
  return (
    <form onSubmit={submit} className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
      <label><span>Nombre</span><input value={form.name} onChange={(e) => change('name', e.target.value)} required /></label>
      <label><span>Tipo</span>
        <select value={form.type} onChange={(e) => change('type', e.target.value)}>
          <option value="CASH">Contado</option>
          <option value="CREDIT">Crédito</option>
        </select>
      </label>
      {form.type === 'CREDIT' && (
        <label><span>Límite crédito</span><input type="number" step="0.01" value={form.creditLimit} onChange={(e) => change('creditLimit', Number(e.target.value))} /></label>
      )}
      <label style={{ gridColumn: '1 / -1' }}><span>Contacto</span><textarea rows={2} value={form.contactInfo} onChange={(e) => change('contactInfo', e.target.value)} /></label>
      <div style={{ gridColumn: '1 / -1' }}>
        <button type="submit" disabled={loading}>{loading ? 'Creando...' : 'Crear cliente'}</button>
      </div>
    </form>
  )
}

function ChartCard({ title, value, max = 100, color }) {
  const pct = Math.min(100, Math.round((value / max) * 100 || 0))
  return (
    <div className="chart-card">
      <div className="header" style={{ marginBottom: 6 }}>
        <h3 style={{ margin: 0 }}>{title}</h3>
        <span className="badge" style={{ background: 'rgba(34,211,238,0.12)' }}>{pct}%</span>
      </div>
      <div className="bar"><div style={{ width: `${pct}%`, background: color || 'linear-gradient(90deg,#22d3ee,#a855f7)' }} /></div>
    </div>
  )
}

function Dashboard({ data, refresh }) {
  const { products, customers, alerts } = data
  const lowCount = alerts.lowStock?.length || 0
  const receivables = alerts.overdueReceivables?.length || 0
  const payables = alerts.overduePayables?.length || 0
  const stockTotal = products.reduce((a, p) => a + (p.stock || 0), 0)
  const stockLow = alerts.lowStock.reduce((a, p) => a + (p.stock || 0), 0)

  return (
    <div className="app-shell">
      <div className="header">
        <div>
          <p className="badge">Dashboard</p>
          <h1>Resumen</h1>
          <p style={{ margin: 0, color: '#94a3b8' }}>Inventario, clientes y alertas en un solo vistazo.</p>
        </div>
        <button onClick={refresh} style={{ background: 'linear-gradient(135deg,#22d3ee,#a855f7)' }}>Refrescar</button>
      </div>

      <div className="grid" style={{ marginBottom: 16 }}>
        <Stat label="Productos" value={products.length} />
        <Stat label="Clientes" value={customers.length} accent="#67e8f9" />
        <Stat label="Stock total" value={stockTotal} accent="#a5b4fc" />
        <Stat label="Alertas stock" value={lowCount} accent="#fca5a5" />
        <Stat label="CxC vencidas" value={receivables} accent="#fbbf24" />
        <Stat label="CxP vencidas" value={payables} accent="#f97316" />
      </div>

      <div className="chart-row">
        <ChartCard title="Stock bajo vs total" value={stockLow} max={stockTotal || 1} color="linear-gradient(90deg,#ef4444,#f97316)" />
        <ChartCard title="Clientes crédito" value={customers.filter(c => c.type === 'CREDIT').length} max={customers.length || 1} color="linear-gradient(90deg,#22c55e,#67e8f9)" />
        <ChartCard title="Alertas vencidas" value={receivables + payables} max={10} color="linear-gradient(90deg,#fbbf24,#f97316)" />
      </div>

      <Section title="Alertas rápidas" action={{ hint: 'Stock bajo y vencimientos' }}>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          <div>
            <h3>Stock bajo ({lowCount})</h3>
            <ul style={{ padding: 0, listStyle: 'none', margin: 0 }}>
              {alerts.lowStock?.map((p) => (
                <li key={p.id} style={{ padding: '6px 0' }}>{p.name} — stock {p.stock} / umbral {p.reorderThreshold}</li>
              )) || null}
              {lowCount === 0 && <li style={{ color: '#64748b' }}>Sin alertas.</li>}
            </ul>
          </div>
          <div>
            <h3>CxC vencidas ({receivables})</h3>
            <p style={{ color: receivables ? '#fca5a5' : '#64748b' }}>{receivables ? 'Tienes cuentas por cobrar vencidas.' : 'Todo en orden.'}</p>
          </div>
          <div>
            <h3>CxP vencidas ({payables})</h3>
            <p style={{ color: payables ? '#f97316' : '#64748b' }}>{payables ? 'Tienes cuentas por pagar vencidas.' : 'Todo en orden.'}</p>
          </div>
        </div>
      </Section>
    </div>
  )
}

function ProductsView({ data, onCreated }) {
  return (
    <div className="app-shell">
      <div className="header">
        <div>
          <p className="badge">Productos</p>
          <h1>Inventario</h1>
        </div>
      </div>
      <Section title="Crear" action={{ hint: 'Crea y gestiona tu inventario' }}>
        <ProductForm onCreated={onCreated} />
      </Section>
      <Section title="Listado" action={{ hint: '' }}>
        <table className="table">
          <thead>
            <tr><th>Nombre</th><th>SKU</th><th>Stock</th><th>Umbral</th><th>Precio</th></tr>
          </thead>
          <tbody>
            {data.products.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td><span className="tag">{p.sku}</span></td>
                <td>{p.stock}</td>
                <td>{p.reorderThreshold}</td>
                <td>${Number(p.price || 0).toFixed(2)}</td>
              </tr>
            ))}
            {data.products.length === 0 && <tr><td colSpan={5} style={{ color: '#64748b' }}>Sin productos aún.</td></tr>}
          </tbody>
        </table>
      </Section>
    </div>
  )
}

function CustomersView({ data, onCreated }) {
  return (
    <div className="app-shell">
      <div className="header">
        <div>
          <p className="badge">Clientes</p>
          <h1>Clientes</h1>
        </div>
      </div>
      <Section title="Crear" action={{ hint: 'Contado / Crédito' }}>
        <CustomerForm onCreated={onCreated} />
      </Section>
      <Section title="Listado" action={{ hint: '' }}>
        <table className="table">
          <thead><tr><th>Nombre</th><th>Tipo</th><th>Límite</th><th>Contacto</th></tr></thead>
          <tbody>
            {data.customers.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td><span className="tag" style={{ background: c.type === 'CREDIT' ? 'rgba(34,197,94,0.15)' : 'rgba(34,211,238,0.15)', color: c.type === 'CREDIT' ? '#16a34a' : '#0ea5e9' }}>{c.type}</span></td>
                <td>{c.creditLimit ? `$${Number(c.creditLimit).toFixed(2)}` : '-'}</td>
                <td>{c.contactInfo || '-'}</td>
              </tr>
            ))}
            {data.customers.length === 0 && <tr><td colSpan={4} style={{ color: '#64748b' }}>Sin clientes aún.</td></tr>}
          </tbody>
        </table>
      </Section>
    </div>
  )
}

function InvoicesView({ data, onCreateInvoice }) {
  const [query, setQuery] = useState('')
  const [selectedItems, setSelectedItems] = useState({}) // productId -> quantity
  const [customerChoice, setCustomerChoice] = useState('')
  const [anon, setAnon] = useState(false)

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    return data.products.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
  }, [query, data.products])

  const totalItems = useMemo(() => {
    return Object.entries(selectedItems).reduce((acc, [id, qty]) => {
      const prod = data.products.find(p => p.id === Number(id))
      if (!prod) return acc
      return acc + qty * Number(prod.price || 0)
    }, 0)
  }, [selectedItems, data.products])

  const setQty = (id, qty) => {
    setSelectedItems((prev) => {
      const n = { ...prev }
      if (qty <= 0) delete n[id]
      else n[id] = qty
      return n
    })
  }

  const submit = async () => {
    const items = Object.entries(selectedItems).map(([id, qty]) => {
      const prod = data.products.find(p => p.id === Number(id))
      return { productId: Number(id), quantity: qty, unitPrice: Number(prod?.price || 0) }
    }).filter(Boolean)
    if (!items.length) { alert('Agrega al menos un producto'); return }
    await onCreateInvoice({ items, customerChoice: anon ? 'ANON' : customerChoice })
    setSelectedItems({})
    setQuery('')
    setAnon(false)
    setCustomerChoice('')
  }

  return (
    <div className="app-shell">
      <div className="header">
        <div>
          <p className="badge">Facturas</p>
          <h1>Facturación</h1>
        </div>
      </div>

      <Section title="Armar factura" action={{ hint: 'Busca por nombre o SKU' }}>
        <div className="grid" style={{ gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <div>
            <input placeholder="Buscar producto por nombre o SKU" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div style={{ maxHeight: 280, overflow: 'auto', marginTop: 10 }}>
              <table className="table">
                <thead><tr><th>Producto</th><th>SKU</th><th>Precio</th><th>Qty</th></tr></thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.sku}</td>
                      <td>${Number(p.price||0).toFixed(2)}</td>
                      <td>
                        <input type="number" min={0} value={selectedItems[p.id] || ''}
                          onChange={(e) => setQty(p.id, Number(e.target.value))}
                          style={{ width: 80 }} />
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && <tr><td colSpan={4} style={{ color: '#64748b' }}>Sin resultados.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card" style={{ height: '100%' }}>
            <h3>Resumen</h3>
            <p>Total estimado: ${totalItems.toFixed(2)}</p>
            <div className="divider" />
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Venta anónima
            </label>
            {!anon && (
              <select value={customerChoice} onChange={(e) => setCustomerChoice(e.target.value)} style={{ marginTop: 8 }}>
                <option value="">Selecciona cliente</option>
                {data.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            )}
            <div style={{ marginTop: 12 }}>
              <button onClick={submit} style={{ width: '100%', background: 'linear-gradient(135deg,#22d3ee,#f472b6)' }}>Emitir factura</button>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Listado" action={{ hint: 'Incluye items y total' }}>
        <table className="table">
          <thead><tr><th>ID</th><th>Cliente</th><th>Status</th><th>Total</th><th>Items</th></tr></thead>
          <tbody>
            {data.invoices.map((inv) => (
              <tr key={inv.id}>
                <td>{inv.id}</td>
                <td>{inv.customer?.name || '-'}</td>
                <td><span className="tag">{inv.status}</span></td>
                <td>${Number(inv.total || 0).toFixed(2)}</td>
                <td>{inv.items?.length || 0}</td>
              </tr>
            ))}
            {data.invoices.length === 0 && <tr><td colSpan={5} style={{ color: '#64748b' }}>Sin facturas aún.</td></tr>}
          </tbody>
        </table>
      </Section>
    </div>
  )
}

function PayablesView({ data }) {
  return (
    <div className="app-shell">
      <div className="header">
        <div>
          <p className="badge">Cuentas</p>
          <h1>Pagos y cobros</h1>
        </div>
      </div>
      <Section title="Cuentas por pagar" action={{ hint: '' }}>
        <table className="table">
          <thead><tr><th>Proveedor</th><th>Monto</th><th>Vence</th><th>Status</th></tr></thead>
          <tbody>
            {data.payables.map((p) => (
              <tr key={p.id}>
                <td>{p.vendor}</td><td>${Number(p.amount||0).toFixed(2)}</td><td>{p.dueDate ? new Date(p.dueDate).toLocaleDateString() : '-'}</td><td>{p.status}</td>
              </tr>
            ))}
            {data.payables.length === 0 && <tr><td colSpan={4} style={{ color: '#64748b' }}>Sin cuentas por pagar.</td></tr>}
          </tbody>
        </table>
      </Section>
      <Section title="Alertas" action={{ hint: '' }}>
        <p style={{ color: data.alerts.overduePayables.length ? '#f97316' : '#64748b' }}>
          {data.alerts.overduePayables.length ? 'Hay cuentas por pagar vencidas' : 'Todo en orden.'}
        </p>
      </Section>
    </div>
  )
}

function App() {
  const [token, setToken] = useState('')
  const [tab, setTab] = useState('dashboard')
  const [theme, setTheme] = useState('dark')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [products, setProducts] = useState([])
  const [customers, setCustomers] = useState([])
  const [alerts, setAlerts] = useState({ lowStock: [], overdueReceivables: [], overduePayables: [] })
  const [payables, setPayables] = useState([])
  const [invoices, setInvoices] = useState([])

  useEffect(() => {
    document.body.classList.toggle('light', theme === 'light')
  }, [theme])

  const fetchAll = async () => {
    if (!token) return
    setLoading(true)
    setError('')
    try {
      const [p, c, a, pay, inv] = await Promise.all([
        api('/products', { token }),
        api('/customers', { token }),
        api('/alerts', { token }),
        api('/payables', { token }),
        api('/invoices', { token }),
      ])
      setProducts(p)
      setCustomers(c)
      setAlerts(a)
      setPayables(pay)
      setInvoices(inv)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [token])

  const handleCreateProduct = async (data) => { await api('/products', { method: 'POST', token, body: data }); await fetchAll() }
  const handleCreateCustomer = async (data) => { await api('/customers', { method: 'POST', token, body: data }); await fetchAll() }

  const ensureAnonCustomer = async () => {
    const existing = customers.find(c => c.name.toLowerCase() === 'anonimo')
    if (existing) return existing.id
    const created = await api('/customers', { method: 'POST', token, body: { name: 'Anonimo', type: 'CASH', creditLimit: 0, contactInfo: '' } })
    await fetchAll()
    return created.id
  }

  const handleCreateInvoice = async ({ items, customerChoice }) => {
    let customerId = customerChoice
    if (customerChoice === 'ANON') {
      customerId = await ensureAnonCustomer()
    }
    if (!customerId) { alert('Selecciona cliente o marca venta anónima.'); return }
    await api('/invoices', { method: 'POST', token, body: { customerId: Number(customerId), tax: 0, items } })
    await fetchAll()
  }

  if (!token) return <Login onLogin={setToken} />

  const data = { products, customers, alerts, payables, invoices }
  const status = error ? 'error' : loading ? 'loading' : 'ok'
  const statusMap = {
    ok: { color: '#22c55e', label: 'Listo' },
    loading: { color: '#fbbf24', label: 'Actualizando...' },
    error: { color: '#ef4444', label: `Error: ${error}` },
  }

  const renderTab = () => {
    if (tab === 'dashboard') return <Dashboard data={data} refresh={fetchAll} />
    if (tab === 'products') return <ProductsView data={data} onCreated={handleCreateProduct} />
    if (tab === 'customers') return <CustomersView data={data} onCreated={handleCreateCustomer} />
    if (tab === 'invoices') return <InvoicesView data={data} onCreateInvoice={handleCreateInvoice} />
    if (tab === 'payables') return <PayablesView data={data} />
    return null
  }

  return (
    <>
      <div className="layout">
        <aside className="sidebar">
          <h2>Panel</h2>
          <div className="nav">
            {tabs.map((t) => (
              <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
                <span>{t.icon}</span> {t.label}
              </button>
            ))}
          </div>
        </aside>
        <main>
          <div className="topbar">
            <button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              {theme === 'light' ? <FiMoon /> : <FiSun />}
            </button>
          </div>
          {error && <div className="alert" style={{ margin: '12px 24px' }}>{error}</div>}
          {renderTab()}
        </main>
      </div>
      <div className="status-led" title={statusMap[status].label}>
        <span className="dot" style={{ background: statusMap[status].color, color: statusMap[status].color }} />
        <span>{statusMap[status].label}</span>
      </div>
    </>
  )
}

export default App
