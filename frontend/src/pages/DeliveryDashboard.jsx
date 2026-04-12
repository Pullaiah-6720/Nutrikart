import { useState, useEffect, useRef } from 'react';
import { VITE_API_BASE_URL, getAuthToken } from '../services/api';
import { 
    Truck, 
    CheckCircle, 
    XCircle, 
    Clock, 
    MapPin, 
    Phone, 
    Package, 
    RefreshCw,
    AlertCircle,
    Store,
    Bell,
    Navigation
} from 'lucide-react';

const STATUS_STEPS = [
    { key: 'assigned_to_rider', label: 'Assigned', icon: '🛵' },
    { key: 'picked_up',         label: 'Picked Up', icon: '📦' },
    { key: 'out_for_delivery',  label: 'On the Way', icon: '⚡' },
    { key: 'delivered',         label: 'Delivered', icon: '✅' },
];

function StatusStepper({ status }) {
    const currentIdx = STATUS_STEPS.findIndex(s => s.key === status);
    return (
        <div className="flex items-center gap-0 mb-6 mt-2 w-full">
            {STATUS_STEPS.map((step, idx) => {
                const done = idx <= currentIdx;
                const active = idx === currentIdx;
                return (
                    <div key={step.key} className="flex items-center flex-1 min-w-0">
                        <div className="flex flex-col items-center flex-shrink-0">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black border-2 transition-all ${
                                active ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-200 scale-110' :
                                done   ? 'bg-green-500 border-green-500 text-white' :
                                         'bg-gray-100 border-gray-200 text-gray-400'
                            }`}>
                                {step.icon}
                            </div>
                            <span className={`text-[9px] font-black mt-1 uppercase tracking-tight text-center leading-tight ${
                                active ? 'text-orange-600' : done ? 'text-green-600' : 'text-gray-400'
                            }`}>{step.label}</span>
                        </div>
                        {idx < STATUS_STEPS.length - 1 && (
                            <div className={`h-0.5 flex-1 mx-1 rounded transition-all ${
                                idx < currentIdx ? 'bg-green-400' : 'bg-gray-200'
                            }`} />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export default function DeliveryDashboard() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('All');
    const [counts, setCounts] = useState({ delivered: 0, undelivered: 0 });
    const [newOrderIds, setNewOrderIds] = useState(new Set()); // track freshly appeared orders
    const prevOrderIdsRef = useRef(new Set());

    useEffect(() => {
        fetchOrders();
        const interval = setInterval(fetchOrders, 30000);
        return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const dCount = orders.filter(o => o.status === 'delivered').length;
        const uCount = orders.filter(o => o.status === 'undelivered').length;
        setCounts({ delivered: dCount, undelivered: uCount });

        // Detect newly appeared orders (not seen before)
        const currentIds = new Set(orders.map(o => o.id));
        const appeared = new Set([...currentIds].filter(id => !prevOrderIdsRef.current.has(id)));
        if (appeared.size > 0 && prevOrderIdsRef.current.size > 0) {
            setNewOrderIds(appeared);
            // Auto-clear the "new" highlight after 60 seconds
            setTimeout(() => setNewOrderIds(new Set()), 60000);
        }
        prevOrderIdsRef.current = currentIds;
    }, [orders]);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            setError(null);
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/delivery/orders`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) {
                const errMsg = data.error || data.details || 'Failed to fetch orders';
                console.error('Fetch Orders Error:', errMsg, data);
                setError(errMsg);
                return;
            }
            setOrders(data || []);
        } catch (err) {
            console.error('Fetch Orders Error:', err.message);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleAction = async (orderId, action) => {
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/delivery/order/${orderId}/${action}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || `Failed to ${action} order`);
            fetchOrders(); // immediate refresh
        } catch (err) {
            alert(err.message);
        }
    };

    const assignedOrders = orders.filter(o => o.status === 'assigned_to_rider');
    const filteredOrders = orders.filter(o => {
        if (filter === 'All') return true;
        if (filter === 'Active') return ['assigned_to_rider', 'picked_up', 'out_for_delivery'].includes(o.status);
        if (filter === 'Delivered') return o.status === 'delivered';
        if (filter === 'Undelivered') return o.status === 'undelivered';
        return true;
    });

    const statusColor = (status) => {
        switch (status) {
            case 'assigned_to_rider': return 'bg-orange-100 text-orange-700';
            case 'picked_up':         return 'bg-blue-100 text-blue-700';
            case 'out_for_delivery':  return 'bg-indigo-100 text-indigo-700';
            case 'delivered':         return 'bg-green-100 text-green-700';
            case 'undelivered':       return 'bg-red-100 text-red-700';
            default:                  return 'bg-gray-100 text-gray-600';
        }
    };

    const statusLabel = (status) => {
        switch (status) {
            case 'assigned_to_rider': return '🛵 Assigned to You';
            case 'picked_up':         return '📦 Picked Up';
            case 'out_for_delivery':  return '⚡ Out for Delivery';
            case 'delivered':         return '✅ Delivered';
            case 'undelivered':       return '❌ Undelivered';
            default:                  return status?.replace(/_/g, ' ');
        }
    };

    if (loading && orders.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                <div className="text-center animate-pulse">
                    <RefreshCw className="w-12 h-12 text-orange-600 animate-spin mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-gray-900">Loading Dashboard...</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-transparent pt-[20px] pb-20 px-4 md:px-8">
            <div className="max-w-6xl mx-auto">

                {/* ── HEADER ────────────────────────────────────────────── */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
                    <div className="flex items-center gap-4">
                        <div className="bg-orange-600 p-3 rounded-2xl shadow-lg shadow-orange-600/20">
                            <Truck className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-gray-900 leading-tight">Delivery Dashboard</h1>
                            <p className="text-sm text-gray-500 font-medium">Manage your assigned routes and orders</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Delivered Count */}
                        <div className="bg-white border border-green-100 rounded-2xl p-4 shadow-sm flex items-center gap-3 min-w-[140px]">
                            <div className="w-9 h-9 bg-green-50 rounded-full flex items-center justify-center text-green-600">
                                <CheckCircle className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Delivered</p>
                                <p className="text-xl font-black text-green-700">{counts.delivered}</p>
                            </div>
                        </div>

                        {/* Undelivered Count */}
                        <div className="bg-white border border-red-100 rounded-2xl p-4 shadow-sm flex items-center gap-3 min-w-[140px]">
                            <div className="w-9 h-9 bg-red-50 rounded-full flex items-center justify-center text-red-600">
                                <XCircle className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Failed</p>
                                <p className="text-xl font-black text-red-700">{counts.undelivered}</p>
                            </div>
                        </div>

                        {/* Refresh */}
                        <button
                            onClick={fetchOrders}
                            className="w-10 h-10 bg-white border border-gray-100 rounded-xl flex items-center justify-center text-orange-600 hover:bg-orange-50 transition-colors shadow-sm"
                            title="Refresh now"
                        >
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </header>

                {/* ── NEW ORDER ALERT BANNER ────────────────────────────── */}
                {assignedOrders.length > 0 && (
                    <div className="bg-orange-500 text-white rounded-2xl px-5 py-4 mb-6 flex items-center gap-4 shadow-lg shadow-orange-500/30 animate-pulse">
                        <Bell className="w-6 h-6 shrink-0" />
                        <div className="flex-1">
                            <p className="font-black text-base leading-tight">
                                🔔 You have {assignedOrders.length} new order{assignedOrders.length > 1 ? 's' : ''} assigned!
                            </p>
                            <p className="text-orange-100 text-xs mt-0.5 font-medium">
                                Go to the restaurant and accept to start delivery.
                            </p>
                        </div>
                        <span className="bg-white text-orange-600 font-black text-lg px-3 py-1 rounded-xl shadow-sm">
                            {assignedOrders.length}
                        </span>
                    </div>
                )}

                {/* ── ERROR BANNER ──────────────────────────────────────── */}
                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-bold text-red-700">Failed to load orders</p>
                            <p className="text-xs text-red-500 mt-1">{error}</p>
                        </div>
                        <button
                            onClick={fetchOrders}
                            className="ml-auto text-xs font-bold text-red-600 hover:text-red-700 border border-red-200 rounded-lg px-3 py-1"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* ── FILTER TABS ───────────────────────────────────────── */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center bg-white p-1 rounded-xl shadow-sm border border-gray-100">
                        {['All', 'Active', 'Delivered', 'Undelivered'].map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-5 py-2 rounded-lg text-sm font-bold transition-all ${
                                    filter === f
                                    ? 'bg-orange-600 text-white shadow-md'
                                    : 'text-gray-500 hover:bg-gray-50'
                                }`}
                            >
                                {f}
                                {f === 'Active' && assignedOrders.length > 0 && (
                                    <span className="ml-1.5 bg-white text-orange-600 text-[10px] font-black rounded-full w-4 h-4 inline-flex items-center justify-center">
                                        {assignedOrders.length}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    <span className="text-xs text-gray-400 font-medium">Auto-refreshes every 30s</span>
                </div>

                {/* ── ORDER CARDS ───────────────────────────────────────── */}
                {filteredOrders.length === 0 ? (
                    <div className="bg-white rounded-[32px] border-2 border-dashed border-gray-100 p-20 text-center shadow-lg shadow-gray-200/50">
                        <div className="w-24 h-24 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Truck className="w-12 h-12 text-orange-600 opacity-50" />
                        </div>
                        <h3 className="text-2xl font-black text-gray-900 mb-2">🚚 Waiting for orders...</h3>
                        <p className="text-gray-500 max-w-md mx-auto font-medium">
                            Your assigned deliveries will appear here. The vendor assigns you from their dashboard.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {filteredOrders.map(order => {
                            const isNew = newOrderIds.has(order.id);
                            const isAssigned = order.status === 'assigned_to_rider';
                            return (
                                <div
                                    key={order.id}
                                    className={`bg-white rounded-3xl border shadow-sm overflow-hidden transition-all group ${
                                        isNew || isAssigned
                                            ? 'border-orange-300 shadow-orange-100 ring-2 ring-orange-400/30'
                                            : 'border-gray-100 hover:shadow-xl hover:border-orange-100'
                                    }`}
                                >
                                    {/* NEW badge strip */}
                                    {isAssigned && (
                                        <div className="bg-orange-500 text-white text-[11px] font-black uppercase tracking-widest py-1.5 px-4 flex items-center gap-2">
                                            <Bell className="w-3.5 h-3.5" />
                                            New Order — Action Required
                                        </div>
                                    )}

                                    <div className="p-6">
                                        {/* Order header */}
                                        <div className="flex justify-between items-start mb-3">
                                            <div>
                                                <div className="flex items-center gap-2 mb-0.5">
                                                    <Package className="w-4 h-4 text-orange-500" />
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                                                        Order #{order.orderId}
                                                    </span>
                                                </div>
                                                <h4 className="text-xl font-black text-gray-900">{order.customerName}</h4>
                                                {order.customerPhone && (
                                                    <div className="flex items-center gap-1 mt-0.5">
                                                        <Phone className="w-3 h-3 text-gray-400" />
                                                        <span className="text-xs text-gray-500 font-semibold">{order.customerPhone}</span>
                                                    </div>
                                                )}
                                            </div>
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${statusColor(order.status)}`}>
                                                {statusLabel(order.status)}
                                            </span>
                                        </div>

                                        {/* Status stepper */}
                                        <StatusStepper status={order.status} />

                                        {/* ── PICKUP LOCATION (Restaurant) ── */}
                                        {order.restaurantName && (
                                            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-3 mb-3 flex items-start gap-3">
                                                <div className="w-8 h-8 bg-orange-100 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                                                    <Store className="w-4 h-4 text-orange-600" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[10px] font-black text-orange-500 uppercase tracking-widest">📍 Pickup Location</p>
                                                    <p className="text-sm font-black text-gray-900 truncate">{order.restaurantName}</p>
                                                    {order.restaurantAddress && (
                                                        <p className="text-xs text-gray-500 font-medium leading-snug mt-0.5">{order.restaurantAddress}</p>
                                                    )}
                                                </div>
                                            </div>
                                        )}

                                        {/* ── DELIVERY ADDRESS (Customer) ── */}
                                        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-3 mb-4 flex items-start gap-3">
                                            <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                                                <Navigation className="w-4 h-4 text-blue-600" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest">🏠 Delivery Address</p>
                                                <p className="text-sm font-bold text-gray-700 leading-snug">{order.address}</p>
                                            </div>
                                        </div>

                                        {/* Items */}
                                        <div className="flex items-center gap-2 mb-5">
                                            <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                                            <p className="text-sm font-semibold text-gray-500">
                                                {order.items.map(i => `${i.quantity}x ${i.name}`).join(' · ')}
                                            </p>
                                        </div>

                                        {/* Footer: Amount + Actions */}
                                        <div className="flex items-center justify-between pt-5 border-t border-gray-50">
                                            <div>
                                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Collect (COD)</p>
                                                <p className="text-2xl font-black text-gray-900">₹{order.totalAmount}</p>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                {/* ── ASSIGNED: accept + reject ── */}
                                                {order.status === 'assigned_to_rider' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleAction(order.id, 'reject')}
                                                            className="h-11 px-4 flex items-center justify-center rounded-2xl bg-red-50 text-red-600 font-bold text-xs hover:bg-red-100 transition-all border border-red-100"
                                                        >
                                                            Reject
                                                        </button>
                                                        <button
                                                            onClick={() => handleAction(order.id, 'accept')}
                                                            className="h-11 px-5 flex items-center justify-center rounded-2xl bg-orange-600 text-white font-black text-sm hover:bg-orange-700 transition-all shadow-lg shadow-orange-600/30 active:scale-95 gap-1.5"
                                                        >
                                                            <Store className="w-4 h-4" /> Accept & Pickup
                                                        </button>
                                                    </>
                                                )}

                                                {/* ── PICKED UP: start delivery ── */}
                                                {order.status === 'picked_up' && (
                                                    <button
                                                        onClick={() => handleAction(order.id, 'out-for-delivery')}
                                                        className="h-11 px-5 flex items-center justify-center rounded-2xl bg-indigo-600 text-white font-black text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/30 active:scale-95 gap-1.5"
                                                    >
                                                        <Navigation className="w-4 h-4" /> Start Delivery
                                                    </button>
                                                )}

                                                {/* ── OUT FOR DELIVERY: delivered / failed ── */}
                                                {order.status === 'out_for_delivery' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleAction(order.id, 'undelivered')}
                                                            className="h-11 px-4 flex items-center justify-center rounded-2xl bg-red-50 text-red-600 font-bold text-xs hover:bg-red-100 transition-all border border-red-100"
                                                        >
                                                            Failed ❌
                                                        </button>
                                                        <button
                                                            onClick={() => handleAction(order.id, 'delivered')}
                                                            className="h-11 px-5 flex items-center justify-center rounded-2xl bg-green-600 text-white font-black text-sm hover:bg-green-700 transition-all shadow-lg shadow-green-600/30 active:scale-95 gap-1.5"
                                                        >
                                                            <CheckCircle className="w-4 h-4" /> Mark Delivered
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Footer legend */}
                <div className="mt-12 flex items-center justify-center gap-8 py-6 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                        <span className="text-xs font-bold text-gray-400">Auto-refreshes every 30s</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-400"></div>
                        <span className="text-xs font-bold text-gray-400">COD — Collect cash at delivery</span>
                    </div>
                </div>

            </div>
        </div>
    );
}
