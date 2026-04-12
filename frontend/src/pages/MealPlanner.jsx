import { useState, useEffect } from 'react';
import { Calendar, Coffee, UtensilsCrossed, Moon, Activity, Plus, X, Search, ChevronLeft, ChevronRight, Bell, ShoppingCart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { VITE_API_BASE_URL } from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { useNotifications } from '../context/NotificationContext';

export default function MealPlanner() {
    const navigate = useNavigate();
    const { setTriggeredToday } = useNotifications();
    const formatDateKey = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };
    const [currentDate, setCurrentDate] = useState(new Date());
    const [mealPlan, setMealPlan] = useState(() => {
        try {
            const saved = localStorage.getItem('nutrikart_meal_plan');
            return saved ? JSON.parse(saved) : {};
        } catch (e) { return {}; }
    });

    const [reminders, setReminders] = useState(() => {
        try {
            const saved = localStorage.getItem('nutrikart_meal_reminders_v3');
            return saved ? JSON.parse(saved) : {
                breakfast: { hour: 8, minute: 30, period: "AM", active: true },
                lunch: { hour: 1, minute: 0, period: "PM", active: false },
                dinner: { hour: 8, minute: 0, period: "PM", active: true }
            };
        } catch (e) { 
            return {
                breakfast: { hour: 8, minute: 30, period: "AM", active: true },
                lunch: { hour: 1, minute: 0, period: "PM", active: false },
                dinner: { hour: 8, minute: 0, period: "PM", active: true }
            };
        }
    });

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeSelection, setActiveSelection] = useState({ date: null, mealType: null });
    const [foodItems, setFoodItems] = useState([]);
    const [loadingFood, setLoadingFood] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // New State for editing (to avoid instant persistence if user hits Save)
    const [editingReminders, setEditingReminders] = useState(reminders);

    useEffect(() => {
        localStorage.setItem('nutrikart_meal_plan', JSON.stringify(mealPlan));
    }, [mealPlan]);

    useEffect(() => {
        localStorage.setItem('nutrikart_meal_reminders_v3', JSON.stringify(reminders));
    }, [reminders]);

    const fetchFoodItems = async () => {
        setLoadingFood(true);
        try {
            const res = await fetch(`${VITE_API_BASE_URL}/food/popular`);
            if (res.ok) {
                const data = await res.json();
                setFoodItems(data);
            }
        } catch (e) {
            console.error("Failed to fetch food items", e);
        } finally {
            setLoadingFood(false);
        }
    };

    useEffect(() => {
        fetchFoodItems();
    }, []);

    const getWeekStart = (date) => {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(d.setDate(diff));
    };

    const weekStart = getWeekStart(currentDate);
    const days = Array.from({ length: 7 }).map((_, i) => {
        const d = new Date(weekStart);
        d.setDate(d.getDate() + i);
        return d;
    });

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const prevWeek = () => {
        const d = new Date(currentDate);
        d.setDate(d.getDate() - 7);
        setCurrentDate(d);
    };

    const nextWeek = () => {
        const d = new Date(currentDate);
        d.setDate(d.getDate() + 7);
        setCurrentDate(d);
    };


    const openAddModal = (date, mealType) => {
        setActiveSelection({ date: formatDateKey(date), mealType });
        setIsModalOpen(true);
    };

    const addMealToPlan = (item) => {
        const { date, mealType } = activeSelection;
        const todayStr = formatDateKey(new Date());

        if (date < todayStr) {
            toast.error("Adding meals to past dates is disabled.");
            setIsModalOpen(false);
            return;
        }

        setMealPlan(prev => {
            const newPlan = { ...prev };
            
            if (!newPlan[date]) {
                newPlan[date] = {
                    Breakfast: [],
                    Lunch: [],
                    Dinner: []
                };
            }

            if (!newPlan[date][mealType]) {
                newPlan[date][mealType] = [];
            }

            if (!newPlan[date][mealType].some(i => i.id === item.id)) {
                newPlan[date][mealType].push({
                    id: item.id,
                    name: item.name,
                    nutrients: item.nutrients,
                    image_url: item.image_url,
                    price: item.price,
                    restaurant_id: item.restaurant_id || item.restaurantId,
                    restaurantName: item.restaurantName,
                    description: item.description
                });
                toast.success(`${item.name} added to ${mealType}`);
            } else {
                toast.error("Item already in this meal");
            }

            return { ...newPlan };
        });
        setIsModalOpen(false);
    };

    const removeMealFromPlan = (date, mealType, itemId) => {
        setMealPlan(prev => {
            const newPlan = { ...prev };
            if (newPlan[date] && newPlan[date][mealType]) {
                newPlan[date][mealType] = newPlan[date][mealType].filter(i => i.id !== itemId);
            }
            return { ...newPlan };
        });
    };

    const handleOrderDay = (dateKey) => {
        const dayPlan = mealPlan[dateKey];
        if (!dayPlan) return;

        const allMeals = [
            ...dayPlan.Breakfast,
            ...dayPlan.Lunch,
            ...dayPlan.Dinner
        ];

        if (allMeals.length === 0) return;

        // SINGLE RESTAURANT VALIDATION
        const restaurantIds = [...new Set(allMeals.map(item => item.restaurant_id || item.restaurantId))];
        if (restaurantIds.length > 1) {
            toast.error("Your meal plan for this day contains items from multiple restaurants. Please order items from one restaurant at a time.", {
                duration: 5000,
                style: { borderRadius: '15px', background: '#333', color: '#fff', fontWeight: 'bold' }
            });
            return;
        }

        const targetRId = restaurantIds[0];

        try {
            const stored = localStorage.getItem('nutrikart_active_cart');
            let cart = stored ? JSON.parse(stored) : [];

            // Check if existing cart has items from a different restaurant
            if (cart.length > 0) {
                const existingRId = cart[0].restaurantId || cart[0].restaurant_id;
                if (String(existingRId) !== String(targetRId)) {
                    // Fail gracefully with instructions (matching Swiggy/Zomato behavior)
                    toast.error("Your cart already contains items from another restaurant. Clear your cart to add these meals.", {
                        duration: 5000,
                        style: { borderRadius: '15px', background: '#333', color: '#fff', fontWeight: 'bold' }
                    });
                    navigate('/home?openCart=true'); 
                    return;
                }
            }

            allMeals.forEach(item => {
                const rId = targetRId;
                const existing = cart.find(i => i.id === item.id && (i.restaurantId === rId || i.restaurant_id === rId));
                if (existing) {
                    existing.qty += 1;
                } else {
                    cart.push({ ...item, qty: 1, restaurantId: rId, restaurant_id: rId });
                }
            });

            localStorage.setItem('nutrikart_active_cart', JSON.stringify(cart));
            window.dispatchEvent(new Event('cart-updated'));
            toast.success(`Success! Added ${allMeals.length} items to your cart.`, {
                icon: '🛒',
                style: { borderRadius: '15px', background: '#333', color: '#fff', fontWeight: 'bold' }
            });
            navigate('/home?openCart=true');
        } catch (e) {
            console.error("Failed to order meals", e);
            toast.error("An error occurred while adding items to cart.");
        }
    };

    const calculateDailyTotals = (date) => {
        const dateKey = formatDateKey(date);
        const dayPlan = mealPlan[dateKey];
        const totals = { calories: 0, protein: 0, carbs: 0, fats: 0 };

        if (dayPlan) {
            Object.values(dayPlan).forEach(mealList => {
                mealList.forEach(item => {
                    totals.calories += (item.nutrients?.calories || 0);
                    totals.protein += (item.nutrients?.protein || 0);
                    totals.carbs += (item.nutrients?.carbs || 0);
                    totals.fats += (item.nutrients?.fat || 0); // Database uses 'fat', but we show 'Fats'
                });
            });
        }
        return totals;
    };

    const AlarmCard = ({ type, data, onChange }) => {
        // Use local state for inputs so users can type naturally (e.g. empty the field)
        const [localHH, setLocalHH] = useState(String(data.hour).padStart(2, '0'));
        const [localMM, setLocalMM] = useState(String(data.minute).padStart(2, '0'));

        // Sync local state with data prop when data changes (e.g. when user clicks Save or Toggle)
        useEffect(() => {
            setLocalHH(String(data.hour).padStart(2, '0'));
            setLocalMM(String(data.minute).padStart(2, '0'));
        }, [data.hour, data.minute]);

        const validateAndCommit = (field, val) => {
            let numeric = parseInt(val, 10);
            let finalVal = isNaN(numeric) ? (field === 'hour' ? data.hour : data.minute) : numeric;

            if (field === 'hour') {
                if (finalVal > 12) finalVal = 12;
                else if (finalVal < 0) finalVal = 0;
            } else if (field === 'minute') {
                if (finalVal > 59 || finalVal < 0) finalVal = 0;
            }

            // Commit to parent state
            onChange(type, { ...data, [field]: finalVal });
            // Sync local state to formatted version
            if (field === 'hour') setLocalHH(String(finalVal).padStart(2, '0'));
            if (field === 'minute') setLocalMM(String(finalVal).padStart(2, '0'));
        };

        const toggleActive = () => {
            if (!data.active) {
                setTriggeredToday(prev => ({ ...prev, [type]: false }));
            }
            onChange(type, { ...data, active: !data.active });
        };

        return (
            <div className={`flex flex-col gap-2 p-3 rounded-2xl border transition-all duration-300 ${
                data.active ? 'bg-white border-orange-200 shadow-md ring-1 ring-orange-100' : 'bg-gray-50/50 border-gray-100 opacity-60 grayscale-[0.5]'
            }`}>
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">{type}</span>
                    <button 
                        onClick={toggleActive}
                        className={`w-10 h-5 rounded-full transition-all relative ${data.active ? 'bg-orange-500' : 'bg-gray-300'}`}
                    >
                        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${data.active ? 'left-5.5' : 'left-0.5'}`} style={{ left: data.active ? '22px' : '2px' }}></div>
                    </button>
                </div>
                
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-lg">
                        <input 
                            type="text"
                            value={localHH}
                            onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 2);
                                setLocalHH(val);
                            }}
                            onBlur={(e) => validateAndCommit('hour', e.target.value)}
                            className="bg-transparent border-none outline-none font-black text-lg text-gray-700 w-10 text-center"
                            placeholder="HH"
                        />
                        <span className="font-bold text-gray-300">:</span>
                        <input 
                            type="text"
                            value={localMM}
                            onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 2);
                                setLocalMM(val);
                            }}
                            onBlur={(e) => validateAndCommit('minute', e.target.value)}
                            className="bg-transparent border-none outline-none font-black text-lg text-gray-700 w-10 text-center"
                            placeholder="MM"
                        />
                    </div>
                    
                    <button 
                        onClick={() => onChange(type, { ...data, period: data.period === 'AM' ? 'PM' : 'AM' })}
                        className={`px-2 py-2.5 rounded-lg font-black text-[12px] tracking-tighter transition-colors ${data.active ? 'bg-orange-100 text-[#ea5f07] hover:bg-orange-200' : 'bg-gray-100 text-gray-400'}`}
                    >
                        {data.period}
                    </button>
                </div>
            </div>
        );
    };

    const handleSaveReminders = () => {
        // Multi-level reset check for triggers
        setTriggeredToday(prev => {
            const next = { ...prev };
            Object.keys(editingReminders).forEach(key => {
                if (
                    editingReminders[key].hour !== reminders[key].hour || 
                    editingReminders[key].minute !== reminders[key].minute || 
                    editingReminders[key].period !== reminders[key].period ||
                    editingReminders[key].active !== reminders[key].active
                ) {
                    next[key] = false;
                }
            });
            return next;
        });

        // Deep clone for state detection
        const finalReminders = JSON.parse(JSON.stringify(editingReminders));
        setReminders(finalReminders);
        setEditingReminders(finalReminders);
        
        toast.success("Meal Alerts Successfully Saved! 🔔", {
            duration: 5000,
            style: {
                borderRadius: '24px',
                background: '#ea5f07',
                color: '#fff',
                fontSize: '14px',
                fontWeight: '900',
                padding: '16px 24px',
                boxShadow: '0 20px 40px rgba(234, 95, 7, 0.3)'
            },
            iconTheme: {
                primary: '#fff',
                secondary: '#ea5f07',
            },
        });
    };

    const getMealIcon = (mealType) => {
        switch (mealType) {
            case 'Breakfast': return <Coffee className="w-4 h-4 text-[#ea5f07]" strokeWidth={2} />;
            case 'Lunch': return <UtensilsCrossed className="w-4 h-4 text-[#ea5f07]" strokeWidth={2} />;
            case 'Dinner': return <Moon className="w-4 h-4 text-[#5c6ac4]" strokeWidth={2} />;
            default: return null;
        }
    };

    const meals = ['Breakfast', 'Lunch', 'Dinner'];

    return (
        <div className="min-h-screen bg-[#faf9f6] flex flex-col font-sans text-gray-900 pb-20">
            <Toaster position="bottom-center" reverseOrder={false} />
            
            <header className="sticky top-0 z-40 bg-white border-b border-gray-100 flex items-center justify-between" style={{ height: '70px', padding: '0 20px' }}>
                <div className="flex items-center gap-6">
                    <div className="cursor-pointer" onClick={() => navigate('/home')}>
                        <div className="brand-text" style={{ fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ color: '#ea5f07', fontWeight: 'bold' }}>Nutri</span>Kart
                        </div>
                    </div>
                </div>

                {/* Global Alarm-style Reminder Settings */}
                <div className="hidden lg:flex items-center gap-3">
                    <div className="flex items-center gap-2 p-1.5 bg-gray-50 rounded-[24px] border border-gray-100">
                        {(['breakfast', 'lunch', 'dinner']).map(type => (
                            <AlarmCard 
                                key={type} 
                                type={type} 
                                data={editingReminders[type]} 
                                onChange={(t, d) => setEditingReminders(prev => ({ ...prev, [t]: d }))} 
                            />
                        ))}
                    </div>
                    <button 
                        onClick={handleSaveReminders}
                        className="flex items-center gap-2 px-5 py-3.5 bg-[#ea5f07] hover:bg-[#d65e20] text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-orange-100 active:scale-95"
                    >
                        Save ✔
                    </button>
                </div>
            </header>

            <div className="max-w-7xl mx-auto w-full p-4 md:p-8">
                <button
                    onClick={() => navigate('/home')}
                    className="mb-6 flex items-center text-sm font-semibold text-gray-500 hover:text-orange-600 transition-colors"
                >
                    <ChevronLeft className="w-4 h-4 mr-1" /> Back to Home
                </button>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <Calendar className="w-8 h-8 text-[#ea5f07]" strokeWidth={2.5} />
                            <h1 className="text-3xl font-black text-[#111827]">Weekly Meal Planner</h1>
                        </div>
                        <p className="text-gray-500 font-medium">Design your nutrition journey for the week ahead</p>
                    </div>

                    <div className="flex items-center gap-4 bg-white p-2 rounded-2xl shadow-sm border border-gray-100">
                        <button onClick={prevWeek} className="p-2 hover:bg-orange-50 rounded-xl transition-colors">
                            <ChevronLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <div className="text-sm font-black text-gray-900 min-w-[180px] text-center uppercase tracking-widest">
                            {weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - {weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <button onClick={nextWeek} className="p-2 hover:bg-orange-50 rounded-xl transition-colors">
                            <ChevronRight className="w-5 h-5 text-gray-600" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-7 gap-6">
                    {days.map((day, idx) => {
                        const dateKey = formatDateKey(day);
                        const todayStr = formatDateKey(new Date());
                        const isPast = dateKey < todayStr;
                        
                        const dayPlan = mealPlan[dateKey] || { Breakfast: [], Lunch: [], Dinner: [] };
                        const totals = calculateDailyTotals(day);
                        const totalMealsCount = dayPlan.Breakfast.length + dayPlan.Lunch.length + dayPlan.Dinner.length;

                        return (
                            <div key={idx} className={`bg-white rounded-[24px] border border-gray-100 shadow-sm p-4 flex flex-col h-full hover:shadow-xl transition-all duration-300 ${isPast ? 'opacity-[0.85] bg-gray-50/30' : ''}`}>
                                <div className="text-center mb-4 relative">
                                    <div className="text-gray-400 text-[10px] font-black uppercase tracking-[0.2em] mb-1">{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                                    <div className={`text-2xl font-black ${isPast ? 'text-gray-400' : 'text-gray-900'}`}>{day.getDate()}</div>
                                    {isPast && <div className="absolute top-0 right-0 text-[8px] font-black uppercase text-gray-300 bg-gray-100 px-1.5 py-0.5 rounded-full">Past</div>}
                                </div>

                                <div className="flex-1 space-y-4">
                                    {meals.map((mealType, mIdx) => (
                                        <div key={mIdx} className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5 grayscale opacity-70">
                                                    {getMealIcon(mealType)}
                                                    <span className="font-black text-[9px] uppercase tracking-wider text-gray-600">{mealType}</span>
                                                </div>
                                                {!isPast && (
                                                    <button 
                                                        onClick={() => openAddModal(day, mealType)}
                                                        className="w-4 h-4 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-orange-600 hover:text-white transition-all shadow-sm"
                                                    >
                                                        <Plus size={10} strokeWidth={3} />
                                                    </button>
                                                )}
                                            </div>
                                            
                                            <div className="space-y-1.5 min-h-[30px]">
                                                {dayPlan[mealType].length === 0 ? (
                                                    <div className={`text-[10px] italic px-1 ${isPast ? 'text-gray-300' : 'text-gray-400 cursor-pointer hover:text-orange-400'}`} onClick={() => !isPast && openAddModal(day, mealType)}>
                                                        {isPast ? 'No plan data' : 'Add early!'}
                                                    </div>
                                                ) : (
                                                    dayPlan[mealType].map((item, iIdx) => (
                                                        <div key={iIdx} className="group relative bg-orange-50/30 rounded-lg p-1.5 border border-orange-100/50 flex items-center gap-2">
                                                            {item.image_url && <img src={item.image_url} className="w-5 h-5 rounded-full object-cover" alt="" />}
                                                            <span className="text-[10px] font-bold text-gray-700 truncate flex-1">{item.name}</span>
                                                            {!isPast && (
                                                                <button 
                                                                    onClick={() => removeMealFromPlan(dateKey, mealType, item.id)}
                                                                    className="hidden group-hover:flex w-3 h-3 bg-red-500 text-white rounded-full items-center justify-center absolute -top-1 -right-1 shadow-sm"
                                                                >
                                                                    <X size={6} strokeWidth={3} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-4 pt-4 border-t border-dashed border-gray-100">
                                    <div className="flex items-center gap-1.5 mb-2 font-black text-[9px] uppercase tracking-widest text-[#ea5f07]">
                                        <Activity className="w-3 h-3" strokeWidth={3} /> Nutrients
                                    </div>
                                    <div className="grid grid-cols-2 gap-x-2 gap-y-3 bg-gray-50/50 p-3 rounded-2xl mb-4">
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-gray-400 font-black uppercase">🔥 Calories</span>
                                            <span className="text-[11px] font-black text-gray-900">{totals.calories.toFixed(0)} kcal</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-gray-400 font-black uppercase">💪 Protein</span>
                                            <span className="text-[11px] font-black text-gray-900">{totals.protein.toFixed(1)}g</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-gray-400 font-black uppercase">🍞 Carbs</span>
                                            <span className="text-[11px] font-black text-gray-900">{totals.carbs.toFixed(1)}g</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[8px] text-gray-400 font-black uppercase">🧈 Fats</span>
                                            <span className="text-[11px] font-black text-gray-900">{totals.fats.toFixed(1)}g</span>
                                        </div>
                                    </div>

                                    {/* Order Now Button */}
                                    <button 
                                        disabled={totalMealsCount === 0}
                                        onClick={() => handleOrderDay(dateKey)}
                                        className={`w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                                            totalMealsCount > 0 
                                            ? 'bg-[#ea5f07] text-white shadow-lg shadow-orange-200 hover:scale-105 active:scale-95' 
                                            : 'bg-gray-100 text-gray-400 cursor-not-allowed opacity-60'
                                        }`}
                                    >
                                        <ShoppingCart size={12} strokeWidth={3} />
                                        {totalMealsCount > 0 ? "Order Now" : "No Meals"}
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Food Selection Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative bg-white w-full max-w-xl rounded-[40px] shadow-[0_32px_128px_rgba(0,0,0,0.3)] overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-10 border-b border-gray-100 bg-[#faf9f6]/30">
                            <div className="flex justify-between items-start mb-8">
                                <div>
                                    <div className="flex items-center gap-2 text-[10px] font-black text-[#ea5f07] uppercase tracking-[0.2em] mb-1">
                                        <Plus size={10} strokeWidth={4} /> Add to Plan
                                    </div>
                                    <h2 className="text-3xl font-black text-gray-900">Add to {activeSelection.mealType}</h2>
                                    <p className="text-sm text-gray-500 font-bold mt-1">📅 {new Date(activeSelection.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                                </div>
                                <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 bg-gray-100 hover:bg-red-50 hover:text-red-500 rounded-2xl flex items-center justify-center transition-all">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <div className="relative group">
                                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-orange-500 transition-colors" />
                                <input 
                                    type="text"
                                    placeholder="Search healthy options..."
                                    className="w-full pl-14 pr-6 py-5 bg-white rounded-3xl border border-gray-100 shadow-sm focus:ring-4 focus:ring-orange-500/10 focus:border-orange-200 text-base font-bold transition-all transition-all"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar bg-white">
                            {loadingFood ? (
                                [1,2,3,4].map(n => <div key={n} className="h-24 bg-gray-50 animate-pulse rounded-3xl"></div>)
                            ) : (
                                foodItems
                                    .filter(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()))
                                    .map(item => (
                                        <div 
                                            key={item.id}
                                            onClick={() => addMealToPlan(item)}
                                            className="group flex items-center gap-6 p-5 hover:bg-orange-50/50 active:scale-[0.98] rounded-[28px] transition-all cursor-pointer border border-transparent hover:border-orange-100"
                                        >
                                            <div className="w-20 h-20 rounded-[20px] overflow-hidden shadow-lg shrink-0 border-2 border-white">
                                                <img src={item.image_url} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h4 className="font-black text-gray-900 text-lg leading-tight truncate">🍽️ {item.name}</h4>
                                                    <span className="px-2 py-0.5 bg-white text-[9px] font-black text-gray-400 rounded-md border border-gray-100 uppercase tracking-tighter">Verified</span>
                                                </div>
                                                
                                                <div className="flex items-center gap-x-3 gap-y-1 flex-wrap text-[11px] font-black mb-2">
                                                    <span className="text-orange-600 flex items-center gap-0.5">🔥 {item.nutrients?.calories || 250} kcal</span>
                                                    <span className="text-gray-300">•</span>
                                                    <span className="text-blue-600 flex items-center gap-0.5">💪 {item.nutrients?.protein || 10}g</span>
                                                    <span className="text-gray-300">•</span>
                                                    <span className="text-amber-600 flex items-center gap-0.5">🍞 {item.nutrients?.carbs || 30}g</span>
                                                    <span className="text-gray-300">•</span>
                                                    <span className="text-yellow-600 flex items-center gap-0.5">🧈 {item.nutrients?.fat || 8}g</span>
                                                </div>

                                                <div className="flex flex-col gap-0.5">
                                                    <div className="flex items-center gap-1 text-[10px] text-gray-400 font-bold mb-1">
                                                        <ShoppingCart size={10} className="text-[#ea5f07]" /> 🏪 {item.restaurantName || 'Unknown Store'}
                                                    </div>
                                                    <p className="text-[11px] text-gray-500 font-medium line-clamp-1 italic leading-tight">
                                                        {item.description || "A nutritious and balanced meal option."}
                                                    </p>
                                                </div>
                                            </div>
                                            
                                            <div className="w-12 h-12 rounded-2xl bg-white border border-gray-100 flex items-center justify-center text-orange-500 shadow-sm group-hover:bg-[#ea5f07] group-hover:text-white transition-all">
                                                <Plus size={20} strokeWidth={3} />
                                            </div>
                                        </div>
                                    ))
                            )}
                        </div>
                    </div>
                </div>
            )}
            
            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #fee2e2; border-radius: 10px; }
            `}</style>
        </div>
    );
}
