import { useState, useEffect, useCallback } from 'react';
import { supabase, VITE_API_BASE_URL, getAuthToken } from '../services/api';

// ── Icons ─────────────────────────────────────────────────────────────────────
const IconItems   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="20" height="20"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>;
const IconOrders  = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="20" height="20"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>;
const IconPlus    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" width="17" height="17"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IconRefresh = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="15" height="15"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>;
const IconCheck   = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" width="15" height="15"><polyline points="20 6 9 17 4 12"/></svg>;
const IconX       = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" width="15" height="15"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
const IconCook    = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" width="15" height="15"><path d="M12 2a5 5 0 1 0 5 5"/><path d="M3 20h18"/><path d="M5 20V10h14v10"/></svg>;
const IconPackage = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="38" height="38"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>;

const STATUS_META = {
    placed:            { bg: '#fffbeb', text: '#92400e', dot: '#f59e0b', label: 'New Order' },
    confirmed:         { bg: '#eff6ff', text: '#1e40af', dot: '#3b82f6', label: 'Confirmed' },
    preparing:         { bg: '#fff7ed', text: '#9a3412', dot: '#ea580c', label: 'Preparing' },
    ready_for_pickup:  { bg: '#fdf4ff', text: '#701a75', dot: '#d946ef', label: 'Ready' },
    assigned_to_rider: { bg: '#ecfdf5', text: '#065f46', dot: '#10b981', label: 'Assigned' },
    picked_up:         { bg: '#f0fdf4', text: '#14532d', dot: '#22c55e', label: 'In Transit' },
    delivered:         { bg: '#f0fdf4', text: '#14532d', dot: '#16a34a', label: 'Delivered' },
    undelivered:       { bg: '#fef2f2', text: '#991b1b', dot: '#ef4444', label: 'Failed' },
};

