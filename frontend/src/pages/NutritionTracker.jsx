import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { VITE_API_BASE_URL, getAuthToken } from '../services/api';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';
import { ArrowLeft, BarChart2, Calendar, RefreshCw, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

// ── Stat Cards
const NUTRIENTS = [
    { key: 'calories', label: 'Calories', emoji: '🔥', unit: 'kcal', color: '#f97316', bg: 'bg-orange-50', text: 'text-orange-600', barColor: '#f97316' },
    { key: 'protein',  label: 'Protein',  emoji: '💪', unit: 'g',    color: '#22c55e', bg: 'bg-green-50',  text: 'text-green-600',  barColor: '#22c55e' },
    { key: 'carbs',    label: 'Carbs',    emoji: '🍞', unit: 'g',    color: '#3b82f6', bg: 'bg-blue-50',   text: 'text-blue-600',   barColor: '#3b82f6' },
    { key: 'fats',     label: 'Fats',     emoji: '🧈', unit: 'g',    color: '#eab308', bg: 'bg-yellow-50', text: 'text-yellow-600', barColor: '#eab308' },
];

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        const n = NUTRIENTS.find(n => n.label === label);
        return (
            <div className="bg-white border border-gray-100 rounded-2xl shadow-xl px-4 py-3">
                <p className="text-sm font-black text-gray-900">{n?.emoji} {label}</p>
                <p className="text-lg font-black" style={{ color: n?.color }}>
                    {payload[0].value.toFixed(1)} {n?.unit}
                </p>
            </div>
        );
    }
    return null;
};

