import { useState, useEffect } from 'react';
import { VITE_API_BASE_URL, getAuthToken } from '../services/api';
import { 
    Truck, 
    CheckCircle, 
    XCircle, 
    Clock, 
    MapPin, 
    Phone, 
    Package, 
    Filter,
    RefreshCw,
    AlertCircle
} from 'lucide-react';

export default function DeliveryDashboard() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All'); // All, Delivered, Undelivered
    const [counts, setCounts] = useState({ delivered: 0, undelivered: 0 });

    useEffect(() => {
        fetchOrders();
        // Mandatory 5-second auto-refresh for real-time order tracking
        const interval = setInterval(fetchOrders, 5000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        // Update counts whenever orders change
        const dCount = orders.filter(o => o.status === 'delivered').length;
        const uCount = orders.filter(o => o.status === 'undelivered').length;
        setCounts({ delivered: dCount, undelivered: uCount });
    }, [orders]);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const token = await getAuthToken();
            console.log("Logged Rider Auth Status:", token ? "Token present" : "No token");
            
            const res = await fetch(`${VITE_API_BASE_URL}/delivery/orders`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to fetch orders');
            
            console.log("Orders:", data);
            setOrders(data || []);
        } catch (err) {
            console.error('Fetch Orders Error:', err.message);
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
            
            // Refresh orders immediately
            fetchOrders();
        } catch (err) {
            alert(err.message);
        }
    };

    const filteredOrders = orders.filter(o => {
        if (filter === 'All') return true;
        if (filter === 'Delivered') return o.status === 'delivered';
        if (filter === 'Undelivered') return o.status === 'undelivered';
        return true;
    });

    if (loading && orders.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                <div className="text-center animate-pulse">
                    <RefreshCw className="w-12 h-12 text-orange-600 animate-spin mx-auto mb-4" />
                    <h3 className="text-xl font-bold text-gray-900">Configuring Dashboard...</h3>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-transparent pt-[20px] pb-20 px-4 md:px-8">
            <div className="max-w-6xl mx-auto">
                
                {/* ── HEADER & COUNTS ────────────────────────────────────── */}
                <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                    <div className="flex items-center gap-4">
                        <div className="bg-orange-600 p-3 rounded-2xl shadow-lg shadow-orange-600/20">
                            <Truck className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-gray-900 leading-tight">Delivery Dashboard</h1>
                            <p className="text-sm text-gray-500 font-medium">Manage your assigned routes and orders</p>
                            {/* Hidden Debug Info */}
                            <div className="text-[10px] text-gray-300 select-none">Auth Active</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="bg-white border border-green-100 rounded-2xl p-4 shadow-sm flex items-center gap-4 min-w-[160px]">
                            <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center text-green-600">
                                <CheckCircle className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Delivered</p>
                                <p className="text-xl font-black text-green-700">{counts.delivered}</p>
                            </div>
                        </div>

                        <div className="bg-white border border-red-100 rounded-2xl p-4 shadow-sm flex items-center gap-4 min-w-[160px]">
                            <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center text-red-600">
                                <XCircle className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Undelivered</p>
                                <p className="text-xl font-black text-red-700">{counts.undelivered}</p>
                            </div>
                        </div>
                    </div>
                </header>

                {/* ── FILTER SYSTEM ────────────────────────────────────────── */}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center bg-white p-1 rounded-xl shadow-sm border border-gray-100">
                        {['All', 'Delivered', 'Undelivered'].map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
                                    filter === f 
                                    ? 'bg-orange-600 text-white shadow-md' 
                                    : 'text-gray-500 hover:bg-gray-50'
                                }`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>
                    
                    <button onClick={fetchOrders} className="flex items-center gap-2 text-sm font-bold text-orange-600 hover:text-orange-700 transition-colors">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </button>
                </div>

                {/* ── MAIN CONTENT ────────────────────────────────────────── */}
                {filteredOrders.length === 0 ? (
                    <div className="bg-white rounded-[32px] border-2 border-dashed border-gray-100 p-20 text-center shadow-lg shadow-gray-200/50">
                        <div className="w-24 h-24 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Truck className="w-12 h-12 text-orange-600 opacity-50" />
                        </div>
                        <h3 className="text-2xl font-black text-gray-900 mb-2">🚚 Waiting for orders...</h3>
                        <p className="text-gray-500 max-w-md mx-auto font-medium">
                            Your assigned deliveries will appear here. Keep this page open to receive real-time updates from NutriKart.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {filteredOrders.map(order => (
                            <div key={order.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl hover:border-orange-100 transition-all group">
                                <div className="p-6">
                                    <div className="flex justify-between items-start mb-6">
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <Package className="w-4 h-4 text-orange-500" />
                                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Order ID: {order.orderId}</span>
                                            </div>
                                            <h4 className="text-xl font-black text-gray-900">{order.customerName}</h4>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                            order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                                            order.status === 'undelivered' ? 'bg-red-100 text-red-700' :
                                            order.status === 'picked_up' ? 'bg-blue-100 text-blue-700' :
                                            order.status === 'out_for_delivery' ? 'bg-indigo-100 text-indigo-700' :
                                            'bg-orange-100 text-orange-700'
                                        }`}>
                                            {order.status.replace(/_/g, ' ')}
                                        </span>
                                    </div>

                                    <div className="space-y-4 mb-8">
                                        <div className="flex items-start gap-3">
                                            <MapPin className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
                                            <div>
                                                <p className="text-xs font-black text-gray-400 uppercase tracking-tighter">Delivery Address</p>
                                                <p className="text-sm font-bold text-gray-700 leading-snug">{order.address}</p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <Clock className="w-5 h-5 text-gray-400 shrink-0" />
                                            <div>
                                                <p className="text-xs font-black text-gray-400 uppercase tracking-tighter">Items Ordered</p>
                                                <p className="text-sm font-bold text-gray-600">
                                                    {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-6 border-t border-gray-50 mt-auto">
                                        <div>
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Collect Amount</p>
                                            <p className="text-2xl font-black text-gray-900">₹{order.totalAmount}</p>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            {(order.status === 'assigned_to_rider' || order.status === 'confirmed') && (
                                                <>
                                                    <button 
                                                        onClick={() => handleAction(order.id, 'accept')}
                                                        className="h-12 px-6 flex items-center justify-center rounded-2xl bg-orange-600 text-white font-black text-sm hover:bg-orange-700 transition-all shadow-lg shadow-orange-600/30 active:scale-95"
                                                    >
                                                        Confirm Pickup ✅
                                                    </button>
                                                </>
                                            )}

                                            {order.status === 'picked_up' && (
                                                <button 
                                                    onClick={() => handleAction(order.id, 'out-for-delivery')}
                                                    className="h-12 px-6 flex items-center justify-center rounded-2xl bg-indigo-600 text-white font-black text-sm hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/30 active:scale-95"
                                                >
                                                    Start Delivery ⚡
                                                </button>
                                            )}

                                            {order.status === 'out_for_delivery' && (
                                                <>
                                                    <button 
                                                        onClick={() => handleAction(order.id, 'undelivered')}
                                                        className="h-12 px-5 flex items-center justify-center rounded-2xl bg-red-50 text-red-600 font-bold text-xs hover:bg-red-100 transition-all"
                                                    >
                                                        Failed ❌
                                                    </button>
                                                    <button 
                                                        onClick={() => handleAction(order.id, 'delivered')}
                                                        className="h-12 px-6 flex items-center justify-center rounded-2xl bg-green-600 text-white font-black text-sm hover:bg-green-700 transition-all shadow-lg shadow-green-600/30 active:scale-95"
                                                    >
                                                        Mark Delivered ✅
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Legend or Quick Tips */}
                <div className="mt-12 flex items-center justify-center gap-8 py-6 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                        <span className="text-xs font-bold text-gray-400">Real-time GPS Tracking Active</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                        <span className="text-xs font-bold text-gray-400">Automatic Status Updates</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-400"></div>
                        <span className="text-xs font-bold text-gray-400">Safety First Policy</span>
                    </div>
                </div>

            </div>
        </div>
    );
}
