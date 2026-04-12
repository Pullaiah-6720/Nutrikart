import { useState, useEffect } from 'react';
import { supabase, VITE_API_BASE_URL, getAuthToken } from '../services/api';

export default function AdminDashboard() {
    const [restaurants, setRestaurants] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [vendors, setVendors] = useState([]);
    const [orders, setOrders] = useState([]);
    const [dishes, setDishes] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('restaurants'); // 'restaurants', 'customers', 'vendors', 'orders', 'dishes'

    // Pagination & Filtering for Restaurants
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    // Modal state
    const [selectedRestaurant, setSelectedRestaurant] = useState(null);


    const fetchRestaurants = async () => {
        try {
            setLoading(true);
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/restaurants?page=${page}&limit=10&search=${search}&status=${statusFilter}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            
            if (!res.ok) {
                console.error("Backend error:", data);
                // Graceful fallback instead of complete block
                setRestaurants([]);
                setTotalPages(1);
                return;
            }

            // Accept both wrapped {data: []} or raw array []
            const restaurantList = Array.isArray(data) ? data : (data.data || []);
            setRestaurants(restaurantList);
            setTotalPages(data.totalPages || 1);
            
            // Clear any lingering errors once successful
            setError('');
        } catch (err) {
            console.error(err);
            // Show "No restaurants found" natively by setting empty array upon catastrophic failure
            setRestaurants([]); 
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const token = await getAuthToken();
            const headers = { 'Authorization': `Bearer ${token}` };

            const [custRes, vendRes] = await Promise.all([
                fetch(`${VITE_API_BASE_URL}/admin/customers`, { headers }),
                fetch(`${VITE_API_BASE_URL}/admin/vendors`, { headers })
            ]);

            const custData = await custRes.json();
            const vendData = await vendRes.json();

            setCustomers(custData || []);
            setVendors(vendData || []);
        } catch (err) {
            console.error('Failed to fetch users', err);
        }
    };

    const fetchOrders = async () => {
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/orders`, { headers: { 'Authorization': `Bearer ${token}` } });
            const data = await res.json();
            setOrders(Array.isArray(data) ? data : []);
        } catch (err) { console.error('Failed to fetch orders', err); }
    };

    const statusMeta = {
        placed:            { bg: '#fffbeb', text: '#b45309', dot: '#f59e0b', label: 'New Order' },
        confirmed:         { bg: '#eff6ff', text: '#1e40af', dot: '#3b82f6', label: 'Confirmed' },
        preparing:         { bg: '#fff7ed', text: '#9a3412', dot: '#ea580c', label: 'Preparing' },
        ready_for_pickup:  { bg: '#fdf4ff', text: '#701a75', dot: '#d946ef', label: 'Ready for Pickup' },
        assigned_to_rider: { bg: '#ecfdf5', text: '#065f46', dot: '#10b981', label: 'Rider Assigned' },
        picked_up:         { bg: '#f0fdf4', text: '#14532d', dot: '#22c55e', label: 'Picked Up (In Transit)' },
        out_for_delivery:  { bg: '#eef2ff', text: '#3730a3', dot: '#6366f1', label: 'Out for Delivery' },
        delivered:         { bg: '#f0fdf4', text: '#166534', dot: '#16a34a', label: 'Delivered' },
        rejected:          { bg: '#fef2f2', text: '#991b1b', dot: '#ef4444', label: 'Rejected' },
        undelivered:       { bg: '#fff1f2', text: '#be123c', dot: '#f43f5e', label: 'Failed' },
    };

    function TrackingStepper({ status }) {
        const TRACK_STEPS = [
            { key: 'placed',            emoji: '🛒', label: 'Placed' },
            { key: 'confirmed',         emoji: '✅', label: 'Confirmed' },
            { key: 'preparing',         emoji: '👨‍🍳', label: 'Preparing' },
            { key: 'ready_for_pickup',  emoji: '🥡', label: 'Ready' },
            { key: 'assigned_to_rider', emoji: '🛵', label: 'Assigned' },
            { key: 'picked_up',         emoji: '📦', label: 'Picked' },
            { key: 'out_for_delivery',  emoji: '⚡', label: 'On Way' },
            { key: 'delivered',         emoji: '🎉', label: 'Delivered' },
        ];
        const currentIdx = TRACK_STEPS.findIndex(s => s.key === status);
        if (currentIdx === -1) return null;

        return (
            <div style={{ display: 'flex', alignItems: 'center', margin: '15px 0', overflowX: 'auto', paddingBottom: '8px', WebkitOverflowScrolling: 'touch' }}>
                {TRACK_STEPS.map((step, idx) => {
                    const done = idx <= currentIdx;
                    const active = idx === currentIdx;
                    return (
                        <div key={step.key} style={{ display: 'flex', alignItems: 'center' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '40px' }}>
                                <div style={{
                                    width: '24px', height: '24px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px',
                                    border: '2px solid',
                                    background: active ? 'var(--primary)' : (done ? '#22c55e' : 'rgba(255,255,255,0.05)'),
                                    borderColor: active ? 'var(--primary)' : (done ? '#22c55e' : 'rgba(255,255,255,0.1)'),
                                    color: (done || active) ? '#fff' : '#555',
                                    transition: 'all 0.3s ease',
                                    boxShadow: active ? '0 0 10px var(--primary-glow)' : 'none'
                                }}>
                                    {step.emoji}
                                </div>
                                <span style={{ fontSize: '7px', fontWeight: 800, marginTop: '4px', textAlign: 'center', color: active ? 'var(--primary)' : (done ? '#22c55e' : '#444'), textTransform: 'uppercase', letterSpacing: '0.05em' }}>{step.label}</span>
                            </div>
                            {idx < TRACK_STEPS.length - 1 && (
                                <div style={{ width: '12px', height: '2px', background: idx < currentIdx ? '#22c55e' : 'rgba(255,255,255,0.1)', margin: '0 2px', marginTop: '-12px' }}></div>
                            )}
                        </div>
                    );
                })}
            </div>
        );
    }

    const fetchDishes = async () => {
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/dishes`, { headers: { 'Authorization': `Bearer ${token}` } });
            const data = await res.json();
            setDishes(data || []);
        } catch (err) { console.error('Failed to fetch dishes', err); }
    };

    const [metrics, setMetrics] = useState(null);

    const fetchMetrics = async () => {
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/metrics`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) setMetrics(data);
        } catch (err) { console.error('Failed to fetch metrics', err); }
    };

    useEffect(() => {
        if (activeTab === 'restaurants') {
            fetchRestaurants();
        } else if (activeTab === 'customers' || activeTab === 'vendors') {
            fetchUsers();
        } else if (activeTab === 'orders') {
            fetchOrders();
        } else if (activeTab === 'dishes') {
            fetchDishes();
        } else if (activeTab === 'metrics') {
            fetchMetrics();
        }
    }, [activeTab, page, statusFilter, search]);

    useEffect(() => {
        if (activeTab !== 'orders') return;
        // Auto-refresh orders every 30 seconds for real-time tracking
        const interval = setInterval(fetchOrders, 30000);
        return () => clearInterval(interval);
    }, [activeTab]);

    const handleAction = async (id, action) => {
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/restaurants/${id}/${action}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `Failed to ${action} restaurant`);

            alert(`Restaurant ${action}d successfully!`);
            fetchRestaurants(); // Refresh list
            if (selectedRestaurant && selectedRestaurant.id === id) {
                setSelectedRestaurant(null); // close modal on action
            }
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDeleteOrder = async (id) => {
        if (!window.confirm('Are you sure you want to permanently delete this order?')) return;
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/orders/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                setOrders(orders.filter(o => o.id !== id));
            } else {
                console.error('Failed to delete order');
            }
        } catch (err) { console.error('Error deleting order', err); }
    };

    const handleDeleteUser = async (id) => {
        if (!window.confirm("Are you sure you want to delete or block this user?")) return;
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/users/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to delete user');
            alert('User deleted successfully!');
            fetchUsers();
        } catch (err) { alert(err.message); }
    };

    const handleDeleteDish = async (id) => {
        if (!window.confirm("Are you sure you want to delete this dish?")) return;
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/admin/dishes/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error('Failed to delete dish');
            alert('Dish deleted successfully!');
            fetchDishes();
        } catch (err) { alert(err.message); }
    };

    return (
        <div className="dashboard-content" style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto', position: 'relative' }}>
            <h1 className="title-gradient mb-2" style={{ fontSize: '2rem' }}>Platform Administration</h1>
            <p className="text-muted mb-4">Manage platform users and applications.</p>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <button
                    className={`btn ${activeTab === 'restaurants' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => { setActiveTab('restaurants'); setPage(1); }}
                >
                    Approvals
                </button>
                <button
                    className={`btn ${activeTab === 'metrics' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('metrics')}
                >
                    📈 Platform Metrics
                </button>
                <button
                    className={`btn ${activeTab === 'customers' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('customers')}
                >
                    Customers
                </button>
                <button
                    className={`btn ${activeTab === 'vendors' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('vendors')}
                >
                    Vendors
                </button>
                <button
                    className={`btn ${activeTab === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('orders')}
                >
                    Orders
                </button>
                <button
                    className={`btn ${activeTab === 'dishes' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('dishes')}
                >
                    Dishes
                </button>
            </div>

            {activeTab === 'metrics' && metrics && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                    {/* Summary Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
                            <h3 style={{ margin: 0, color: 'var(--primary)', fontSize: '1.8rem' }}>{metrics.summary.totalVendors}</h3>
                            <p style={{ margin: '5px 0 0', color: '#aaa', fontSize: '0.9rem', fontWeight: 700 }}>Total Vendors</p>
                        </div>
                        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
                            <h3 style={{ margin: 0, color: '#4ade80', fontSize: '1.8rem' }}>{metrics.summary.totalCustomers}</h3>
                            <p style={{ margin: '5px 0 0', color: '#aaa', fontSize: '0.9rem', fontWeight: 700 }}>Total Customers</p>
                        </div>
                        <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
                            <h3 style={{ margin: 0, color: '#3b82f6', fontSize: '1.8rem' }}>{metrics.summary.totalRiders}</h3>
                            <p style={{ margin: '5px 0 0', color: '#aaa', fontSize: '0.9rem', fontWeight: 700 }}>Delivery Partners</p>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', flexWrap: 'wrap' }}>
                        {/* Vendor Metrics */}
                        <div className="glass-panel" style={{ padding: '20px' }}>
                            <h3 style={{ marginTop: 0, color: '#fff', fontSize: '1.1rem', marginBottom: '15px' }}>Vendor Items Activity</h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                                <thead>
                                    <tr style={{ color: '#aaa', borderBottom: '1px solid #333' }}>
                                        <th style={{ padding: '8px' }}>Vendor</th>
                                        <th style={{ padding: '8px' }}>Total Items</th>
                                        <th style={{ padding: '8px' }}>Active</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {metrics.vendors.map(v => (
                                        <tr key={v.id} style={{ borderBottom: '1px solid #222' }}>
                                            <td style={{ padding: '8px', color: '#eee' }}>{v.name}</td>
                                            <td style={{ padding: '8px', color: '#fff', fontWeight: 700 }}>{v.totalItems}</td>
                                            <td style={{ padding: '8px', color: '#4ade80' }}>{v.activeItems}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Customer Metrics */}
                        <div className="glass-panel" style={{ padding: '20px' }}>
                            <h3 style={{ marginTop: 0, color: '#fff', fontSize: '1.1rem', marginBottom: '15px' }}>Customer Order History</h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                                <thead>
                                    <tr style={{ color: '#aaa', borderBottom: '1px solid #333' }}>
                                        <th style={{ padding: '8px' }}>Customer</th>
                                        <th style={{ padding: '8px' }}>Total Orders</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {metrics.customers.map(c => (
                                        <tr key={c.id} style={{ borderBottom: '1px solid #222' }}>
                                            <td style={{ padding: '8px', color: '#eee' }}>{c.name}</td>
                                            <td style={{ padding: '8px', color: '#fff', fontWeight: 700 }}>{c.totalOrders}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Rider Metrics */}
                    <div className="glass-panel" style={{ padding: '20px' }}>
                        <h3 style={{ marginTop: 0, color: '#fff', fontSize: '1.1rem', marginBottom: '15px' }}>Delivery Partner Performance</h3>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
                            <thead>
                                <tr style={{ color: '#aaa', borderBottom: '1px solid #333' }}>
                                    <th style={{ padding: '8px' }}>Rider Name</th>
                                    <th style={{ padding: '8px' }}>Successfully Delivered</th>
                                </tr>
                            </thead>
                            <tbody>
                                {metrics.riders.map(r => (
                                    <tr key={r.id} style={{ borderBottom: '1px solid #222' }}>
                                        <td style={{ padding: '8px', color: '#eee' }}>{r.name}</td>
                                        <td style={{ padding: '8px', color: '#4ade80', fontWeight: 700 }}>{r.deliveredOrders} orders</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {error && <div style={{ color: 'var(--danger)', marginBottom: '16px' }}>{error}</div>}

            {activeTab === 'restaurants' && (
                <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                        <input
                            type="text"
                            placeholder="Search by restaurant name..."
                            className="form-input"
                            style={{ flex: 1, minWidth: '200px', maxWidth: '300px', backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}
                            value={search}
                            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                        />
                        <select
                            className="form-input"
                            style={{ width: '200px', backgroundColor: 'rgba(255,255,255,0.1)', color: 'white', border: '1px solid rgba(255,255,255,0.2)' }}
                            value={statusFilter}
                            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                        >
                            <option value="all" style={{ color: 'black' }}>All Statuses</option>
                            <option value="pending" style={{ color: 'black' }}>Pending</option>
                            <option value="approved" style={{ color: 'black' }}>Approved</option>
                            <option value="rejected" style={{ color: 'black' }}>Rejected</option>
                        </select>
                    </div>

                    {loading ? (
                        <p>Loading applications...</p>
                    ) : restaurants.length === 0 ? (
                        <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No restaurants found.</p>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                        <th style={{ padding: '10px' }}>Restaurant Name</th>
                                        <th style={{ padding: '10px' }}>Location</th>
                                        <th style={{ padding: '10px' }}>Vendor Name</th>
                                        <th style={{ padding: '10px' }}>FSSAI Number</th>
                                        <th style={{ padding: '10px' }}>Submitted Date</th>
                                        <th style={{ padding: '10px' }}>Status</th>
                                        <th style={{ padding: '10px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {restaurants.map(rest => (
                                        <tr key={rest.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                            <td style={{ padding: '10px', fontWeight: 'bold' }}>{rest.name}</td>
                                            <td style={{ padding: '10px' }}>{rest.address || 'Hyderabad'}</td>
                                            <td style={{ padding: '10px' }}>{rest.owner_name}</td>
                                            <td style={{ padding: '10px' }}>{rest.fssai_number}</td>
                                            <td style={{ padding: '10px' }}>{new Date(rest.created_at).toLocaleDateString()}</td>
                                            <td style={{ padding: '10px' }}>
                                                <span style={{
                                                    padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem',
                                                    backgroundColor: rest.status === 'pending' ? 'var(--warning)' : (rest.status === 'approved' ? 'var(--success)' : 'var(--danger)'),
                                                    color: rest.status === 'pending' ? '#000' : '#fff'
                                                }}>
                                                    {rest.status.toUpperCase()}
                                                </span>
                                            </td>
                                            <td style={{ padding: '10px', display: 'flex', gap: '5px' }}>
                                                <button className="btn btn-secondary" style={{ padding: '5px 10px', fontSize: '0.8rem' }} onClick={() => setSelectedRestaurant(rest)}>View Details</button>
                                                {rest.status === 'pending' && (
                                                    <>
                                                        <button className="btn btn-primary" style={{ padding: '5px 10px', fontSize: '0.8rem' }} onClick={() => handleAction(rest.id, 'approve')}>Approve</button>
                                                        <button className="btn" style={{ padding: '5px 10px', fontSize: '0.8rem', backgroundColor: 'var(--danger)', color: 'white' }} onClick={() => handleAction(rest.id, 'reject')}>Reject</button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {!loading && totalPages > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '10px' }}>
                            <button className="btn btn-secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
                            <span style={{ padding: '10px' }}>Page {page} of {totalPages}</span>
                            <button className="btn btn-secondary" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'customers' && (
                /* ... keep existing customers view ... */
                <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
                    <h2 style={{ marginBottom: '20px', color: 'var(--primary)' }}>Registered Customers</h2>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <th style={{ padding: '10px' }}>Name</th>
                                <th style={{ padding: '10px' }}>Email</th>
                                <th style={{ padding: '10px' }}>Phone</th>
                                <th style={{ padding: '10px' }}>Joined</th>
                                <th style={{ padding: '10px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {customers.length > 0 ? customers.map(cust => (
                                <tr key={cust.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: '10px' }}>{cust.full_name || 'N/A'}</td>
                                    <td style={{ padding: '10px' }}>{cust.email}</td>
                                    <td style={{ padding: '10px' }}>{cust.phone_number || 'N/A'}</td>
                                    <td style={{ padding: '10px' }}>{new Date(cust.created_at).toLocaleDateString()}</td>
                                    <td style={{ padding: '10px' }}>
                                        <button className="btn" style={{ padding: '5px 10px', fontSize: '0.8rem', backgroundColor: 'var(--danger)', color: 'white' }} onClick={() => handleDeleteUser(cust.id)}>Delete</button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="5" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>No customers found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'vendors' && (
                /* ... keep existing vendors view ... */
                <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
                    <h2 style={{ marginBottom: '20px', color: 'var(--primary)' }}>Registered Vendors</h2>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <th style={{ padding: '10px' }}>Name</th>
                                <th style={{ padding: '10px' }}>Email</th>
                                <th style={{ padding: '10px' }}>Phone</th>
                                <th style={{ padding: '10px' }}>Restaurants</th>
                                <th style={{ padding: '10px' }}>Joined</th>
                                <th style={{ padding: '10px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {vendors.length > 0 ? vendors.map(vend => (
                                <tr key={vend.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: '10px' }}>{vend.full_name || 'N/A'}</td>
                                    <td style={{ padding: '10px' }}>{vend.email}</td>
                                    <td style={{ padding: '10px' }}>{vend.phone_number || 'N/A'}</td>
                                    <td style={{ padding: '10px' }}>
                                        {vend.restaurants && vend.restaurants.length > 0 ? (
                                            <ul>
                                                {vend.restaurants.map(r => (
                                                    <li key={r.id}>
                                                        {r.name} - <span style={{ color: r.status === 'approved' ? 'var(--success)' : (r.status === 'pending' ? 'var(--warning)' : 'var(--danger)') }}>{r.status}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : 'No Restaurants'}
                                    </td>
                                    <td style={{ padding: '10px' }}>{new Date(vend.created_at).toLocaleDateString()}</td>
                                    <td style={{ padding: '10px' }}>
                                        <button className="btn" style={{ padding: '5px 10px', fontSize: '0.8rem', backgroundColor: 'var(--danger)', color: 'white' }} onClick={() => handleDeleteUser(vend.id)}>Delete</button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="6" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>No vendors found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {activeTab === 'orders' && (
                <div className="glass-panel" style={{ padding: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                        <h2 style={{ margin: 0, color: 'var(--primary)' }}>Platform Orders</h2>
                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                            {['placed','confirmed','preparing','picked','delivered','rejected'].map(s => {
                                const cnt = orders.filter(o => o.status === s).length;
                                const m = statusMeta[s];
                                return cnt > 0 ? (
                                    <span key={s} style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, background: m.bg, color: m.text, display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: m.dot, display: 'inline-block' }} />
                                        {m.label}: {cnt}
                                    </span>
                                ) : null;
                            })}
                        </div>
                    </div>
                    {orders.length === 0 ? (
                        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px 0' }}>No orders found.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {orders.map(ord => {
                                const sc = statusMeta[ord.status] || statusMeta.placed;
                                const isLive = ['assigned_to_rider', 'picked_up', 'out_for_delivery'].includes(ord.status);
                                return (
                                    <div key={ord.id} style={{ 
                                        background: 'rgba(255,255,255,0.04)', 
                                        border: isLive ? '1px solid rgba(234, 95, 7, 0.4)' : '1px solid rgba(255,255,255,0.08)', 
                                        borderRadius: '16px', 
                                        padding: '18px 22px',
                                        boxShadow: isLive ? '0 0 20px rgba(234, 95, 7, 0.05)' : 'none',
                                        overflow: 'hidden',
                                        position: 'relative'
                                    }}>
                                        {isLive && (
                                            <div style={{
                                                position: 'absolute', top: 0, left: 0, right: 0, height: '3px',
                                                background: 'linear-gradient(90deg, #ea5f07, #f59e0b)',
                                                animation: 'pulse 2s infinite'
                                            }} />
                                        )}
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                                            <div>
                                                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#fff' }}>Order #{ord.id?.slice(-6).toUpperCase()}</span>
                                                <span style={{ color: '#555', fontSize: '0.8rem', marginLeft: '10px' }}>
                                                    {new Date(ord.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                </span>
                                            </div>
                                            <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, background: sc.bg, color: sc.text, display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: sc.dot, display: 'inline-block' }} />
                                                {sc.label}
                                            </span>
                                        </div>

                                        <TrackingStepper status={ord.status} />

                                        <div style={{ display: 'flex', gap: '24px', marginBottom: '12px', flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: '0.85rem', color: '#aaa' }}>👤 <strong style={{ color: '#ddd' }}>{ord.user?.full_name || ord.customer?.full_name || 'N/A'}</strong></span>
                                            <span style={{ fontSize: '0.85rem', color: '#aaa' }}>🏪 <strong style={{ color: '#ddd' }}>{ord.restaurant?.name || 'N/A'}</strong></span>
                                            {ord.rider?.full_name && (
                                                <span style={{ fontSize: '0.85rem', color: '#fb923c', fontWeight: 700 }}>🛵 {ord.rider.full_name}</span>
                                            )}
                                            <span style={{ fontSize: '0.85rem', color: '#aaa' }}>💳 {ord.payment_type || 'COD'}</span>
                                        </div>
                                        {ord.order_items && ord.order_items.length > 0 && (
                                            <div style={{ marginBottom: '12px' }}>
                                                <div style={{ fontSize: '0.75rem', color: '#555', fontWeight: 700, textTransform: 'uppercase', marginBottom: '6px', letterSpacing: '0.05em' }}>Items</div>
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                                    {ord.order_items.map((oi, idx) => (
                                                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 10px', background: 'rgba(255,255,255,0.04)', borderRadius: '6px' }}>
                                                            <span style={{ fontSize: '0.84rem', color: '#ccc' }}>
                                                                <span style={{ color: 'var(--primary)', fontWeight: 700 }}>×{oi.quantity}</span> {oi.food_items?.name || 'Item'}
                                                            </span>
                                                            <span style={{ fontSize: '0.84rem', color: '#fff', fontWeight: 600 }}>₹{(oi.price * oi.quantity).toFixed(2)}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <button onClick={() => handleDeleteOrder(ord.id)} style={{ background: 'transparent', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#ef4444', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg> Delete Order
                                            </button>
                                            <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--primary)' }}>Total: ₹{Number(ord.total_amount || 0).toFixed(2)}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'dishes' && (
                <div className="glass-panel" style={{ padding: '20px', overflowX: 'auto' }}>
                    <h2 style={{ marginBottom: '20px', color: 'var(--primary)' }}>Manage Dishes</h2>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <th style={{ padding: '10px' }}>Dish Name</th>
                                <th style={{ padding: '10px' }}>Restaurant</th>
                                <th style={{ padding: '10px' }}>Price</th>
                                <th style={{ padding: '10px' }}>Category</th>
                                <th style={{ padding: '10px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dishes.length > 0 ? dishes.map(dish => (
                                <tr key={dish.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: '10px' }}>{dish.name}</td>
                                    <td style={{ padding: '10px' }}>{dish.restaurant?.name || 'N/A'}</td>
                                    <td style={{ padding: '10px' }}>₹{dish.price}</td>
                                    <td style={{ padding: '10px' }}>{dish.category || 'N/A'}</td>
                                    <td style={{ padding: '10px' }}>
                                        <button className="btn" style={{ padding: '5px 10px', fontSize: '0.8rem', backgroundColor: 'var(--danger)', color: 'white' }} onClick={() => handleDeleteDish(dish.id)}>Delete</button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="5" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>No dishes found.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal for View Complete Details */}
            {selectedRestaurant && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                    backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 1000,
                    display: 'flex', justifyContent: 'center', alignItems: 'center',
                    padding: '20px'
                }}>
                    <div className="glass-panel" style={{
                        width: '100%', maxWidth: '800px', maxHeight: '90vh',
                        overflowY: 'auto', padding: '30px', position: 'relative',
                        backgroundColor: '#1a1a2e' // deeper solid fallback
                    }}>
                        <button
                            onClick={() => setSelectedRestaurant(null)}
                            style={{ position: 'absolute', top: '20px', right: '20px', background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer' }}
                        >
                            &times;
                        </button>
                        <h2 style={{ color: 'var(--primary)', marginTop: 0 }}>Restaurant Details: {selectedRestaurant.name}</h2>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
                            <div>
                                <h4 style={{ color: '#aaa', borderBottom: '1px solid #444', paddingBottom: '5px' }}>Basic Info</h4>
                                <p><strong>Type:</strong> {selectedRestaurant.restaurant_type}</p>
                                <p><strong>Cuisine:</strong> {selectedRestaurant.cuisine_type}</p>
                                <p><strong>Address:</strong> {selectedRestaurant.address}, {selectedRestaurant.city}, {selectedRestaurant.state} - {selectedRestaurant.pincode}</p>
                                <p><strong>Description:</strong> {selectedRestaurant.description}</p>
                            </div>
                            <div>
                                <h4 style={{ color: '#aaa', borderBottom: '1px solid #444', paddingBottom: '5px' }}>Owner Details</h4>
                                <p><strong>Name:</strong> {selectedRestaurant.owner_name}</p>
                                <p><strong>Phone:</strong> {selectedRestaurant.contact_number}</p>
                                <p><strong>Email:</strong> {selectedRestaurant.vendor?.email || selectedRestaurant.owner_email}</p>
                            </div>
                        </div>

                        <div style={{ marginTop: '20px' }}>
                            <h4 style={{ color: '#aaa', borderBottom: '1px solid #444', paddingBottom: '5px' }}>Uploaded Documents</h4>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
                                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '8px', flex: 1, minWidth: '200px' }}>
                                    <p style={{ margin: '0 0 10px 0' }}><strong>FSSAI License</strong></p>
                                    <p style={{ fontSize: '0.85rem', color: '#ccc' }}>No: {selectedRestaurant.fssai_number}</p>
                                    {selectedRestaurant.fssai_doc_url ? (
                                        <a href={selectedRestaurant.fssai_doc_url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', textDecoration: 'underline', fontSize: '0.9rem' }}>View FSSAI Certificate</a>
                                    ) : <span style={{ color: '#888', fontSize: '0.9rem' }}>No document linked</span>}
                                </div>
                                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '8px', flex: 1, minWidth: '200px' }}>
                                    <p style={{ margin: '0 0 10px 0' }}><strong>Trade License</strong></p>
                                    <p style={{ fontSize: '0.85rem', color: '#ccc' }}>No: {selectedRestaurant.trade_license_number}</p>
                                    {selectedRestaurant.trade_doc_url ? (
                                        <a href={selectedRestaurant.trade_doc_url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', textDecoration: 'underline', fontSize: '0.9rem' }}>View Trade License</a>
                                    ) : <span style={{ color: '#888', fontSize: '0.9rem' }}>No document linked</span>}
                                </div>
                            </div>
                        </div>

                        {selectedRestaurant.status === 'pending' && (
                            <div style={{ display: 'flex', gap: '15px', marginTop: '30px', justifyContent: 'flex-end', borderTop: '1px solid #444', paddingTop: '20px' }}>
                                <button className="btn" style={{ padding: '10px 30px', backgroundColor: 'var(--danger)', color: 'white' }} onClick={() => handleAction(selectedRestaurant.id, 'reject')}>Reject Application</button>
                                <button className="btn btn-primary" style={{ padding: '10px 30px' }} onClick={() => handleAction(selectedRestaurant.id, 'approve')}>Approve Application</button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