export default function NutritionTracker() {
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [view, setView] = useState('weekly'); // 'daily' | 'weekly'
    const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
    const [weekOffset, setWeekOffset] = useState(0); // 0 = current week, 1 = previous week, etc.
    const [trendNutrient, setTrendNutrient] = useState('calories'); // 'calories' | 'protein' | 'carbs' | 'fats'

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        setLoading(true);
        setError(null);
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/orders/my`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to fetch orders');
            setOrders(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDateChange = (days) => {
        const d = new Date(selectedDate);
        d.setDate(d.getDate() + days);
        const today = new Date().toISOString().slice(0, 10);
        const newDate = d.toISOString().slice(0, 10);
        if (newDate <= today) {
            setSelectedDate(newDate);
        }
    };

    const handleWeekChange = (offset) => {
        const newOffset = weekOffset + offset;
        if (newOffset >= 0) {
            setWeekOffset(newOffset);
        }
    };

    // ── Filter: only DELIVERED orders
    const deliveredOrders = orders.filter(o => o.status === 'delivered');

    // ── Apply date filter
    const filteredOrders = deliveredOrders.filter(order => {
        const orderDate = new Date(order.date);
        orderDate.setHours(0, 0, 0, 0);

        if (view === 'daily') {
            const targetDate = new Date(selectedDate);
            targetDate.setHours(0, 0, 0, 0);
            return orderDate.getTime() === targetDate.getTime();
        } else {
            const end = new Date();
            end.setDate(end.getDate() - (weekOffset * 7));
            end.setHours(23, 59, 59, 999);

            const start = new Date(end);
            start.setDate(start.getDate() - 6);
            start.setHours(0, 0, 0, 0);

            return orderDate >= start && orderDate <= end;
        }
    });

    // ── Calculate View Labels & Empty State Context
    const todayStr = new Date().toISOString().slice(0, 10);
    const isShowingToday = view === 'daily' ? selectedDate === todayStr : weekOffset === 0;

    const weeklyRangeLabel = (() => {
        const end = new Date();
        end.setDate(end.getDate() - (weekOffset * 7));
        const start = new Date(end);
        start.setDate(start.getDate() - 6);
        const opt = { day: 'numeric', month: 'short' };
        return `${start.toLocaleDateString('en-IN', opt)} - ${end.toLocaleDateString('en-IN', opt)}`;
    })();

    // ── Calculate nutrition totals
    const totals = { calories: 0, protein: 0, carbs: 0, fats: 0 };
    filteredOrders.forEach(order => {
        (order.items || []).forEach(item => {
            totals.calories += item.nutrients?.calories || 0;
            totals.protein  += item.nutrients?.protein  || 0;
            totals.carbs    += item.nutrients?.carbs     || 0;
            totals.fats     += item.nutrients?.fat       || 0;
        });
    });

    const chartData = NUTRIENTS.map(n => ({
        name: n.label,
        value: parseFloat(totals[n.key].toFixed(1)),
        color: n.barColor,
    }));

    const hasData = filteredOrders.length > 0;

    // ── Weekly day-by-day breakdown for the trend bar
    const selectedNutrientData = NUTRIENTS.find(n => n.key === trendNutrient);

    const weeklyBreakdown = (() => {
        const days = [];
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - (weekOffset * 7) - i);
            const key = d.toISOString().slice(0, 10);
            const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
            const dayOrders = deliveredOrders.filter(o =>
                new Date(o.date).toISOString().slice(0, 10) === key
            );
            let val = 0;
            dayOrders.forEach(o => (o.items || []).forEach(item => {
                val += item.nutrients?.[trendNutrient] || 0;
            }));
            const dayItem = { name: label };
            dayItem[trendNutrient] = parseFloat(val.toFixed(trendNutrient === 'calories' ? 0 : 1));
            days.push(dayItem);
        }
        return days;
    })();

    return (
        <div className="min-h-screen bg-[#faf9f6] pb-20">
            {/* ── HEADER ── */}
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white px-6 py-8 pb-16">
                <div className="max-w-4xl mx-auto">
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center gap-2 text-white/80 hover:text-white text-sm font-bold mb-6 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                    <div className="flex items-center gap-4">
                        <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-sm">
                            <BarChart2 className="w-8 h-8 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black leading-tight">Your Nutrition Insights</h1>
                            <p className="text-orange-100 text-sm font-medium mt-0.5">
                                Based on your delivered orders only
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-4xl mx-auto px-4 -mt-10">

                {/* ── TOGGLE + DATE PICKER ── */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        {/* Daily / Weekly Toggle */}
                        <div className="flex items-center bg-gray-100 p-1 rounded-xl">
                            {['daily', 'weekly'].map(v => (
                                <button
                                    key={v}
                                    onClick={() => setView(v)}
                                    className={`px-6 py-2 rounded-lg text-sm font-black transition-all capitalize ${
                                        view === v
                                            ? 'bg-orange-500 text-white shadow-md'
                                            : 'text-gray-500 hover:bg-gray-200'
                                    }`}
                                >
                                    {v === 'daily' ? '📅 Daily' : '📆 Weekly'}
                                </button>
                            ))}
                        </div>

                        {/* Arrows for Quick Nav */}
                        <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
                            <button 
                                onClick={() => view === 'daily' ? handleDateChange(-1) : handleWeekChange(1)}
                                className="p-1.5 hover:bg-white hover:shadow-sm rounded-lg text-gray-600 transition-all"
                            >
                                <ChevronLeft className="w-5 h-5" />
                            </button>
                            <button 
                                onClick={() => view === 'daily' ? handleDateChange(1) : handleWeekChange(-1)}
                                disabled={view === 'daily' ? selectedDate >= todayStr : weekOffset <= 0}
                                className="p-1.5 hover:bg-white hover:shadow-sm rounded-lg text-gray-600 disabled:opacity-30 disabled:hover:bg-transparent transition-all"
                            >
                                <ChevronRight className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* Date Picker / Range Info */}
                    <div className="flex items-center gap-3">
                        {view === 'daily' ? (
                            <div className="flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-orange-500" />
                                <input
                                    type="date"
                                    value={selectedDate}
                                    max={todayStr}
                                    onChange={e => setSelectedDate(e.target.value)}
                                    className="border border-gray-100 bg-gray-50 rounded-xl px-3 py-2 text-sm font-bold text-gray-800 outline-none focus:ring-2 focus:ring-orange-400 transition-all"
                                />
                            </div>
                        ) : (
                            <div className="flex flex-col items-end">
                                <p className="text-sm font-black text-gray-900">{weeklyRangeLabel}</p>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                    {weekOffset === 0 ? 'Current Week' : `${weekOffset} Week${weekOffset > 1 ? 's' : ''} Ago`}
                                </p>
                            </div>
                        )}
                        <div className="h-8 w-px bg-gray-100 hidden sm:block mx-1"></div>
                        <button onClick={fetchOrders} className="flex items-center justify-center w-10 h-10 rounded-xl bg-orange-50 text-orange-600 hover:bg-orange-100 transition-all">
                            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>

                {/* ── ERROR ── */}
                {error && (
                    <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-6 flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                        <p className="text-sm text-red-700 font-semibold">{error}</p>
                    </div>
                )}

                {/* ── LOADING ── */}
                {loading && (
                    <div className="flex items-center justify-center py-20">
                        <RefreshCw className="w-8 h-8 text-orange-500 animate-spin" />
                    </div>
                )}

                {!loading && (
                    <>
                        {/* ── EMPTY STATE ── */}
                        {!hasData ? (
                            <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-16 text-center shadow-sm">
                                <div className="text-6xl mb-4">📭</div>
                                <h3 className="text-xl font-black text-gray-900 mb-2">No delivered orders yet</h3>
                                <p className="text-gray-500 text-sm max-w-xs mx-auto">
                                    {view === 'daily'
                                        ? `No delivered orders on ${new Date(selectedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}.`
                                        : `No delivered orders between ${weeklyRangeLabel}.`}
                                </p>
                                {isShowingToday && (
                                    <button
                                        onClick={() => navigate('/home')}
                                        className="mt-6 bg-orange-500 text-white px-8 py-2.5 rounded-xl font-bold text-sm hover:bg-orange-600 transition-colors shadow-lg shadow-orange-500/30"
                                    >
                                        Order Now
                                    </button>
                                )}
                            </div>
                        ) : (
                            <>
                                {/* ── STAT CARDS ── */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                                    {NUTRIENTS.map(n => (
                                        <div key={n.key} className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col gap-2`}>
                                            <div className={`w-10 h-10 ${n.bg} rounded-xl flex items-center justify-center text-lg`}>
                                                {n.emoji}
                                            </div>
                                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{n.label}</p>
                                            <p className={`text-2xl font-black ${n.text} leading-none`}>
                                                {totals[n.key].toFixed(n.key === 'calories' ? 0 : 1)}
                                                <span className="text-xs font-bold text-gray-400 ml-1">{n.unit}</span>
                                            </p>
                                        </div>
                                    ))}
                                </div>

                                {/* ── MAIN BAR CHART ── */}
                                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 mb-6">
                                    <h2 className="text-lg font-black text-gray-900 mb-6">
                                        {view === 'daily' ? '📅 Daily Breakdown' : '📆 Weekly Summary'} — Nutrient Totals
                                    </h2>
                                    <ResponsiveContainer width="100%" height={280}>
                                        <BarChart data={chartData} barCategoryGap="30%" barGap={8}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                                            <XAxis
                                                dataKey="name"
                                                tick={{ fontSize: 12, fontWeight: 700, fill: '#6b7280' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <YAxis
                                                tick={{ fontSize: 11, fill: '#9ca3af' }}
                                                axisLine={false}
                                                tickLine={false}
                                            />
                                            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#fef3ec', radius: 8 }} />
                                            <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                                                {chartData.map((entry, index) => (
                                                    <Cell key={index} fill={entry.color} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* ── TREND CHART (shown in weekly view) ── */}
                                {view === 'weekly' && (
                                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 mb-6">
                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                                            <div>
                                                <h2 className="text-lg font-black text-gray-900 leading-none">📈 Daily Nutrient Trend</h2>
                                                <p className="text-xs text-gray-400 font-bold mt-1 uppercase tracking-wider">
                                                    Showing {selectedNutrientData?.label} breakdown
                                                </p>
                                            </div>
                                            
                                            {/* Nutrient Selector Tabs */}
                                            <div className="flex items-center bg-gray-50 p-1 rounded-xl self-start">
                                                {NUTRIENTS.map(n => (
                                                    <button
                                                        key={n.key}
                                                        onClick={() => setTrendNutrient(n.key)}
                                                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all flex items-center gap-1.5 ${
                                                            trendNutrient === n.key
                                                                ? `${n.bg} ${n.text} shadow-sm border border-orange-100`
                                                                : 'text-gray-400 hover:bg-gray-100'
                                                        }`}
                                                    >
                                                        {n.emoji} {n.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <ResponsiveContainer width="100%" height={240}>
                                            <BarChart data={weeklyBreakdown} barCategoryGap="35%">
                                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                                                <XAxis
                                                    dataKey="name"
                                                    tick={{ fontSize: 11, fontWeight: 700, fill: '#6b7280' }}
                                                    axisLine={false}
                                                    tickLine={false}
                                                />
                                                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                                                <Tooltip
                                                    formatter={(v) => [`${v} ${selectedNutrientData?.unit}`, selectedNutrientData?.label]}
                                                    contentStyle={{ borderRadius: '16px', border: '1px solid #f0f0f0', fontWeight: 800, padding: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                                />
                                                <Bar dataKey={trendNutrient} fill={selectedNutrientData?.barColor} radius={[6, 6, 0, 0]} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                )}

                                {/* ── ORDER LIST ── */}
                                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6">
                                    <h2 className="text-lg font-black text-gray-900 mb-5">
                                        📋 Orders Counted ({filteredOrders.length})
                                    </h2>
                                    <div className="space-y-4">
                                        {filteredOrders.map(order => {
                                            const orderTotals = { calories: 0, protein: 0 };
                                            (order.items || []).forEach(item => {
                                                orderTotals.calories += item.nutrients?.calories || 0;
                                                orderTotals.protein  += item.nutrients?.protein  || 0;
                                            });
                                            return (
                                                <div key={order.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                                                    <div>
                                                        <p className="text-sm font-black text-gray-900">{order.restaurantName}</p>
                                                        <p className="text-xs text-gray-400">
                                                            {new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                            {' · '}{(order.items || []).map(i => i.name).join(', ')}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-sm font-black text-orange-600">🔥 {orderTotals.calories.toFixed(0)} kcal</p>
                                                        <p className="text-xs text-green-600 font-bold">💪 {orderTotals.protein.toFixed(1)}g protein</p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