export default function VendorDashboard() {
    const [restaurant, setRestaurant]       = useState(null);
    const [loading, setLoading]             = useState(true);
    const [activeTab, setActiveTab]         = useState('items');

    // Items tab
    const [foodItems, setFoodItems]         = useState([]);
    const [itemsLoading, setItemsLoading]   = useState(false);
    const [orderCounts, setOrderCounts]     = useState({}); 
    const [showAddForm, setShowAddForm]     = useState(false);
    const [foodData, setFoodData]           = useState({ name: '', description: '', price: '', weight: '' });
    const [addingFood, setAddingFood]       = useState(false);
    const [togglingId, setTogglingId]       = useState(null);

    // Orders tab
    const [orders, setOrders]               = useState([]);
    const [ordersLoading, setOrdersLoading] = useState(false);
    const [actioningId, setActioningId]     = useState(null);
    const [pendingCount, setPendingCount]   = useState(0);

    // Assignment
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedOrderId, setSelectedOrderId] = useState(null);
    const [availableRiders, setAvailableRiders] = useState([]);
    const [assigningLoading, setAssigningLoading] = useState(false);

    // Registration
    const [view, setView]   = useState('dashboard');
    const [step, setStep]   = useState(1);
    const [formData, setFormData] = useState({
        restaurant_name: '', restaurant_type: 'Restaurant', cuisine_type: '', description: '',
        opening_time: '', closing_time: '', prep_time: '',
        address: '', city: '', state: '', pincode: '', service_radius: '',
        owner_name: '', owner_phone: '', owner_email: '', owner_address: '',
        fssai_number: '', fssai_type: 'Basic', fssai_expiry: '', fssai_doc_url: '',
        trade_license_number: '', trade_authority: '', trade_license_expiry: '', trade_doc_url: '',
        restaurant_logo: '', restaurant_cover: '', kitchen_photo: '',
        food_category: 'Veg', allergen_info: '', cooking_oil_type: '',
        agreement_checked: false
    });

    useEffect(() => {
        document.body.style.background = '#0f0f0f';
        fetchMyRestaurant();
        return () => { document.body.style.background = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Auto-poll orders every 30s while on Orders tab
    useEffect(() => {
        if (!restaurant || restaurant.status !== 'approved') return;
        if (activeTab !== 'orders') return;
        const interval = setInterval(() => fetchOrders(restaurant.id), 30000);
        return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab, restaurant]);

    // ── Auth ──────────────────────────────────────────────────────────────────

    // ── Fetchers ──────────────────────────────────────────────────────────────
    const fetchMyRestaurant = async () => {
        try {
            const token = await getAuthToken();
            const res   = await fetch(`${VITE_API_BASE_URL}/vendor/restaurants/my`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok && data) {
                setRestaurant(data);
                if (data.status === 'approved') {
                    fetchFoodItems(data.id);
                    fetchOrders(data.id);
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchFoodItems = async (restaurantId) => {
        setItemsLoading(true);
        try {
            const { data, error } = await supabase
                .from('food_items')
                .select('*')
                .eq('restaurant_id', restaurantId)
                .order('created_at', { ascending: false });
            if (!error && data) {
                setFoodItems(data);
                fetchOrderCounts(data);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setItemsLoading(false);
        }
    };

    const fetchOrderCounts = async (items) => {
        if (!items || items.length === 0) return;
        try {
            const token = await getAuthToken();
            const counts = {};
            await Promise.all(items.map(async (item) => {
                const res = await fetch(`${VITE_API_BASE_URL}/food/${item.id}/order-count`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const d = await res.json();
                    counts[item.id] = d.order_count || 0;
                }
            }));
            setOrderCounts(counts);
        } catch (err) {
            console.error('Order count fetch error:', err);
        }
    };

    const fetchOrders = useCallback(async (restaurantId) => {
        setOrdersLoading(true);
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/orders/restaurant/${restaurantId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setOrders(data || []);
                setPendingCount((data || []).filter(o => o.status === 'placed').length);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setOrdersLoading(false);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ── Toggle availability ───────────────────────────────────────────────────
    const handleToggleAvailability = async (item) => {
        setTogglingId(item.id);
        try {
            const token = await getAuthToken();
            const newVal = !(item.is_available ?? true);
            const res = await fetch(`${VITE_API_BASE_URL}/food/${item.id}/availability`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ is_available: newVal })
            });
            if (res.ok) {
                setFoodItems(prev => prev.map(fi => fi.id === item.id ? { ...fi, is_available: newVal } : fi));
            } else {
                const d = await res.json();
                alert(d.error || 'Failed to update availability');
            }
        } catch (err) {
            alert(err.message);
        } finally {
            setTogglingId(null);
        }
    };

    // ── Order actions ─────────────────────────────────────────────────────────
    const handleOrderAction = async (orderId, action) => {
        setActioningId(orderId + action);
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/orders/${orderId}/${action}`, {
                method: action === 'assign' ? 'PUT' : 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `Failed to ${action} order`);
            
            // Local state update
            setOrders(prev => prev.map(o =>
                o.id === orderId ? { ...o, status: data.new_status || o.status } : o
            ));
            
            if (action === 'accept') setPendingCount(prev => Math.max(0, prev - 1));
            
            // Full refresh for key transitions to ensure dashboard reflects latest server state
            if (action === 'ready' || action === 'preparing' || action === 'accept') {
                await fetchOrders(restaurant.id);
            }
        } catch (err) {
            alert(err.message || `Error performing ${action}`);
        } finally {
            setActioningId(null);
        }
    };

    const fetchAvailableRiders = async () => {
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/orders/available-riders`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (res.ok) setAvailableRiders(data);
        } catch (err) {
            console.error('Fetch riders error:', err);
        }
    };

    const handleAssignRider = async (riderId) => {
        setAssigningLoading(true);
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/orders/${selectedOrderId}/assign`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ riderId })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            
            setOrders(prev => prev.map(o => o.id === selectedOrderId ? { ...o, status: 'assigned_to_rider' } : o));
            setShowAssignModal(false);
            alert('Rider assigned successfully!');
        } catch (err) {
            alert(err.message);
        } finally {
            setAssigningLoading(false);
        }
    };

    // ── Add food ──────────────────────────────────────────────────────────────
    const handleAddFood = async (e) => {
        e.preventDefault();
        setAddingFood(true);
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/food/vendor`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({
                    name: foodData.name,
                    description: foodData.description,
                    price: parseFloat(foodData.price),
                    weight: parseFloat(foodData.weight)
                })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to add food');
            setFoodData({ name: '', description: '', price: '', weight: '' });
            setShowAddForm(false);
            fetchFoodItems(restaurant.id);
        } catch (err) {
            alert(err.message);
        } finally {
            setAddingFood(false);
        }
    };

    // ── Restaurant registration ───────────────────────────────────────────────
    const handleNext = (e) => { e.preventDefault(); setStep(p => p + 1); };
    const handlePrev = () => setStep(p => p - 1);

    const handleRestaurantSubmit = async (e) => {
        e.preventDefault();
        try {
            const token = await getAuthToken();
            const { restaurant_name, cuisine_type, address, city, state, pincode, fssai_number,
                opening_time, closing_time, owner_name, owner_phone, owner_email,
                fssai_doc_url, trade_doc_url, restaurant_cover } = formData;
            const res = await fetch(`${VITE_API_BASE_URL}/vendor/restaurants`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ restaurant_name, cuisine_type, address, city, state, pincode, fssai_number,
                    opening_time, closing_time, owner_name, owner_phone, owner_email,
                    fssai_doc_url, trade_doc_url, restaurant_cover })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to submit');
            alert('Restaurant application submitted! Awaiting admin approval.');
            await fetchMyRestaurant();
            setView('dashboard');
        } catch (err) {
            alert(err.message);
        }
    };

    // ── Loading ───────────────────────────────────────────────────────────────
    if (loading) return (
        <div style={{ minHeight: '100vh', background: '#0f0f0f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ color: '#ea5f07', fontSize: '1.1rem', fontWeight: 600 }}>Loading Vendor Dashboard…</div>
        </div>
    );

    // ── Registration form ─────────────────────────────────────────────────────
    if (view === 'register') {
        const fd = formData;
        return (
            <div style={{ minHeight: '100vh', background: '#0f0f0f', padding: '40px 20px' }}>
                <div style={{ maxWidth: '680px', margin: '0 auto' }}>
                    <button onClick={() => setView('dashboard')}
                        style={{ background: 'none', border: '1px solid #333', color: '#aaa', borderRadius: '8px', padding: '8px 16px', cursor: 'pointer', marginBottom: '28px', fontSize: '0.9rem' }}>
                        ← Back
                    </button>
                    <div style={{ background: '#1a1a1a', borderRadius: '16px', padding: '36px', border: '1px solid #2a2a2a' }}>
                        <h2 style={{ color: '#ea5f07', marginTop: 0, marginBottom: '6px', fontSize: '1.5rem' }}>Register Your Restaurant</h2>
                        <p style={{ color: '#666', marginBottom: '24px', fontSize: '0.9rem' }}>Step {step} of 8</p>
                        <div style={{ background: '#2a2a2a', height: '6px', borderRadius: '3px', marginBottom: '28px' }}>
                            <div style={{ background: '#ea5f07', height: '100%', width: `${(step / 8) * 100}%`, borderRadius: '3px', transition: '0.3s' }} />
                        </div>
                        <form onSubmit={step === 8 ? handleRestaurantSubmit : handleNext} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {step === 1 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>Basic Restaurant Details</h4>
                                <RegInput label="Restaurant Name" value={fd.restaurant_name} onChange={v => setFormData({...fd, restaurant_name: v})} required />
                                <RegSelect label="Restaurant Type" value={fd.restaurant_type} onChange={v => setFormData({...fd, restaurant_type: v})} options={['Restaurant','Cloud Kitchen','Home Chef']} />
                                <RegInput label="Cuisine Type" placeholder="e.g. Indian, Chinese" value={fd.cuisine_type} onChange={v => setFormData({...fd, cuisine_type: v})} required />
                                <RegTextarea label="Description" value={fd.description} onChange={v => setFormData({...fd, description: v})} required />
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                    <RegInput type="time" label="Opening Time" value={fd.opening_time} onChange={v => setFormData({...fd, opening_time: v})} required />
                                    <RegInput type="time" label="Closing Time" value={fd.closing_time} onChange={v => setFormData({...fd, closing_time: v})} required />
                                </div>
                                <RegInput type="number" label="Avg Prep Time (minutes)" value={fd.prep_time} onChange={v => setFormData({...fd, prep_time: v})} required min="5" max="120" />
                            </>)}
                            {step === 2 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>Restaurant Address</h4>
                                <RegInput label="Address" value={fd.address} onChange={v => setFormData({...fd, address: v})} required />
                                <RegInput label="City" value={fd.city} onChange={v => setFormData({...fd, city: v})} required />
                                <RegInput label="State" value={fd.state} onChange={v => setFormData({...fd, state: v})} required />
                                <RegInput label="Pincode" value={fd.pincode} onChange={v => setFormData({...fd, pincode: v})} required pattern="\d{6}" />
                                <RegInput type="number" label="Service Radius (km)" value={fd.service_radius} onChange={v => setFormData({...fd, service_radius: v})} required min="1" max="20" />
                            </>)}
                            {step === 3 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>Vendor / Owner Details</h4>
                                <RegInput label="Full Name" value={fd.owner_name} onChange={v => setFormData({...fd, owner_name: v})} required />
                                <RegInput label="Mobile Number" value={fd.owner_phone} onChange={v => setFormData({...fd, owner_phone: v})} required pattern="\d{10}" />
                                <RegInput type="email" label="Email" value={fd.owner_email} onChange={v => setFormData({...fd, owner_email: v})} required />
                                <RegInput label="Owner Address" value={fd.owner_address} onChange={v => setFormData({...fd, owner_address: v})} required />
                            </>)}
                            {step === 4 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>FSSAI License</h4>
                                <RegInput label="License Number (14 digits)" value={fd.fssai_number} onChange={v => setFormData({...fd, fssai_number: v})} required pattern="\d{14}" />
                                <RegSelect label="License Type" value={fd.fssai_type} onChange={v => setFormData({...fd, fssai_type: v})} options={['Basic','State','Central']} />
                                <RegInput type="date" label="Expiry Date" value={fd.fssai_expiry} onChange={v => setFormData({...fd, fssai_expiry: v})} required />
                                <RegInput type="url" label="FSSAI Certificate URL" value={fd.fssai_doc_url} onChange={v => setFormData({...fd, fssai_doc_url: v})} required />
                            </>)}
                            {step === 5 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>Trade License</h4>
                                <RegInput label="Trade License Number" value={fd.trade_license_number} onChange={v => setFormData({...fd, trade_license_number: v})} required />
                                <RegInput label="Issuing Authority" value={fd.trade_authority} onChange={v => setFormData({...fd, trade_authority: v})} required />
                                <RegInput type="date" label="Expiry Date" value={fd.trade_license_expiry} onChange={v => setFormData({...fd, trade_license_expiry: v})} required />
                                <RegInput type="url" label="Trade License URL" value={fd.trade_doc_url} onChange={v => setFormData({...fd, trade_doc_url: v})} required />
                            </>)}
                            {step === 6 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>Restaurant Media</h4>
                                <RegInput type="url" label="Restaurant Logo URL" value={fd.restaurant_logo} onChange={v => setFormData({...fd, restaurant_logo: v})} required />
                                <RegInput type="url" label="Restaurant Cover URL" value={fd.restaurant_cover} onChange={v => setFormData({...fd, restaurant_cover: v})} required />
                                <RegInput type="url" label="Kitchen Photo URL (optional)" value={fd.kitchen_photo} onChange={v => setFormData({...fd, kitchen_photo: v})} />
                            </>)}
                            {step === 7 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>Food Information</h4>
                                <RegSelect label="Food Category" value={fd.food_category} onChange={v => setFormData({...fd, food_category: v})} options={['Veg','Non-Veg','Both']} />
                                <RegInput label="Allergen Info (optional)" value={fd.allergen_info} onChange={v => setFormData({...fd, allergen_info: v})} />
                                <RegInput label="Cooking Oil Type (optional)" value={fd.cooking_oil_type} onChange={v => setFormData({...fd, cooking_oil_type: v})} />
                            </>)}
                            {step === 8 && (<>
                                <h4 style={{ color: '#fff', marginTop: 0 }}>Agreement</h4>
                                <label style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '16px', background: '#2a2a2a', borderRadius: '10px', border: '1px solid #3a3a3a', cursor: 'pointer' }}>
                                    <input type="checkbox" checked={fd.agreement_checked} onChange={e => setFormData({...fd, agreement_checked: e.target.checked})} required style={{ width: '18px', height: '18px', marginTop: '2px', accentColor: '#ea5f07' }} />
                                    <span style={{ color: '#ccc', fontSize: '0.9rem', lineHeight: '1.5' }}>I confirm that the information provided is accurate and I agree to the NutriKart vendor policies.</span>
                                </label>
                            </>)}
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', marginTop: '8px' }}>
                                {step > 1
                                    ? <button type="button" onClick={handlePrev} style={btnStyle('#2a2a2a', '#ccc')}>← Previous</button>
                                    : <div />
                                }
                                {step < 8
                                    ? <button type="submit" style={btnStyle('#ea5f07', '#fff')}>Next →</button>
                                    : <button type="submit" disabled={!fd.agreement_checked} style={btnStyle('#ea5f07', '#fff', !fd.agreement_checked)}>Submit Application</button>
                                }
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        );
    }

    // ── Dashboard ─────────────────────────────────────────────────────────────
    const isApproved = restaurant?.status === 'approved';

    return (
        <div style={{ minHeight: '100vh', background: '#0f0f0f', color: '#fff', fontFamily: 'system-ui, -apple-system, sans-serif' }}>

            {/* Top Bar */}
            <div style={{ borderBottom: '1px solid #1e1e1e', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '68px', background: '#111' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.4rem', fontWeight: 800, letterSpacing: '-0.5px' }}>
                        <span style={{ color: '#ea5f07' }}>Nutri</span>Kart
                    </span>
                    <span style={{ color: '#444', fontSize: '1.1rem' }}>|</span>
                    <span style={{ color: '#666', fontSize: '0.9rem', fontWeight: 500 }}>Vendor Portal</span>
                </div>
                {restaurant && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {pendingCount > 0 && (
                            <div style={{ background: '#ea5f07', color: '#fff', borderRadius: '20px', padding: '3px 10px', fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px' }}>
                                🔔 {pendingCount} new order{pendingCount > 1 ? 's' : ''}
                            </div>
                        )}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: isApproved ? '#22c55e' : '#f59e0b' }} />
                            <span style={{ color: '#888', fontSize: '0.85rem' }}>
                                {restaurant.name} — {restaurant.address || 'Hyderabad'} &nbsp;·&nbsp;
                                <span style={{ color: isApproved ? '#22c55e' : '#f59e0b', fontWeight: 600, textTransform: 'capitalize' }}>
                                    {restaurant.status}
                                </span>
                            </span>
                        </div>
                    </div>
                )}
            </div>

            <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '36px 24px' }}>

                {/* No Restaurant */}
                {!restaurant ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', textAlign: 'center', gap: '24px' }}>
                        <div style={{ width: '80px', height: '80px', borderRadius: '20px', background: '#1a1a1a', border: '1px solid #2a2a2a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontSize: '2.5rem' }}>🏪</span>
                        </div>
                        <div>
                            <h2 style={{ margin: '0 0 8px', fontSize: '1.5rem', color: '#fff' }}>No Restaurant Yet</h2>
                            <p style={{ color: '#666', margin: 0, maxWidth: '360px' }}>Register your restaurant to start managing your menu and orders.</p>
                        </div>
                        <button onClick={() => setView('register')}
                            style={{ background: '#ea5f07', color: '#fff', border: 'none', borderRadius: '10px', padding: '14px 32px', fontSize: '1rem', fontWeight: 700, cursor: 'pointer' }}>
                            + Register Restaurant
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Pending / Rejected Notice */}
                        {!isApproved && (
                            <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '14px', padding: '28px 32px', marginBottom: '32px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                                <span style={{ fontSize: '2.5rem' }}>{restaurant.status === 'pending' ? '⏳' : '❌'}</span>
                                <div>
                                    <h3 style={{ margin: '0 0 6px', color: '#fff', fontSize: '1.1rem' }}>
                                        {restaurant.status === 'pending' ? 'Application Under Review' : 'Application Rejected'}
                                    </h3>
                                    <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
                                        {restaurant.status === 'pending'
                                            ? 'Our team is reviewing your restaurant details. You\'ll be notified once approved.'
                                            : 'Your application was rejected. Please update your details and resubmit.'}
                                    </p>
                                    {restaurant.status === 'rejected' && (
                                        <button onClick={() => setView('register')} style={{ marginTop: '14px', background: '#ea5f07', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 20px', fontWeight: 600, cursor: 'pointer' }}>
                                            Edit &amp; Resubmit
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Tabs */}
                        {isApproved && (
                            <>
                                <div style={{ display: 'flex', gap: '0', background: '#1a1a1a', borderRadius: '14px', padding: '6px', marginBottom: '32px', border: '1px solid #2a2a2a', width: 'fit-content', position: 'relative' }}>
                                    {[
                                        { key: 'items',  label: 'Menu Items',     Icon: IconItems  },
                                        { key: 'orders', label: `Orders${pendingCount > 0 ? ` (${pendingCount} new)` : ''}`, Icon: IconOrders },
                                    ].map(tab => (
                                        <button
                                            key={tab.key}
                                            onClick={() => setActiveTab(tab.key)}
                                            style={{
                                                display: 'flex', alignItems: 'center', gap: '8px',
                                                padding: '11px 28px', borderRadius: '10px', border: 'none',
                                                cursor: 'pointer', fontWeight: 700, fontSize: '0.93rem',
                                                transition: 'all 0.2s',
                                                background: activeTab === tab.key ? '#ea5f07' : 'transparent',
                                                color:      activeTab === tab.key ? '#fff'    : '#666',
                                            }}
                                        >
                                            <tab.Icon />
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                {/* ═══════════════════════════════════
                                    ITEMS TAB
                                ═══════════════════════════════════ */}
                                {activeTab === 'items' && (
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                                            <div>
                                                <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Menu Items</h2>
                                                <p style={{ margin: '4px 0 0', color: '#555', fontSize: '0.85rem' }}>
                                                    {foodItems.length} item{foodItems.length !== 1 ? 's' : ''} · Toggle availability for each item
                                                </p>
                                            </div>
                                            <div style={{ display: 'flex', gap: '10px' }}>
                                                <button onClick={() => fetchFoodItems(restaurant.id)} style={iconBtnStyle}>
                                                    <IconRefresh /> Refresh
                                                </button>
                                                <button onClick={() => setShowAddForm(v => !v)} style={primaryBtnStyle}>
                                                    <IconPlus /> Add Item
                                                </button>
                                            </div>
                                        </div>

                                        {/* Add form */}
                                        {showAddForm && (
                                            <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '14px', padding: '28px', marginBottom: '24px' }}>
                                                <h3 style={{ margin: '0 0 20px', fontSize: '1.05rem', color: '#ea5f07' }}>New Menu Item</h3>
                                                <form onSubmit={handleAddFood}>
                                                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '14px', marginBottom: '14px' }}>
                                                        <FormField label="Item Name" value={foodData.name} onChange={v => setFoodData({...foodData, name: v})} required placeholder="e.g. Chicken Biryani" />
                                                        <FormField label="Price (₹)" type="number" value={foodData.price} onChange={v => setFoodData({...foodData, price: v})} required placeholder="299" step="0.01" min="0" />
                                                        <FormField label="Weight (g)" type="number" value={foodData.weight} onChange={v => setFoodData({...foodData, weight: v})} required placeholder="350" min="0" />
                                                    </div>
                                                    <FormField label="Description" value={foodData.description} onChange={v => setFoodData({...foodData, description: v})} placeholder="Brief description of the dish…" />
                                                    <div style={{ display: 'flex', gap: '10px', marginTop: '18px', justifyContent: 'flex-end' }}>
                                                        <button type="button" onClick={() => setShowAddForm(false)} style={iconBtnStyle}>Cancel</button>
                                                        <button type="submit" disabled={addingFood} style={primaryBtnStyle}>
                                                            {addingFood ? 'Adding…' : '+ Add Item'}
                                                        </button>
                                                    </div>
                                                </form>
                                            </div>
                                        )}

                                        {/* Items list */}
                                        {itemsLoading ? (
                                            <div style={{ display: 'grid', gap: '12px' }}>
                                                {[1,2,3].map(n => <div key={n} style={{ height: '90px', background: '#1a1a1a', borderRadius: '12px' }} />)}
                                            </div>
                                        ) : foodItems.length === 0 ? (
                                            <EmptyState icon={<IconPackage />} title="No items yet" desc="Add your first menu item to get started." />
                                        ) : (
                                            <div style={{ display: 'grid', gap: '12px' }}>
                                                {foodItems.map(item => {
                                                    const available = item.is_available ?? true;
                                                    const count = orderCounts[item.id] ?? 0;
                                                    return (
                                                        <div key={item.id} style={{
                                                            background: '#1a1a1a',
                                                            border: `1px solid ${available ? '#2a2a2a' : '#3a1a1a'}`,
                                                            borderRadius: '12px', padding: '18px 22px',
                                                            display: 'flex', alignItems: 'center', gap: '20px',
                                                            opacity: available ? 1 : 0.65,
                                                            transition: 'all 0.2s'
                                                        }}>
                                                            {/* Availability toggle */}
                                                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', minWidth: '64px' }}>
                                                                <label style={{ position: 'relative', cursor: 'pointer' }}>
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={available}
                                                                        disabled={togglingId === item.id}
                                                                        onChange={() => handleToggleAvailability(item)}
                                                                        style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
                                                                    />
                                                                    <div style={{
                                                                        width: '44px', height: '24px', borderRadius: '12px',
                                                                        background: available ? '#22c55e' : '#333',
                                                                        transition: 'background 0.25s',
                                                                        position: 'relative',
                                                                        cursor: togglingId === item.id ? 'wait' : 'pointer'
                                                                    }}>
                                                                        <div style={{
                                                                            position: 'absolute', top: '3px',
                                                                            left: available ? '23px' : '3px',
                                                                            width: '18px', height: '18px',
                                                                            borderRadius: '50%', background: '#fff',
                                                                            transition: 'left 0.25s',
                                                                            boxShadow: '0 1px 4px rgba(0,0,0,0.4)'
                                                                        }} />
                                                                    </div>
                                                                </label>
                                                                <span style={{ fontSize: '0.68rem', color: available ? '#22c55e' : '#666', fontWeight: 700, textTransform: 'uppercase' }}>
                                                                    {togglingId === item.id ? '…' : available ? 'Active' : 'Off'}
                                                                </span>
                                                            </div>

                                                            {/* Item info */}
                                                            <div style={{ flex: 1 }}>
                                                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                                                                    <span style={{ fontWeight: 700, fontSize: '1rem', color: '#fff' }}>{item.name}</span>
                                                                    {item.description && <span style={{ color: '#555', fontSize: '0.8rem' }}>{item.description}</span>}
                                                                </div>
                                                                <div style={{ display: 'flex', gap: '16px', marginTop: '6px', flexWrap: 'wrap' }}>
                                                                    <span style={{ fontSize: '0.75rem', color: '#555', fontWeight: 600 }}>{item.weight}g</span>
                                                                    {item.nutrients?.calories != null && <span style={{ fontSize: '0.75rem', color: '#555', fontWeight: 600 }}>{item.nutrients.calories} cal</span>}
                                                                    {item.nutrients?.protein  != null && <span style={{ fontSize: '0.75rem', color: '#22c55e', fontWeight: 600 }}>{item.nutrients.protein}g protein</span>}
                                                                </div>
                                                            </div>

                                                            {/* Order count badge */}
                                                            <div style={{ textAlign: 'center', minWidth: '70px' }}>
                                                                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: count > 0 ? '#ea5f07' : '#333' }}>{count}</div>
                                                                <div style={{ fontSize: '0.68rem', color: '#555', fontWeight: 600, textTransform: 'uppercase' }}>Orders</div>
                                                            </div>

                                                            {/* Price */}
                                                            <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#ea5f07', whiteSpace: 'nowrap', minWidth: '56px', textAlign: 'right' }}>₹{item.price}</span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* ═══════════════════════════════════
                                    ORDERS TAB
                                ═══════════════════════════════════ */}
                                {activeTab === 'orders' && (
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                                            <div>
                                                <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800 }}>Incoming Orders</h2>
                                                <p style={{ margin: '4px 0 0', color: '#555', fontSize: '0.85rem' }}>
                                                    {orders.length} total · {pendingCount} awaiting acceptance · auto-refreshes every 30s
                                                </p>
                                            </div>
                                            <button onClick={() => fetchOrders(restaurant.id)} style={iconBtnStyle}>
                                                <IconRefresh /> Refresh
                                            </button>
                                        </div>

                                        {ordersLoading ? (
                                            <div style={{ display: 'grid', gap: '14px' }}>
                                                {[1,2,3].map(n => <div key={n} style={{ height: '130px', background: '#1a1a1a', borderRadius: '12px' }} />)}
                                            </div>
                                        ) : orders.length === 0 ? (
                                            <EmptyState icon={<IconOrders />} title="No orders yet" desc="Customer orders will appear here in real time." />
                                        ) : (
                                            <div style={{ display: 'grid', gap: '14px' }}>
                                                {orders.map(order => {
                                                    const sc = STATUS_META[order.status] || STATUS_META.placed;
                                                    const isNew = order.status === 'placed';
                                                    const isConfirmed = order.status === 'confirmed';
                                                    return (
                                                        <div key={order.id} style={{
                                                            background: '#1a1a1a',
                                                            border: `1px solid ${isNew ? '#3a2a10' : '#2a2a2a'}`,
                                                            borderRadius: '14px', padding: '20px 24px',
                                                            boxShadow: isNew ? '0 0 0 1px #ea5f0720' : 'none',
                                                            transition: 'all 0.2s'
                                                        }}>
                                                            {/* Order header */}
                                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                                                                <div>
                                                                    <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#fff' }}>
                                                                        Order #{String(order.id || '').toUpperCase().slice(-6)}
                                                                    </span>
                                                                    <span style={{ color: '#555', fontSize: '0.8rem', marginLeft: '10px' }}>
                                                                        {order.created_at ? new Date(order.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                                                                    </span>
                                                                </div>
                                                                <span style={{ padding: '4px 12px', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, background: sc.bg, color: sc.text, display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: sc.dot, display: 'inline-block' }} />
                                                                    {sc.label}
                                                                </span>
                                                            </div>

                                                            {/* Customer info */}
                                                            {order.customer && (
                                                                <div style={{ display: 'flex', gap: '16px', marginBottom: '12px', padding: '10px 14px', background: '#111', borderRadius: '8px', flexWrap: 'wrap' }}>
                                                                    <span style={{ fontSize: '0.82rem', color: '#888' }}>👤 <strong style={{ color: '#ccc' }}>{order.customer.full_name || 'Customer'}</strong></span>
                                                                    {order.customer.phone_number && <span style={{ fontSize: '0.82rem', color: '#888' }}>📞 {order.customer.phone_number}</span>}
                                                                </div>
                                                            )}

                                                            {/* Order items */}
                                                            {order.order_items && order.order_items.length > 0 && (
                                                                <div style={{ marginBottom: '14px' }}>
                                                                    <div style={{ fontSize: '0.78rem', color: '#555', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.05em' }}>Items Ordered</div>
                                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                                        {order.order_items.map(oi => (
                                                                            <div key={oi.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: '#222', borderRadius: '6px' }}>
                                                                                <span style={{ fontSize: '0.87rem', color: '#ddd' }}>
                                                                                    <span style={{ color: '#ea5f07', fontWeight: 700 }}>×{oi.quantity}</span> &nbsp;{oi.food_items?.name || 'Item'}
                                                                                    {oi.food_items?.weight && <span style={{ color: '#555', fontSize: '0.75rem' }}> ({oi.food_items.weight}g)</span>}
                                                                                </span>
                                                                                <span style={{ fontSize: '0.85rem', color: '#fff', fontWeight: 600 }}>₹{(oi.price * oi.quantity).toFixed(2)}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Footer: total + actions */}
                                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                                                                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                                                    <span style={{ color: '#666', fontSize: '0.82rem' }}>{order.payment_type || 'COD'}</span>
                                                                    <span style={{ fontWeight: 800, fontSize: '1.05rem', color: '#ea5f07' }}>₹{Number(order.total_amount || 0).toFixed(2)}</span>
                                                                </div>

                                                                {/* Action buttons */}
                                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                                    {isNew && (
                                                                        <>
                                                                            <button
                                                                                disabled={!!actioningId}
                                                                                onClick={() => handleOrderAction(order.id, 'reject')}
                                                                                style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#1f0a0a', color: '#f87171', border: '1px solid #3a1515', borderRadius: '8px', padding: '8px 16px', fontWeight: 700, fontSize: '0.83rem', cursor: actioningId ? 'wait' : 'pointer' }}>
                                                                                <IconX /> Reject
                                                                            </button>
                                                                            <button
                                                                                disabled={!!actioningId}
                                                                                onClick={() => handleOrderAction(order.id, 'accept')}
                                                                                style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#052015', color: '#4ade80', border: '1px solid #153525', borderRadius: '8px', padding: '8px 16px', fontWeight: 700, fontSize: '0.83rem', cursor: actioningId ? 'wait' : 'pointer' }}>
                                                                                <IconCheck /> Accept
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                    {order.status === 'confirmed' && (
                                                                        <button
                                                                            disabled={!!actioningId}
                                                                            onClick={() => handleOrderAction(order.id, 'preparing')}
                                                                            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#0c4a6e', color: '#7dd3fc', border: '1px solid #082f49', borderRadius: '8px', padding: '8px 16px', fontWeight: 700, fontSize: '0.83rem', cursor: actioningId ? 'wait' : 'pointer' }}>
                                                                            <IconCook /> Start Cooking
                                                                        </button>
                                                                    )}
                                                                    {order.status === 'preparing' && (
                                                                        <button
                                                                            disabled={!!actioningId}
                                                                            onClick={() => handleOrderAction(order.id, 'ready')}
                                                                            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#1a1000', color: '#fbbf24', border: '1px solid #3a2a05', borderRadius: '8px', padding: '8px 16px', fontWeight: 700, fontSize: '0.83rem', cursor: actioningId ? 'wait' : 'pointer' }}>
                                                                            <IconCheck /> Mark Ready
                                                                        </button>
                                                                    )}
                                                                    {order.status === 'ready_for_pickup' && (
                                                                        <button
                                                                            disabled={!!actioningId}
                                                                            onClick={() => {
                                                                                setSelectedOrderId(order.id);
                                                                                fetchAvailableRiders();
                                                                                setShowAssignModal(true);
                                                                            }}
                                                                            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#ea5f07', color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 16px', fontWeight: 700, fontSize: '0.83rem', cursor: 'pointer' }}>
                                                                            🚚 Assign to Delivery Partner
                                                                        </button>
                                                                    )}
                                                                    {order.status === 'assigned_to_rider' && (
                                                                        <span style={{ fontSize: '0.8rem', color: '#888', fontStyle: 'italic' }}>Rider assigned. Awaiting pickup.</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </>
                )}
            </div>

            {/* Rider Assignment Modal */}
            {showAssignModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: '20px', padding: '32px', width: '100%', maxWidth: '440px', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                            <h3 style={{ margin: 0, color: '#ea5f07', fontSize: '1.25rem', fontWeight: 800 }}>Select Delivery Partner</h3>
                            <button onClick={() => setShowAssignModal(false)} style={{ background: 'none', border: 'none', color: '#666', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '300px', overflowY: 'auto', paddingRight: '10px' }}>
                            {availableRiders.length === 0 ? (
                                <p style={{ color: '#555', textAlign: 'center', padding: '20px' }}>No active riders available.</p>
                            ) : availableRiders.map(rider => (
                                <div key={rider.id} 
                                     onClick={() => handleAssignRider(rider.id)}
                                     style={{ 
                                         background: '#111', border: '1px solid #2a2a2a', borderRadius: '12px', padding: '16px', 
                                         cursor: assigningLoading ? 'wait' : 'pointer', transition: 'all 0.2s',
                                         display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                                     }}
                                     onMouseEnter={(e) => e.currentTarget.style.borderColor = '#ea5f07'}
                                     onMouseLeave={(e) => e.currentTarget.style.borderColor = '#2a2a2a'}
                                >
                                    <div>
                                        <div style={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>{rider.full_name}</div>
                                        <div style={{ color: '#666', fontSize: '0.8rem' }}>📞 {rider.phone_number}</div>
                                    </div>
                                    <div style={{ color: '#ea5f07', fontWeight: 700, fontSize: '0.8rem' }}>SELECT →</div>
                                </div>
                            ))}
                        </div>
                        
                        {assigningLoading && (
                            <p style={{ textAlign: 'center', color: '#ea5f07', fontSize: '0.85rem', marginTop: '16px', fontWeight: 600 }}>Assigning rider...</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// ── Helper components ─────────────────────────────────────────────────────────
function EmptyState({ icon, title, desc }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', gap: '16px', color: '#444' }}>
            {icon}
            <div style={{ textAlign: 'center' }}>
                <p style={{ margin: '0 0 6px', fontWeight: 700, color: '#666', fontSize: '1rem' }}>{title}</p>
                <p style={{ margin: 0, color: '#444', fontSize: '0.85rem' }}>{desc}</p>
            </div>
        </div>
    );
}

function FormField({ label, type = 'text', value, onChange, required, placeholder, step, min }) {
    return (
        <div>
            <label style={{ display: 'block', color: '#666', fontSize: '0.78rem', fontWeight: 600, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</label>
            <input
                type={type} value={value} required={required} placeholder={placeholder} step={step} min={min}
                onChange={e => onChange(e.target.value)}
                style={{ width: '100%', background: '#111', border: '1px solid #2a2a2a', borderRadius: '8px', padding: '10px 14px', color: '#fff', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
            />
        </div>
    );
}

function RegInput({ label, type = 'text', value, onChange, required, placeholder, pattern, min, max }) {
    return (
        <div>
            <label style={{ display: 'block', color: '#888', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>{label}</label>
            <input type={type} value={value} required={required} placeholder={placeholder} pattern={pattern} min={min} max={max}
                onChange={e => onChange(e.target.value)}
                style={{ width: '100%', background: '#111', border: '1px solid #2a2a2a', borderRadius: '8px', padding: '10px 14px', color: '#fff', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}
            />
        </div>
    );
}

function RegTextarea({ label, value, onChange, required }) {
    return (
        <div>
            <label style={{ display: 'block', color: '#888', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>{label}</label>
            <textarea value={value} required={required} onChange={e => onChange(e.target.value)} rows={3}
                style={{ width: '100%', background: '#111', border: '1px solid #2a2a2a', borderRadius: '8px', padding: '10px 14px', color: '#fff', fontSize: '0.9rem', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
            />
        </div>
    );
}

function RegSelect({ label, value, onChange, options }) {
    return (
        <div>
            <label style={{ display: 'block', color: '#888', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>{label}</label>
            <select value={value} onChange={e => onChange(e.target.value)}
                style={{ width: '100%', background: '#111', border: '1px solid #2a2a2a', borderRadius: '8px', padding: '10px 14px', color: '#fff', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' }}>
                {options.map(o => <option key={o}>{o}</option>)}
            </select>
        </div>
    );
}

// ── Style helpers ─────────────────────────────────────────────────────────────
const primaryBtnStyle = {
    display: 'flex', alignItems: 'center', gap: '7px',
    background: '#ea5f07', color: '#fff', border: 'none',
    borderRadius: '9px', padding: '10px 20px', fontWeight: 700,
    fontSize: '0.88rem', cursor: 'pointer',
};

const iconBtnStyle = {
    display: 'flex', alignItems: 'center', gap: '7px',
    background: '#1a1a1a', color: '#888', border: '1px solid #2a2a2a',
    borderRadius: '9px', padding: '10px 18px', fontWeight: 600,
    fontSize: '0.88rem', cursor: 'pointer',
};

function btnStyle(bg, color, disabled = false) {
    return {
        background: bg, color, border: 'none', borderRadius: '9px',
        padding: '11px 24px', fontWeight: 700, fontSize: '0.9rem',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
    };
}
