import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, VITE_API_BASE_URL, getAuthToken } from '../services/api';
import { Search, ShoppingCart, Star, Plus, Minus, ChevronRight, Menu, ChefHat, Activity, Flame, TrendingUp, Target, Edit, Sparkles, Filter, X } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import Draggable from 'react-draggable';
import { History, Package, Clock } from 'lucide-react';

export default function CustomerDashboard() {
    const { user, signOut } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;
    const { restaurantId } = useParams();
    const queryParams = new URLSearchParams(location.search);
    const highlightItemId = queryParams.get('highlightItem');

    // State
    const [restaurants, setRestaurants] = useState([]);
    const [selectedRestaurant, setSelectedRestaurant] = useState(null);
    const [menuItems, setMenuItems] = useState([]);
    // Cart array moved to line 147 to support localStorage parsing
    const [searchTerm, setSearchTerm] = useState('');
    const [sortBy, setSortBy] = useState('rating');
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [isDraggingCart, setIsDraggingCart] = useState(false);

    // Filter States
    const [filters, setFilters] = useState({
        minProtein: '',
        maxCalories: '',
        isVegetarian: false,
        isNonVeg: false,
        isVegan: false,
        lowFat: false,
        lowCarb: false
    });

    const [popularDishSort, setPopularDishSort] = useState('Default (Most Popular)');
    const [popularDishFilter, setPopularDishFilter] = useState('All Items');

    // UI Scroll States
    const [showRestaurants, setShowRestaurants] = useState(false);

    const [isLoading, setIsLoading] = useState(true);
    const [menuLoading, setMenuLoading] = useState(false);
    const [orderPlacing, setOrderPlacing] = useState(false);
    const [orders, setOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);
    const [deliveryAddress, setDeliveryAddress] = useState('');
    const [popularDishes, setPopularDishes] = useState([]);
    const [loadingPopular, setLoadingPopular] = useState(true);
    const [bestOptions, setBestOptions] = useState([]);
    const [loadingBest, setLoadingBest] = useState(true);
    const [topRatedRestaurants, setTopRatedRestaurants] = useState([]);
    const [loadingTopRated, setLoadingTopRated] = useState(true);
    const [hasOrdered, setHasOrdered] = useState(() => localStorage.getItem('nutrikart_has_ordered') === 'true');

    // Initial load for popular dishes
    useEffect(() => {
        const fetchPopular = async () => {
            setLoadingPopular(true);
            try {
                const res = await fetch(`${VITE_API_BASE_URL}/food/popular`);
                if (res.ok) {
                    const data = await res.json();
                    setPopularDishes(Array.isArray(data) ? data : []);
                }
            } catch (e) {
                console.error("Failed to fetch popular dishes", e);
            } finally {
                setLoadingPopular(false);
            }
        };

        const fetchBestOptions = async () => {
            setLoadingBest(true);
            try {
                const res = await fetch(`${VITE_API_BASE_URL}/food/best-options`);
                if (res.ok) {
                    const data = await res.json();
                    setBestOptions(Array.isArray(data) ? data : []);
                }
            } catch (e) {
                console.error("Failed to fetch best options", e);
            } finally {
                setLoadingBest(false);
            }
        };

        const fetchTopRated = async () => {
            setLoadingTopRated(true);
            try {
                const res = await fetch(`${VITE_API_BASE_URL}/food/top-rated`);
                if (res.ok) {
                    const data = await res.json();
                    setTopRatedRestaurants(Array.isArray(data) ? data : []);
                }
            } catch (e) {
                console.error("Failed to fetch top rated restaurants", e);
            } finally {
                setLoadingTopRated(false);
            }
        };

        fetchPopular();
        fetchBestOptions();
        fetchTopRated();
    }, []);

    // Fetch orders if on /orders path — auto-refreshes every 30 seconds
    useEffect(() => {
        if (currentPath === '/orders' && user) {
            const fetchOrders = async () => {
                setLoadingOrders(true);
                try {
                    const token = await getAuthToken();
                    const res = await fetch(`${VITE_API_BASE_URL}/orders/user`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (res.ok) {
                        const data = await res.json();
                        setOrders(data);
                    }
                } catch (e) {
                    console.error("Failed to fetch orders", e);
                } finally {
                    setLoadingOrders(false);
                }
            };
            fetchOrders();
            // Auto-refresh every 30 seconds so customer sees live status changes
            const interval = setInterval(fetchOrders, 30000);
            return () => clearInterval(interval);
        }
    }, [currentPath, user]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('openCart') === 'true') {
            setIsCartOpen(true);
            const newUrl = window.location.pathname + window.location.search.replace(/[?&]openCart=true/, '').replace(/^&/, '?');
            window.history.replaceState({}, '', newUrl);
        }
    }, [location.search]);

    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 250) {
                setShowRestaurants(true);
            }
        };
        window.addEventListener('scroll', handleScroll);
        // Quick check in case page starts scrolled
        if (window.scrollY > 250) setShowRestaurants(true);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // FEATURE: Reactive Navigation Handler
    useEffect(() => {
        const syncNavigationState = async () => {
            setIsLoading(true);
            try {
                // 1. Fetch restaurants if list is empty
                let currentRestaurants = restaurants;
                if (currentRestaurants.length === 0) {
                    const token = await getAuthToken();
                    const resData = await fetch(`${VITE_API_BASE_URL}/food/restaurants`, {
                        headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (resData.ok) {
                        const data = await resData.json();
                        currentRestaurants = data.restaurants || data || [];
                        setRestaurants(currentRestaurants);
                    }
                }

                // 2. Resolve Selection from URL
                if (restaurantId) {
                    const target = currentRestaurants.find(r => String(r.id) === String(restaurantId));
                    if (target) {
                        setSelectedRestaurant(target);
                        fetchMenu(target.id, false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                } else {
                    setSelectedRestaurant(null);
                    setMenuItems([]);
                    // Reset scroll for home
                    if (currentPath === '/home' || currentPath === '/') {
                        // Keep scroll if user just clicked back, but usually we want to see top
                    }
                }
            } catch (err) {
                console.error('Navigation Sync Error:', err);
            } finally {
                setIsLoading(false);
            }
        };

        syncNavigationState();
    }, [restaurantId, highlightItemId, currentPath]);

    const fetchMenu = async (restaurantId, shouldClearCart = false) => {
        setMenuLoading(true);
        if (shouldClearCart) setCart([]);
        try {
            const token = await getAuthToken();
            const res = await fetch(`${VITE_API_BASE_URL}/food/restaurants/${restaurantId}/menu`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (res.ok) {
                const data = await res.json();
                let items = Array.isArray(data) ? data : (data.data || []);
                
                // FEATURE: Highlight Item & Move to Top
                if (highlightItemId) {
                    const hIdx = items.findIndex(i => String(i.id) === String(highlightItemId));
                    if (hIdx !== -1) {
                        const item = items.splice(hIdx, 1)[0];
                        items = [{ ...item, isHighlighted: true }, ...items];
                    }
                }
                
                setMenuItems(items);
            } else {
                console.error('Failed to fetch menu, status:', res.status);
                setMenuItems([]);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setMenuLoading(false);
        }
    };

    const handleRestaurantSelect = (restaurant) => {
        console.log("Restaurant ID Select:", restaurant.id);
        navigate(`/restaurant/${restaurant.id}`);
        // Logic handled by useEffect on restaurantId
    };

    const [isNavSearchFocused, setIsNavSearchFocused] = useState(false);
    const [isHeroSearchFocused, setIsHeroSearchFocused] = useState(false);
    const [selectedDishDetail, setSelectedDishDetail] = useState(null);

    const [recentSearches, setRecentSearches] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('nutrikart_recent_searches')) || [];
        } catch (e) { return []; }
    });

    const addRecentSearch = (term) => {
        if (!term || term.trim() === '') return;
        const newSearches = [term, ...recentSearches.filter(t => t !== term)].slice(0, 5);
        setRecentSearches(newSearches);
        localStorage.setItem('nutrikart_recent_searches', JSON.stringify(newSearches));
    };

    const [searchSuggestions, setSearchSuggestions] = useState({ restaurants: [], dishes: [] });

    useEffect(() => {
        if (searchTerm.length < 2) {
            setSearchSuggestions({ restaurants: [], dishes: [] });
            return;
        }

        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`${VITE_API_BASE_URL}/food/search?query=${encodeURIComponent(searchTerm)}`);
                if (res.ok) {
                    const data = await res.json();
                    setSearchSuggestions({
                        dishes: data.dishes || [],
                        restaurants: data.restaurants || []
                    });
                }
            } catch (e) {
                console.error("Search API failed", e);
            }
        }, 300); // 300ms debounce

        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        if (user && selectedRestaurant && menuItems.length > 0) {
            const pendingItemStr = localStorage.getItem('nutrikart_pending_cart_item');
            if (pendingItemStr) {
                try {
                    const pendingItem = JSON.parse(pendingItemStr);
                    if (pendingItem.restaurantId === selectedRestaurant.id) {
                        const actualItem = menuItems.find(i => i.id === pendingItem.id);
                        if (actualItem) {
                            addToCart(actualItem);
                        }
                    }
                    localStorage.removeItem('nutrikart_pending_cart_item');
                } catch (e) {
                    console.error('Error parsing pending cart item:', e);
                    localStorage.removeItem('nutrikart_pending_cart_item');
                }
            }
        }
    }, [user, selectedRestaurant, menuItems]);

    const [cart, setCart] = useState(() => {
        try {
            const stored = localStorage.getItem('nutrikart_active_cart');
            return stored ? JSON.parse(stored) : [];
        } catch (e) { return []; }
    });

    // Synchronize deeply across browser memory
    useEffect(() => {
        localStorage.setItem('nutrikart_active_cart', JSON.stringify(cart));
        window.dispatchEvent(new Event('cart-updated'));
    }, [cart]);

    const addToCart = (item) => {
        if (!user) {
            localStorage.setItem('nutrikart_pending_cart_item', JSON.stringify({ ...item, restaurantId: selectedRestaurant?.id || item.restaurantId || item.restaurant_id, restaurantName: selectedRestaurant?.name || item.restaurantName }));
            toast.error('Please login to add items to your cart.');
            navigate('/login');
            return;
        }

        setCart(prev => {
            const rId = selectedRestaurant ? selectedRestaurant.id : (item.restaurantId || item.restaurant_id || 'generic-vendor');
            const rName = selectedRestaurant ? selectedRestaurant.name : (item.restaurantName || 'Direct Vendor Dish');
            const existing = prev.find(i => i.id === item.id && i.restaurantId === rId);
            if (existing) {
                toast.success('Quantity increased!');
                return prev.map(i => (i.id === item.id && i.restaurantId === rId) ? { ...i, qty: i.qty + 1 } : i);
            }
            toast.success(`${item.name || 'Item'} added to cart!`);
            return [...prev, { ...item, qty: 1, restaurantId: rId, restaurantName: rName, restaurant_id: rId }];
        });
    };

    const updateQty = (id, delta, restaurantId) => {
        setCart(prev => {
            const updated = prev.map(item => {
                if (item.id === id && (item.restaurantId === restaurantId || item.restaurant_id === restaurantId)) {
                    return { ...item, qty: item.qty + delta };
                }
                return item;
            }).filter(i => i.qty > 0);
            return updated;
        });
    };

    const cartTotals = cart.reduce((acc, item) => {
        const qty = item.qty;
        acc.calories += (item.nutrients?.calories || 0) * qty;
        acc.protein += (item.nutrients?.protein || 0) * qty;
        acc.carbs += (item.nutrients?.carbs || 0) * qty;
        acc.fat += (item.nutrients?.fat || 0) * qty;
        acc.price += Number(item.price) * qty;
        return acc;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0, price: 0 });

    const handlePlaceOrder = async () => {
        if (!user) { navigate('/login'); return; }
        if (cart.length === 0) return;
        if (!deliveryAddress.trim()) {
            toast.error('Please enter your delivery address.');
            return;
        }
        setOrderPlacing(true);
        try {
            const token = await getAuthToken();
            const cartByRestaurant = cart.reduce((acc, item) => {
                const rid = item.restaurantId || item.restaurant_id || 'rid123';
                if (!acc[rid]) acc[rid] = { items: [], total: 0 };
                acc[rid].items.push({ food_item_id: item.id, quantity: item.qty, price: item.price });
                acc[rid].total += item.price * item.qty;
                return acc;
            }, {});

            const orderPromises = Object.keys(cartByRestaurant).map(async (rid) => {
                const orderData = { restaurant_id: rid, total_amount: cartByRestaurant[rid].total, payment_type: 'COD', items: cartByRestaurant[rid].items, delivery_address: deliveryAddress.trim() };
                const res = await fetch(`${VITE_API_BASE_URL}/orders/place`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify(orderData)
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Failed to place one or more orders');
                return data;
            });

            await Promise.all(orderPromises);
            toast.success('Orders placed successfully! (COD)');
            localStorage.setItem('nutrikart_has_ordered', 'true');
            setHasOrdered(true);
            setCart([]);
            setDeliveryAddress('');
            setIsCartOpen(false);
            setSelectedRestaurant(null);
        } catch (err) {
            console.error('Frontend Order Error:', err);
            toast.error(err.message || 'Failed to place order.');
        } finally {
            setOrderPlacing(false);
        }
    };


    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-20 md:pb-0">
            <Toaster position="top-center" />

            {/* Dish Detail Modal inline */}
            {/* Dish Detail Modal inline removed for direct routing navigation */}

            {/* 1. TOP NAVBAR */}
            <header className="sticky top-0 z-50 bg-white border-b border-gray-100 flex items-center justify-between" style={{ height: '70px', padding: '0 20px' }}>
                <div className="flex items-center gap-6">
                    <div className="cursor-pointer" onClick={() => { setSelectedRestaurant(null); navigate('/home'); }}>
                        <div className="w-10 h-10 bg-[#0f1f1a] rounded flex items-center justify-center relative shadow-sm">
                            <div className="text-orange-400 border-[1.5px] border-orange-400 w-5 h-5 flex items-center justify-center flex-col relative mt-1" style={{ borderTopWidth: 0, borderBottomLeftRadius: '2px', borderBottomRightRadius: '2px' }}>
                                <div className="absolute -top-1 w-6 h-[1.5px] bg-orange-400"></div>
                                <div className="absolute -top-[5px] left-1/2 -translate-x-1/2 w-2 h-2 border-[1.5px] border-b-0 border-orange-400 rounded-t-[2px]"></div>
                            </div>
                            <span className="absolute top-1 left-1.5 text-green-500 text-[12px] leading-none">&#127807;</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    <div className="hidden md:flex items-center bg-gray-100 rounded-lg px-3 py-2 w-64 focus-within:ring-2 focus-within:ring-orange-500/20 transition-all relative">
                        <Search className="w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search restaurants or food items"
                            className="bg-transparent border-none outline-none text-sm ml-2 w-full placeholder:text-gray-400"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onFocus={() => setIsNavSearchFocused(true)}
                            onBlur={() => setTimeout(() => setIsNavSearchFocused(false), 200)}
                        />
                        {isNavSearchFocused && (searchTerm.length >= 2 || recentSearches.length > 0) && (
                            <div className="absolute top-full right-0 w-[360px] md:w-96 mt-2 bg-white rounded-lg shadow-2xl border border-gray-100 overflow-hidden text-left z-[100] max-h-[70vh] flex flex-col">
                                {searchTerm.length < 2 ? (
                                    recentSearches.length > 0 && (
                                        <div className="p-3">
                                            <h4 className="text-xs font-bold text-gray-400 uppercase mb-2 px-1">Recent Searches</h4>
                                            {recentSearches.map((s, idx) => (
                                                <div key={idx} onClick={() => setSearchTerm(s)} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer text-sm text-gray-700">
                                                    <Search className="w-3.5 h-3.5 text-gray-400" /> {s}
                                                </div>
                                            ))}
                                        </div>
                                    )
                                ) : (
                                    searchSuggestions.dishes.length === 0 && searchSuggestions.restaurants.length === 0 ? (
                                        <div className="p-8 text-center">
                                            <Search className="w-8 h-8 text-gray-200 mx-auto mb-3" />
                                            <p className="text-gray-500 font-semibold text-sm">No results found for "{searchTerm}"</p>
                                            <p className="text-xs text-gray-400 mt-1">Try popular: Biryani, Dosa, Chicken</p>
                                        </div>
                                    ) : (
                                        <div className="overflow-y-auto">
                                            {/* DISHES FIRST */}
                                            {searchSuggestions.dishes.length > 0 && (
                                                <div className="p-2">
                                                    <div className="flex items-center justify-between px-2 mb-1 mt-1">
                                                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Dishes</h4>
                                                        <span className="text-[10px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded font-bold">{searchSuggestions.dishes.length}</span>
                                                    </div>
                                                    {searchSuggestions.dishes.map(d => (
                                                        <div key={d.id} onClick={() => { 
                                                            const rid = d.restaurant_id || d.restaurantId;
                                                            console.log("Nav Dish Search - Restaurant ID:", rid, "Item ID:", d.id);
                                                            addRecentSearch(searchTerm); 
                                                            navigate(`/restaurant/${rid}?highlightItem=${d.id}`); 
                                                            setSearchTerm(''); 
                                                            setIsNavSearchFocused(false); 
                                                        }} className="flex items-center gap-3 p-2 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors group">
                                                            <div className="w-12 h-12 shrink-0 rounded-md overflow-hidden relative">
                                                                <img src={d.image_url} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                                            </div>
                                                            <div className="flex-1 overflow-hidden">
                                                                <p className="text-sm font-bold text-gray-900 truncate">{d.name}</p>
                                                                <div className="flex items-center gap-2 text-[10px]">
                                                                    <span className="text-gray-500 truncate">{d.restaurantName}</span>
                                                                    {d.nutrients && <span className="bg-green-50 text-green-600 px-1 py-0.5 rounded font-semibold">{d.nutrients.protein}g protein</span>}
                                                                </div>
                                                            </div>
                                                            <span className="text-sm font-black text-orange-600">₹{d.price}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            {searchSuggestions.dishes.length > 0 && searchSuggestions.restaurants.length > 0 && <div className="h-1.5 bg-gray-50/80 w-full" />}

                                            {/* RESTAURANTS AFTER */}
                                            {searchSuggestions.restaurants.length > 0 && (
                                                <div className="p-2">
                                                    <div className="flex items-center justify-between px-2 mb-2 mt-1">
                                                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Restaurants</h4>
                                                    </div>
                                                    {searchSuggestions.restaurants.map(r => (
                                                        <div key={r.id} onClick={() => { 
                                                            console.log("Nav Restaurant Search - ID:", r.id);
                                                            addRecentSearch(searchTerm); 
                                                            handleRestaurantSelect(r); 
                                                            setSearchTerm(''); 
                                                            setIsNavSearchFocused(false); 
                                                        }} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors">
                                                            <img src={r.restaurant_img_url} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-100" />
                                                            <div className="flex-1 overflow-hidden">
                                                                <p className="text-sm font-bold text-gray-900 truncate">{r.name} — {r.address || 'Hyderabad'}</p>
                                                                <p className="text-[10px] text-gray-500 truncate">{r.cuisine_type} • ⭐ {r.rating || '4.5'} rated</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )
                                )}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2 cursor-pointer group relative" onClick={() => { if (cart.length > 0) setIsCartOpen(true); else toast('Your cart is empty', { icon: '🛒' }); }}>
                        <ShoppingCart className="w-5 h-5 text-gray-700 hover:text-orange-500 transition-colors" />
                        {cart.length > 0 && (
                            <span className="absolute -top-2 -right-2 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-[#ea5f07] text-[10.5px] font-black text-white shadow ring-2 ring-white">
                                {cart.reduce((total, item) => total + item.qty, 0)}
                            </span>
                        )}
                    </div>

                    {user ? (
                        <div className="flex items-center gap-2 cursor-pointer ml-3 relative group">
                            <Menu className="w-6 h-6 text-gray-700 hover:text-gray-900" />
                            <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                                <div className="p-3 border-b border-gray-100"><span className="block font-medium text-sm text-gray-900">{user?.full_name || 'Profile'}</span></div>
                                <div className="p-2">
                                    <button onClick={() => navigate('/orders')} className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-orange-50 rounded-md font-medium flex items-center gap-2">
                                        <History className="w-4 h-4" /> My Orders
                                    </button>
                                    <button onClick={signOut} className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md font-medium flex items-center gap-2">
                                        <X className="w-4 h-4" /> Log out
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <button onClick={() => navigate('/login')} className="ml-3 px-5 py-2.5 bg-[#ea5f07] text-white text-sm font-bold rounded-lg hover:bg-[#d65e20] transition-colors shadow-[0_4px_14px_0_rgba(234,95,7,0.39)]">
                            Login / Signup
                        </button>
                    )}
                </div>
            </header>

            {/* FULL WIDTH HERO SECTION */}
            {!selectedRestaurant && (
                <div className="relative w-full h-[380px] md:h-[450px] flex flex-col items-center justify-center text-center px-4 shadow-inner">
                    <div className="absolute inset-0 bg-gradient-to-br from-[#ff922b] to-[#ea5f07] z-0"></div>
                    <div className="absolute inset-0 z-0 opacity-20" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1543362906-acfc16c67564?w=1600&q=80)', backgroundSize: 'cover', backgroundPosition: 'center', mixBlendMode: 'overlay' }}></div>

                    <div className="relative z-10 w-full max-w-3xl flex flex-col items-center pt-6">
                        <h1 className="text-[2.5rem] md:text-5xl font-bold text-white mb-6 flex items-center justify-center gap-2 tracking-wide" style={{ fontFamily: 'serif' }}>
                            <span className="text-xl md:text-2xl text-[#fde047] rotate-[-15deg] font-sans">✧</span>
                            NutriKart
                            <span className="text-xl md:text-2xl text-[#fde047] rotate-[15deg] font-sans">✧</span>
                        </h1>
                        <p className="text-white text-[1.1rem] md:text-lg font-semibold mb-10 max-w-[28rem] px-4 leading-relaxed" style={{ fontFamily: 'serif' }}>
                            Healthy meals delivered to your door. Track nutrition, plan meals, and eat better.
                        </p>

                        <div className="relative w-[95%] max-w-[34rem] mb-8">
                            <div className="bg-white rounded-[6px] px-4 py-3 md:py-[18px] flex items-center shadow-md">
                                <Search className="w-[18px] h-[18px] text-gray-400 shrink-0" />
                                <input
                                    type="text"
                                    placeholder="Search for dishes or restaurants..."
                                    className="w-full pl-3 bg-transparent border-none outline-none text-gray-800 placeholder-gray-500 text-sm md:text-[15px] font-medium"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onFocus={() => setIsHeroSearchFocused(true)}
                                    onBlur={() => setTimeout(() => setIsHeroSearchFocused(false), 200)}
                                />
                            </div>

                            {/* Suggestions Dropdown */}
                            {isHeroSearchFocused && (searchTerm.length >= 2 || recentSearches.length > 0) && (
                                <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-lg shadow-2xl border border-gray-100 overflow-hidden text-left z-[100] max-h-[60vh] flex flex-col">
                                    {searchTerm.length < 2 ? (
                                        recentSearches.length > 0 && (
                                            <div className="p-3">
                                                <h4 className="text-xs font-bold text-gray-400 uppercase mb-2 px-1">Recent Searches</h4>
                                                {recentSearches.map((s, idx) => (
                                                    <div key={idx} onClick={() => setSearchTerm(s)} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer text-sm text-gray-700">
                                                        <Search className="w-4 h-4 text-gray-400" /> {s}
                                                    </div>
                                                ))}
                                            </div>
                                        )
                                    ) : (
                                        searchSuggestions.dishes.length === 0 && searchSuggestions.restaurants.length === 0 ? (
                                            <div className="p-8 text-center">
                                                <Search className="w-8 h-8 text-gray-200 mx-auto mb-3" />
                                                <p className="text-gray-500 font-semibold text-sm">No results found for "{searchTerm}"</p>
                                                <p className="text-xs text-gray-400 mt-1">Try popular: Biryani, Dosa, Healthy</p>
                                            </div>
                                        ) : (
                                            <div className="overflow-y-auto">
                                                {/* DISHES FIRST */}
                                                {searchSuggestions.dishes.length > 0 && (
                                                    <div className="p-2">
                                                        <div className="flex items-center justify-between px-2 mb-1 mt-1">
                                                            <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-wider">Dishes</h4>
                                                            <span className="text-[10px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded font-bold">{searchSuggestions.dishes.length}</span>
                                                        </div>
                                                        {searchSuggestions.dishes.map(d => (
                                                            <div key={d.id} onClick={() => { 
                                                                const rid = d.restaurant_id || d.restaurantId;
                                                                console.log("Dish Search Select - Restaurant ID:", rid, "Item ID:", d.id);
                                                                addRecentSearch(searchTerm); 
                                                                navigate(`/restaurant/${rid}?highlightItem=${d.id}`); 
                                                                setSearchTerm(''); 
                                                                setIsHeroSearchFocused(false); 
                                                            }} className="flex items-center gap-3 p-2 hover:bg-orange-50 rounded-lg cursor-pointer transition-colors group">
                                                                <div className="w-12 h-12 shrink-0 rounded-md overflow-hidden relative">
                                                                    <img src={d.image_url} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                                                </div>
                                                                <div className="flex-1 overflow-hidden">
                                                                    <p className="text-sm font-bold text-gray-900 truncate">{d.name}</p>
                                                                    <div className="flex items-center gap-2 text-[10px]">
                                                                        <span className="text-gray-500 truncate">{d.restaurantName}</span>
                                                                        {d.nutrients && <span className="bg-green-50 text-green-600 px-1 py-0.5 rounded font-semibold">{d.nutrients.protein}g protein</span>}
                                                                    </div>
                                                                </div>
                                                                <span className="text-sm font-black text-orange-600">₹{d.price}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {searchSuggestions.dishes.length > 0 && searchSuggestions.restaurants.length > 0 && <div className="h-1.5 bg-gray-50/80 w-full" />}

                                                {/* RESTAURANTS AFTER */}
                                                {searchSuggestions.restaurants.length > 0 && (
                                                    <div className="p-2">
                                                        <div className="flex items-center justify-between px-2 mb-2 mt-1">
                                                            <h4 className="text-[11px] font-black text-gray-400 uppercase tracking-wider">Restaurants</h4>
                                                        </div>
                                                        {searchSuggestions.restaurants.map(r => (
                                                            <div key={r.id} onClick={() => { 
                                                                console.log("Restaurant Search Select - ID:", r.id);
                                                                addRecentSearch(searchTerm); 
                                                                navigate(`/restaurant/${r.id}`); 
                                                                setSearchTerm(''); 
                                                                setIsHeroSearchFocused(false); 
                                                            }} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors">
                                                                <img src={r.restaurant_img_url} alt="" className="w-10 h-10 rounded-full object-cover border border-gray-100" />
                                                                <div className="flex-1 overflow-hidden">
                                                                    <p className="text-sm font-bold text-gray-900 truncate">{r.name} — {r.address || 'Hyderabad'}</p>
                                                                    <p className="text-[10px] text-gray-500 truncate">{r.cuisine_type} • ⭐ {r.rating || '4.5'} rated</p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4 w-[95%] max-w-[34rem]">
                            <button className="flex-1 bg-white text-[#d65e20] font-bold text-[13px] md:text-sm py-[14px] px-6 rounded-[6px] shadow-sm flex items-center justify-center gap-3 hover:bg-gray-50 transition-colors uppercase tracking-wide">
                                <span className="opacity-90">🍽️</span> Browse Restaurants
                            </button>
                            <button
                                onClick={() => navigate('/customer/meal-planner')}
                                className="flex-1 bg-transparent border border-white/80 text-white font-bold text-[13px] md:text-sm py-[14px] px-6 rounded-[6px] hover:bg-white/10 transition-colors flex items-center justify-center gap-3 uppercase tracking-wide">
                                <span className="opacity-90">📅</span> Plan Your Meals
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <main className="max-w-[1400px] mx-auto px-4 md:px-8 py-8 md:py-12 bg-[#faf9f6]">

                {!selectedRestaurant ? (
                    <>
                        {/* 0️⃣ Order our best food options (Circular Icons) */}
                        <div className="mb-14">
                            <div className="flex justify-between items-center mb-8">
                                <h2 className="text-[1.75rem] md:text-3xl font-bold text-[#111827]" style={{ fontFamily: 'serif' }}>Order our best food options</h2>
                                <div className="flex gap-3">
                                    <button className="w-10 h-10 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-600 hover:border-gray-300 transition-colors shadow-sm">
                                        <ChevronRight className="w-5 h-5 rotate-180" strokeWidth={1.5} />
                                    </button>
                                    <button className="w-10 h-10 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-600 hover:border-gray-300 transition-colors shadow-sm">
                                        <ChevronRight className="w-5 h-5" strokeWidth={1.5} />
                                    </button>
                                </div>
                            </div>

                            {loadingBest ? (
                                <div className="flex gap-6 overflow-hidden">
                                    {[1, 2, 3, 4, 5].map(n => <div key={n} className="min-w-[220px] h-64 bg-gray-200 animate-pulse rounded-2xl"></div>)}
                                </div>
                            ) : bestOptions.length === 0 ? (
                                <div className="text-center py-10 bg-white rounded-2xl border border-gray-100 w-full">
                                    <p className="text-gray-500 font-bold">No best food options available right now 😅</p>
                                    <p className="text-sm text-gray-400">Try searching for other delicious items!</p>
                                </div>
                            ) : (
                                <div className="flex overflow-x-auto pb-6 gap-6 md:gap-8 hide-scrollbar scroll-smooth px-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                                    {bestOptions.map((item, idx) => {
                                        const isVeg = item.nutrients?.non_veg === 0;
                                        return (
                                                <div
                                                    key={item.id}
                                                    onClick={() => {
                                                        const rid = item.restaurant_id || item.restaurantId;
                                                        console.log("Navigating to Restaurant:", rid, "Highlighting Item:", item.id);
                                                        navigate(`/restaurant/${rid}?highlightItem=${item.id}`);
                                                    }}
                                                    className="min-w-[240px] md:min-w-[280px] bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl transition-all flex flex-col group cursor-pointer"
                                                >
                                                <div className="relative h-40 w-full shrink-0 overflow-hidden">
                                                    <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                                    <div className={`absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-white shadow-md ${isVeg ? 'bg-green-600' : 'bg-red-500'}`}>
                                                        {isVeg ? 'Veg' : 'Non-Veg'}
                                                    </div>
                                                </div>
                                                <div className="p-3 flex-1 flex flex-col">
                                                    <h3 className="text-[14px] font-bold text-gray-900 leading-snug mb-0.5 truncate">{item.name}</h3>
                                                    <p className="text-gray-500 text-[10px] font-semibold mb-2 truncate">
                                                        {item.restaurantName} — {item.restaurantAddress}
                                                    </p>

                                                    {/* Nutrition Dashboard */}
                                                    <div className="flex flex-wrap gap-x-2 gap-y-1 mb-3 text-[9px] font-bold">
                                                        {item.nutrients?.calories ? (
                                                            <>
                                                                <span className="flex items-center gap-0.5 text-orange-600 bg-orange-50 px-1 rounded-md">🔥{item.nutrients.calories}</span>
                                                                <span className="flex items-center gap-0.5 text-blue-600 bg-blue-50 px-1 rounded-md">💪{item.nutrients.protein}g</span>
                                                                <span className="flex items-center gap-0.5 text-amber-600 bg-amber-50 px-1 rounded-md">🍞{item.nutrients.carbs}g</span>
                                                                <span className="flex items-center gap-0.5 text-yellow-600 bg-yellow-50 px-1 rounded-md">🧈{item.nutrients.fat}g</span>
                                                            </>
                                                        ) : (
                                                            <span className="text-[9px] text-gray-400 italic">No nutrition info</span>
                                                        )}
                                                    </div>

                                                    <div className="flex items-center justify-between mt-auto">
                                                        <span className="text-sm font-black text-gray-900">₹{item.price}</span>
                                                        {cart.find(i => i.id === item.id && (i.restaurantId === (item.restaurant_id || item.restaurantId) || i.restaurant_id === (item.restaurant_id || item.restaurantId))) ? (
                                                            <div className="flex items-center bg-[#ea5f07] rounded shadow-sm text-white font-bold h-[26px] overflow-hidden">
                                                                <button onClick={(e) => { e.stopPropagation(); updateQty(item.id, -1, item.restaurant_id || item.restaurantId); }} className="w-[24px] flex items-center justify-center hover:bg-black/10 transition-colors h-full"><Minus size={12} /></button>
                                                                <span className="w-5 text-center text-[11px]">{cart.find(i => i.id === item.id && (i.restaurantId === (item.restaurant_id || item.restaurantId) || i.restaurant_id === (item.restaurant_id || item.restaurantId))).qty}</span>
                                                                <button onClick={(e) => { e.stopPropagation(); updateQty(item.id, 1, item.restaurant_id || item.restaurantId); }} className="w-[24px] flex items-center justify-center hover:bg-black/10 transition-colors h-full"><Plus size={12} /></button>
                                                            </div>
                                                        ) : (
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); addToCart(item); }}
                                                                className="bg-[#ea5f07] text-white px-3 py-1 rounded-lg text-[10px] font-bold"
                                                            >
                                                                + Add
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                            {/* Hide scrollbar styles embedded via tailwind extension or custom css in index.html, handled with inline styles here for ease */}
                            <style>{`
                                .hide-scrollbar::-webkit-scrollbar {
                                    display: none;
                                }
                            `}</style>
                        </div>

                        {/* 1️⃣ Browse by Category */}
                        <div className="mb-14">
                            <div className="flex items-center gap-3 mb-6">
                                <ChefHat className="w-7 h-7 text-[#ea5f07]" strokeWidth={2.5} />
                                <h2 className="text-[1.65rem] font-bold text-[#111827]">Browse by Category</h2>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5">
                                {[
                                    { name: 'Breakfast', icon: '☀️', color: 'from-amber-200 to-orange-400' },
                                    { name: 'Lunch', icon: '🍱', color: 'from-emerald-200 to-green-500' },
                                    { name: 'Dinner', icon: '🌙', color: 'from-blue-300 to-indigo-500' },
                                    { name: 'Snacks', icon: '🍿', color: 'from-pink-300 to-rose-400' },
                                    { name: 'Desserts', icon: '🍰', color: 'from-purple-300 to-fuchsia-400' },
                                    { name: 'Beverages', icon: '🥤', color: 'from-cyan-200 to-blue-400' }
                                ].map((cat, idx) => (
                                    <div key={idx} onClick={() => {
                                        setSearchTerm(cat.name);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                        setTimeout(() => { document.querySelector('input[placeholder="Search restaurants or food items"]')?.focus(); }, 100);
                                    }} className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col items-center justify-center gap-4 cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                                        <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl bg-gradient-to-br ${cat.color} shadow-md text-white`}>{cat.icon}</div>
                                        <span className="font-bold text-gray-700 text-[14px]">{cat.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ⭐ Top Rated Restaurants */}
                        <div className="mb-14">
                            <div className="flex items-center gap-3 mb-6">
                                <Star className="w-7 h-7 fill-amber-400 text-amber-400" strokeWidth={0} />
                                <h2 className="text-[1.65rem] font-bold text-[#111827]">Top Rated Restaurants</h2>
                            </div>

                            {loadingTopRated ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {[1, 2, 3].map(n => <div key={n} className="animate-pulse h-48 bg-gray-200 rounded-2xl"></div>)}
                                </div>
                            ) : topRatedRestaurants.length === 0 ? (
                                <p className="text-gray-400 italic">No ratings available yet.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {topRatedRestaurants.map(rest => (
                                        <div key={rest.id} onClick={() => handleRestaurantSelect(rest)} className="bg-white rounded-2xl p-4 border border-gray-100 hover:shadow-xl transition-all cursor-pointer flex gap-4">
                                            <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0">
                                                <img src={rest.restaurant_img_url} className="w-full h-full object-cover" alt={rest.name} />
                                            </div>
                                            <div className="flex flex-col justify-center">
                                                <h3 className="font-bold text-lg text-gray-900">{rest.name}</h3>
                                                <p className="text-amber-500 font-black flex items-center gap-1 my-1">
                                                    ⭐ {rest.rating || '4.0'} rated
                                                </p>
                                                <p className="text-gray-400 text-sm flex items-center gap-1">
                                                    📍 {rest.address || 'Hyderabad'}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* 2️⃣ Popular Dishes */}
                        <div className="mb-14">
                            <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                                <div className="flex items-center gap-3">
                                    <Flame className="w-7 h-7 text-[#ea5f07]" strokeWidth={2.5} />
                                    <div>
                                        <h2 className="text-[1.65rem] font-bold text-[#111827] leading-tight">Popular Dishes</h2>
                                        <p className="text-sm text-gray-500 font-medium">Top 10 most-ordered dishes across all restaurants</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center gap-2 text-gray-500 text-sm font-semibold">
                                        <Filter className="w-4 h-4" />
                                        <select value={popularDishSort} onChange={(e) => setPopularDishSort(e.target.value)} className="bg-gray-100 border-0 text-gray-700 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-orange-300 cursor-pointer font-semibold">
                                            <option>Default (Most Popular)</option>
                                            <option>Price: Low to High</option>
                                            <option>Price: High to Low</option>
                                        </select>
                                    </div>
                                    <select value={popularDishFilter} onChange={(e) => setPopularDishFilter(e.target.value)} className="bg-gray-100 border-0 text-gray-700 rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-orange-300 cursor-pointer font-semibold">
                                        <option>All Items</option>
                                        <option>Veg Only</option>
                                        <option>Non-Veg Only</option>
                                        <option>High Protein</option>
                                        <option>Low Calorie</option>
                                    </select>
                                </div>
                            </div>

                            {loadingPopular ? (
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => (
                                        <div key={n} className="animate-pulse rounded-2xl overflow-hidden">
                                            <div className="h-44 bg-gray-200"></div>
                                            <div className="p-3 bg-white space-y-2">
                                                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                                                <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : popularDishes.length === 0 ? (
                                <div className="text-center py-14 bg-white rounded-2xl border border-gray-100">
                                    <Flame className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                                    <p className="text-gray-500 font-semibold">No popular dishes found at the moment.</p>
                                    <p className="text-sm text-gray-400 mt-1">Check back soon – our chefs are cooking!</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
                                    {popularDishes
                                        .filter(dish => {
                                            if (popularDishFilter === 'Veg Only') return dish.non_veg === 0;
                                            if (popularDishFilter === 'Non-Veg Only') return dish.non_veg === 1;
                                            if (popularDishFilter === 'High Protein') return (dish.nutrients?.protein || 0) >= 20;
                                            if (popularDishFilter === 'Low Calorie') return (dish.nutrients?.calories || 9999) <= 400;
                                            return true;
                                        })
                                        .sort((a, b) => {
                                            if (popularDishSort === 'Price: Low to High') return a.price - b.price;
                                            if (popularDishSort === 'Price: High to Low') return b.price - a.price;
                                            return 0;
                                        })
                                        .map((dish, idx) => {
                                            const isVeg = dish.non_veg === 0;
                                            return (
                                                <div
                                                    key={dish.id}
                                                    onClick={() => {
                                                        const rid = dish.restaurant_id || dish.restaurantId;
                                                        console.log("Navigating to Restaurant:", rid, "Highlighting Item:", dish.id);
                                                        navigate(`/restaurant/${rid}?highlightItem=${dish.id}`);
                                                    }}
                                                    className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col group cursor-pointer"
                                                >
                                                    {/* Image */}
                                                    <div className="relative h-44 w-full shrink-0 overflow-hidden">
                                                        <img
                                                            src={dish.image_url}
                                                            alt={dish.name}
                                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                                            onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'; }}
                                                        />
                                                        {/* Veg/Non-Veg badge */}
                                                        <div className={`absolute top-2 right-2 flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-white shadow-md ${isVeg ? 'bg-green-600' : 'bg-red-500'
                                                            }`}>
                                                            <div className="w-2.5 h-2.5 bg-white rounded-sm border border-current flex items-center justify-center">
                                                                <span className={`w-1.5 h-1.5 rounded-full ${isVeg ? 'bg-green-600' : 'bg-red-500'}`}></span>
                                                            </div>
                                                            {isVeg ? 'Veg' : 'Non-Veg'}
                                                        </div>
                                                    </div>

                                                    {/* Info */}
                                                    <div className="p-3 flex-1 flex flex-col">
                                                        <h3 className="text-[13px] font-bold text-gray-900 leading-snug mb-0.5 line-clamp-2">{dish.name}</h3>
                                                        <p className="text-gray-400 text-[11px] font-medium mb-2 truncate">{dish.restaurantName} — {dish.restaurantAddress || 'Hyderabad'}</p>

                                                        {/* Nutrition Dashboard */}
                                                        <div className="flex flex-wrap gap-x-2 gap-y-1 mb-3 text-[10px] font-bold">
                                                            {dish.nutrients?.calories ? (
                                                                <>
                                                                    <span className="flex items-center gap-1 text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">🔥</span>{dish.nutrients.calories} kcal</span>
                                                                    <span className="flex items-center gap-1 text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">💪</span>{dish.nutrients.protein}g protein</span>
                                                                    <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">🍞</span>{dish.nutrients.carbs}g carbs</span>
                                                                    <span className="flex items-center gap-1 text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">🧈</span>{dish.nutrients.fat}g fat</span>
                                                                </>
                                                            ) : (
                                                                <span className="text-gray-400 font-medium italic py-0.5">Nutrition info not available</span>
                                                            )}
                                                        </div>

                                                        {/* Restaurants count */}
                                                        {dish.restaurant_count > 1 && (
                                                            <p className="text-[10px] text-gray-400 mb-2">
                                                                🏪 Available at <span className="font-bold text-gray-600">{dish.restaurant_count}</span> restaurants
                                                            </p>
                                                        )}

                                                        {/* Price + Add */}
                                                        <div className="flex items-center justify-between border-t border-gray-50 pt-2 mt-auto">
                                                            <span className="text-[17px] font-black text-gray-900">₹{dish.price}</span>
                                                            {cart.find(i => i.id === dish.id && (i.restaurantId === (dish.restaurant_id || dish.restaurantId) || i.restaurant_id === (dish.restaurant_id || dish.restaurantId))) ? (
                                                                <div className="flex items-center bg-[#ea5f07] rounded shadow-sm text-white font-bold h-[28px] overflow-hidden">
                                                                    <button onClick={(e) => { e.stopPropagation(); updateQty(dish.id, -1, dish.restaurant_id || dish.restaurantId); }} className="w-[28px] flex items-center justify-center hover:bg-black/10 transition-colors h-full"><Minus size={13} /></button>
                                                                    <span className="w-6 text-center text-[12px]">{cart.find(i => i.id === dish.id && (i.restaurantId === (dish.restaurant_id || dish.restaurantId) || i.restaurant_id === (dish.restaurant_id || dish.restaurantId))).qty}</span>
                                                                    <button onClick={(e) => { e.stopPropagation(); updateQty(dish.id, 1, dish.restaurant_id || dish.restaurantId); }} className="w-[28px] flex items-center justify-center hover:bg-black/10 transition-colors h-full"><Plus size={13} /></button>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); addToCart(dish); }}
                                                                    className="bg-[#ea5f07] text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-orange-700 transition-colors shadow-sm shadow-orange-400/30"
                                                                >
                                                                    <Plus size={12} strokeWidth={3} /> Add
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    }
                                </div>
                            )}
                        </div>

                        {/* Order History View (Conditional) */}
                        {currentPath === '/orders' && (
                            <div className="fixed inset-0 z-[100] bg-gray-50 overflow-y-auto pt-[70px]">
                                <div className="max-w-4xl mx-auto px-4 py-10">
                                    <div className="flex items-center justify-between mb-8">
                                        <div className="flex items-center gap-3">
                                            <History className="w-8 h-8 text-orange-600" />
                                            <h1 className="text-3xl font-black text-gray-900">Your Orders</h1>
                                        </div>
                                        <button onClick={() => navigate('/')} className="bg-white px-4 py-2 rounded-lg border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                                            Back to Home
                                        </button>
                                    </div>

                                    {loadingOrders ? (
                                        <div className="space-y-4">
                                            {[1, 2, 3].map(n => <div key={n} className="animate-pulse h-48 bg-gray-200 rounded-2xl"></div>)}
                                        </div>
                                    ) : orders.length === 0 ? (
                                        <div className="bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm">
                                            <div className="w-20 h-20 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center mx-auto mb-6">
                                                <Package className="w-10 h-10" />
                                            </div>
                                            <h3 className="text-xl font-bold text-gray-900 mb-2">No orders yet</h3>
                                            <p className="text-gray-500 mb-8">When you order, they'll appear here for you to track and enjoy again.</p>
                                            <button onClick={() => navigate('/')} className="bg-orange-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-orange-700 transition-colors">
                                                Order Now
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-6">
                                            {orders.map((order) => {
                                                // ── Tracking stepper definition ──
                                                const TRACK_STEPS = [
                                                    { key: 'placed',            emoji: '🛒', label: 'Placed' },
                                                    { key: 'confirmed',         emoji: '✅', label: 'Confirmed' },
                                                    { key: 'preparing',         emoji: '👨‍🍳', label: 'Preparing' },
                                                    { key: 'ready_for_pickup',  emoji: '🥡', label: 'Ready' },
                                                    { key: 'assigned_to_rider', emoji: '🛵', label: 'Rider Assigned' },
                                                    { key: 'picked_up',         emoji: '📦', label: 'Picked Up' },
                                                    { key: 'out_for_delivery',  emoji: '⚡', label: 'On the Way' },
                                                    { key: 'delivered',         emoji: '🎉', label: 'Delivered' },
                                                ];
                                                const ORDER_SEQUENCE = TRACK_STEPS.map(s => s.key);
                                                const currentIdx = ORDER_SEQUENCE.indexOf(order.status);
                                                const isTerminal = ['undelivered', 'rejected'].includes(order.status);

                                                const statusSubtitle = {
                                                    placed:            'Waiting for restaurant to confirm.',
                                                    confirmed:         'Restaurant accepted your order!',
                                                    preparing:         'Chef is working on it! 🍳',
                                                    ready_for_pickup:  'Food is ready, waiting for rider.',
                                                    assigned_to_rider: order.riderName ? `🛵 ${order.riderName} is on the way to pick up!` : '🛵 Rider assigned, heading to restaurant.',
                                                    picked_up:         order.riderName ? `📦 ${order.riderName} has picked up your order!` : '📦 Rider has picked up your order!',
                                                    out_for_delivery:  order.riderName ? `⚡ ${order.riderName} is heading to you!` : '⚡ Your food is on the way!',
                                                    delivered:         'Enjoy your meal! 🎉',
                                                    undelivered:       'Delivery failed. Contact support.',
                                                    rejected:          'Order was rejected by the restaurant.',
                                                };

                                                const statusBadgeColor =
                                                    order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                                                    ['rejected', 'undelivered'].includes(order.status) ? 'bg-red-100 text-red-700' :
                                                    ['out_for_delivery', 'picked_up'].includes(order.status) ? 'bg-indigo-100 text-indigo-700' :
                                                    order.status === 'assigned_to_rider' ? 'bg-orange-100 text-orange-700' :
                                                    'bg-yellow-100 text-yellow-700';

                                                const statusLabel = {
                                                    placed:            '🛒 Order Placed',
                                                    confirmed:         '✅ Restaurant Confirmed',
                                                    preparing:         '👨‍🍳 Chef is Preparing',
                                                    ready_for_pickup:  '🥡 Food is Ready!',
                                                    assigned_to_rider: '🛵 Rider Assigned',
                                                    picked_up:         '📦 Rider Picked Up',
                                                    out_for_delivery:  '⚡ Out for Delivery',
                                                    delivered:         '🎉 Delivered!',
                                                    undelivered:       '❌ Delivery Failed',
                                                    rejected:          '🚫 Rejected',
                                                }[order.status] || order.status?.toUpperCase();

                                                return (
                                                    <div key={order.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-shadow hover:shadow-md ${
                                                        ['assigned_to_rider','picked_up','out_for_delivery'].includes(order.status)
                                                            ? 'border-orange-200 ring-1 ring-orange-200/60'
                                                            : 'border-gray-100'
                                                    }`}>
                                                        {/* Active delivery highlight strip */}
                                                        {['assigned_to_rider','picked_up','out_for_delivery'].includes(order.status) && (
                                                            <div className="bg-gradient-to-r from-orange-500 to-orange-400 text-white text-[11px] font-black uppercase tracking-widest py-1.5 px-5 flex items-center gap-2">
                                                                <span className="animate-pulse">●</span> Live — Your order is on the move
                                                            </div>
                                                        )}

                                                        <div className="p-6">
                                                            {/* Header row */}
                                                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                                                                <div>
                                                                    <h4 className="text-xl font-black text-gray-900 mb-0.5">{order.restaurantName}</h4>
                                                                    <div className="flex items-center gap-2 text-xs text-gray-400">
                                                                        <Clock className="w-3.5 h-3.5" />
                                                                        {new Date(order.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                                                    </div>
                                                                </div>
                                                                <div className="flex flex-col items-end gap-1 shrink-0">
                                                                    <span className={`px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-tighter shadow-sm ${statusBadgeColor}`}>
                                                                        {statusLabel}
                                                                    </span>
                                                                    <span className="text-2xl font-black text-gray-900">₹{order.total_amount}</span>
                                                                </div>
                                                            </div>

                                                            {/* Status subtitle */}
                                                            <p className={`text-sm font-semibold mb-5 ${
                                                                isTerminal ? 'text-red-500' :
                                                                order.status === 'delivered' ? 'text-green-600' :
                                                                ['assigned_to_rider','picked_up','out_for_delivery'].includes(order.status) ? 'text-orange-600' :
                                                                'text-gray-500'
                                                            }`}>
                                                                {statusSubtitle[order.status] || 'Processing your order...'}
                                                            </p>

                                                            {/* ── LIVE TRACKING STEPPER ── */}
                                                            {!isTerminal && (
                                                                <div className="mb-5 overflow-x-auto pb-1">
                                                                    <div className="flex items-center min-w-max">
                                                                        {TRACK_STEPS.map((step, idx) => {
                                                                            const done = idx <= currentIdx;
                                                                            const active = idx === currentIdx;
                                                                            return (
                                                                                <div key={step.key} className="flex items-center">
                                                                                    <div className="flex flex-col items-center">
                                                                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs border-2 transition-all ${
                                                                                            active ? 'bg-orange-500 border-orange-500 text-white shadow-md scale-110' :
                                                                                            done   ? 'bg-green-500 border-green-500 text-white' :
                                                                                                     'bg-gray-100 border-gray-200 text-gray-400'
                                                                                        }`}>
                                                                                            {step.emoji}
                                                                                        </div>
                                                                                        <span className={`text-[9px] font-black mt-1 text-center leading-none ${
                                                                                            active ? 'text-orange-600' : done ? 'text-green-600' : 'text-gray-400'
                                                                                        }`}>{step.label}</span>
                                                                                    </div>
                                                                                    {idx < TRACK_STEPS.length - 1 && (
                                                                                        <div className={`w-6 h-0.5 mx-1 rounded mt-[-10px] ${idx < currentIdx ? 'bg-green-400' : 'bg-gray-200'}`} />
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Rider info pill */}
                                                            {order.riderName && ['assigned_to_rider','picked_up','out_for_delivery'].includes(order.status) && (
                                                                <div className="flex items-center gap-2 bg-orange-50 border border-orange-100 rounded-xl px-3 py-2 mb-4">
                                                                    <span className="text-lg">🛵</span>
                                                                    <div>
                                                                        <p className="text-[10px] font-black text-orange-400 uppercase tracking-widest">Your Delivery Partner</p>
                                                                        <p className="text-sm font-black text-gray-900">{order.riderName}</p>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Order items */}
                                                            <div className="space-y-2 pt-4 border-t border-gray-50">
                                                                {order.items.map((item, idx) => (
                                                                    <div key={idx} className="flex justify-between items-center text-sm">
                                                                        <span className="text-gray-700 font-medium">
                                                                            {item.quantity} × {item.name}
                                                                        </span>
                                                                        <span className="text-gray-500 font-semibold">₹{item.price * item.quantity}</span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                    )}
                                </div>
                            </div>
                        )}

                        {/* Search Results */}
                        {searchTerm.length >= 2 && (
                            <div className="mb-14">
                                <div className="flex items-center gap-3 mb-8">
                                    <Search className="w-7 h-7 text-blue-600" strokeWidth={2.5} />
                                    <h2 className="text-[1.65rem] font-bold text-[#111827]">Restaurants Matching "{searchTerm}"</h2>
                                    <span className="text-gray-400 font-medium">({restaurants.length} found)</span>
                                </div>

                                {isLoading ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {[1, 2, 3].map(n => <div key={n} className="animate-pulse h-48 bg-gray-200 rounded-2xl"></div>)}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {restaurants.length === 0 ? (
                                            <div className="col-span-full py-12 text-center bg-white rounded-3xl border border-gray-100 shadow-sm">
                                                <Search className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                                                <p className="text-gray-500 font-bold text-lg">We couldn't find any restaurants named "{searchTerm}"</p>
                                                <p className="text-sm text-gray-400 mt-1">Try a different keyword or explore the categories above.</p>
                                            </div>
                                        ) : (
                                            restaurants.map(rest => (
                                                <div key={rest.id} onClick={() => handleRestaurantSelect(rest)} className="bg-white rounded-2xl p-4 border border-gray-100 hover:shadow-xl transition-all cursor-pointer flex gap-4 group">
                                                    <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0">
                                                        <img src={rest.restaurant_img_url} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={rest.name} />
                                                    </div>
                                                    <div className="flex flex-col justify-center">
                                                        <h3 className="font-bold text-lg text-gray-900 leading-tight mb-1">{rest.name}</h3>
                                                        <p className="text-amber-500 font-black flex items-center gap-1 my-1">
                                                            ⭐ {rest.rating || '4.0'} rated
                                                        </p>
                                                        <p className="text-gray-400 text-sm flex items-center gap-1">
                                                            📍 {rest.address || 'Hyderabad'}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    /* MENU SECTION (When Restaurant Selected) */
                    <div>
                        <button onClick={() => { setSelectedRestaurant(null); navigate('/home'); }} className="mb-6 flex items-center text-sm font-semibold text-gray-500 hover:text-orange-600 transition-colors">
                            <ChevronRight className="w-4 h-4 mr-1 rotate-180" /> Back to Restaurants
                        </button>

                        <div className="flex flex-col lg:flex-row gap-8">
                            <div className="flex-1">
                                <div className="flex items-center justify-between mb-8">
                                    <div className="flex-1">
                                        <h1 className="text-4xl font-black text-gray-900 mb-2">{selectedRestaurant.name}</h1>
                                        <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
                                            <span className="flex items-center gap-1 text-amber-500 bg-amber-50 px-2 py-0.5 rounded-full ring-1 ring-amber-200">
                                                ⭐ {selectedRestaurant.rating || '4.5'} rated
                                            </span>
                                            <span className="flex items-center gap-1 text-gray-500">
                                                📍 {selectedRestaurant.address || 'Hyderabad'}
                                            </span>
                                            <span className="text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full uppercase text-[10px] tracking-widest">
                                                {selectedRestaurant.cuisine_type}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="hidden sm:block w-32 h-32 rounded-2xl overflow-hidden shadow-2xl border-4 border-white shrink-0 group">
                                        <img src={selectedRestaurant.restaurant_img_url} alt={selectedRestaurant.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                    </div>
                                </div>

                                <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 pb-2 border-b border-gray-200 gap-4">
                                    <h2 className="text-xl font-bold">Menu Items</h2>
                                    <div className="flex items-center gap-4">
                                        <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-gray-700">
                                            <input type="checkbox" checked={filters.isVegetarian} onChange={(e) => setFilters({ ...filters, isVegetarian: e.target.checked, isNonVeg: false })} className="w-4 h-4 text-green-600 rounded border-gray-300 focus:ring-green-500" />
                                            <span className="flex items-center gap-1"><div className="w-3 h-3 border border-green-600 flex items-center justify-center rounded-sm"><div className="w-1.5 h-1.5 bg-green-600 rounded-full"></div></div> Veg Only</span>
                                        </label>
                                        <label className="flex items-center gap-2 cursor-pointer text-sm font-bold text-gray-700">
                                            <input type="checkbox" checked={filters.isNonVeg} onChange={(e) => setFilters({ ...filters, isNonVeg: e.target.checked, isVegetarian: false })} className="w-4 h-4 text-red-500 rounded border-gray-300 focus:ring-red-500" />
                                            <span className="flex items-center gap-1"><div className="w-3 h-3 border border-red-500 flex items-center justify-center rounded-sm"><div className="w-1.5 h-1.5 bg-red-500 rounded-full"></div></div> Non-Veg Only</span>
                                        </label>
                                    </div>
                                </div>

                                {menuLoading ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                        {[1, 2, 3].map(n => <div key={n} className="animate-pulse h-64 bg-gray-200 rounded-xl"></div>)}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                        {menuItems
                                            .filter(item => {
                                                if (filters.isVegetarian) return item.nutrients?.non_veg === 0;
                                                if (filters.isNonVeg) return item.nutrients?.non_veg === 1;
                                                return true;
                                            })
                                            .map(item => (
                                                <div key={item.id} className={`bg-white rounded-xl overflow-hidden shadow-sm border-2 transition-all flex flex-col ${item.isHighlighted ? 'border-orange-500 ring-4 ring-orange-100 scale-[1.02] shadow-xl' : 'border-gray-100 hover:shadow-md'}`}>
                                                    <div className="relative h-[220px] w-full shrink-0">
                                                        {item.isHighlighted && (
                                                            <div className="absolute top-0 right-0 bg-orange-500 text-white px-3 py-1 text-[10px] font-black uppercase tracking-widest z-10 rounded-bl-lg shadow-lg">
                                                                ✨ Selected Item
                                                            </div>
                                                        )}
                                                        <img src={item.image_url || item.nutrients?.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'} alt={item.name} className="w-full h-full object-cover" />
                                                        {/* Veg / Non-Veg badge */}
                                                        <div className={`absolute top-2 left-2 flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold text-white shadow ${item.non_veg === 0 ? 'bg-green-600' : 'bg-red-500'}`}>
                                                            <div className="w-2.5 h-2.5 bg-white rounded-sm border border-current flex items-center justify-center">
                                                                <span className={`w-1.5 h-1.5 rounded-full ${item.non_veg === 0 ? 'bg-green-600' : 'bg-red-500'}`}></span>
                                                            </div>
                                                            {item.non_veg === 0 ? 'Veg' : 'Non-Veg'}
                                                        </div>
                                                    </div>
                                                    <div className="p-4 flex-1 flex flex-col">
                                                        <h3 className="text-[17px] font-bold text-[#111827] mb-1.5">{item.name}</h3>
                                                        <p className="text-gray-500 text-[12px] line-clamp-2 h-[36px] mb-3">{item.description}</p>

                                                        {/* Nutrition Dashboard */}
                                                        <div className="flex flex-wrap gap-x-2 gap-y-1 mb-4 text-[10px] font-bold">
                                                            {item.nutrients?.calories ? (
                                                                <>
                                                                    <span className="flex items-center gap-1 text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">🔥</span>{item.nutrients.calories} kcal</span>
                                                                    <span className="flex items-center gap-1 text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">💪</span>{item.nutrients.protein}g protein</span>
                                                                    <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">🍞</span>{item.nutrients.carbs}g carbs</span>
                                                                    <span className="flex items-center gap-1 text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded-md"><span className="text-[12px]">🧈</span>{item.nutrients.fat}g fat</span>
                                                                </>
                                                            ) : (
                                                                <span className="text-gray-400 font-medium italic py-0.5">Nutrition info not available</span>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center justify-between mt-auto border-t border-gray-50 pt-3">
                                                            <span className="text-[19px] font-black text-[#ea5f07]">₹{item.price}</span>
                                                            {cart.find(i => i.id === item.id && i.restaurantId === selectedRestaurant.id) ? (
                                                                <div className="flex items-center bg-[#ea5f07] rounded shadow-sm text-white font-bold h-[32px] overflow-hidden">
                                                                    <button onClick={(e) => { e.stopPropagation(); updateQty(item.id, -1, selectedRestaurant.id); }} className="w-[32px] flex items-center justify-center hover:bg-black/10 transition-colors h-full"><Minus size={14} /></button>
                                                                    <span className="w-6 text-center text-[13px]">{cart.find(i => i.id === item.id && i.restaurantId === selectedRestaurant.id).qty}</span>
                                                                    <button onClick={(e) => { e.stopPropagation(); updateQty(item.id, 1, selectedRestaurant.id); }} className="w-[32px] flex items-center justify-center hover:bg-black/10 transition-colors h-full"><Plus size={14} /></button>
                                                                </div>
                                                            ) : (
                                                                <button onClick={(e) => { e.stopPropagation(); addToCart(item); }} className="px-4 py-[6px] bg-[#ea5f07] text-white font-bold text-[13px] rounded shadow-sm hover:bg-[#d65e20] transition-colors flex items-center gap-1.5"><Plus size={13} strokeWidth={3} /> Add</button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {/* Cart Slider */}
            {isCartOpen && (
                <>
                    <div className="fixed inset-0 bg-black/40 z-[60] backdrop-blur-sm transition-opacity" onClick={() => setIsCartOpen(false)}></div>
                    <div className="fixed top-0 right-0 h-full w-full max-w-[400px] bg-white z-[70] shadow-2xl overflow-y-auto transform transition-transform duration-300 ease-in-out flex flex-col">
                        <div className="p-6 flex-1 flex flex-col">
                            <div className="flex justify-between items-center mb-6 pt-2">
                                <h2 className="text-2xl font-black">Your Cart</h2>
                                <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X className="w-6 h-6 text-gray-500" /></button>
                            </div>
                            {cart.length === 0 ? (
                                <div className="flex-1 flex flex-col justify-center items-center text-center py-12">
                                    <ShoppingCart className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                                    <p className="text-lg text-gray-400 font-bold">Cart is empty</p>
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col">
                                    <div className="space-y-4 mb-8 flex-1 overflow-y-auto pr-2">
                                        {cart.map(item => (
                                            <div key={item.id} className="flex items-center justify-between pb-4 border-b border-gray-100">
                                                <div className="flex-1 pr-4">
                                                    <div className="flex flex-col">
                                                        <h4 className="text-sm font-bold text-gray-900 leading-tight">{item.name}</h4>
                                                        {item.restaurantName && <span className="text-[10px] uppercase font-bold text-orange-500 mt-0.5">{item.restaurantName}</span>}
                                                    </div>
                                                    <span className="text-xs text-gray-500 font-semibold block mt-1">₹{item.price}</span>
                                                </div>
                                                <div className="flex items-center bg-white border border-gray-200 rounded-md text-gray-800 font-bold overflow-hidden h-8 shrink-0">
                                                    <button onClick={() => updateQty(item.id, -1, item.restaurantId)} className="w-7 flex items-center justify-center"><Minus size={12} /></button>
                                                    <span className="w-6 text-center text-xs">{item.qty}</span>
                                                    <button onClick={() => updateQty(item.id, 1, item.restaurantId)} className="w-7 flex items-center justify-center text-green-600"><Plus size={12} /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                        <div className="mt-auto">
                                            {/* Nutrition Summary */}
                                            <div className="bg-gray-50 rounded-xl p-4 mb-4">
                                                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Meal Nutrition Summary</h4>
                                                <div className="space-y-2">
                                                    <div className="flex justify-between items-center text-sm">
                                                        <span className="font-semibold text-gray-600">Total Calories</span>
                                                        <span className="font-black text-gray-900">{cartTotals.calories.toFixed(0)} kcal</span>
                                                    </div>
                                                    <div className="flex justify-between items-center text-sm">
                                                        <span className="font-semibold text-gray-600">Protein</span>
                                                        <span className="font-black text-green-600">{cartTotals.protein.toFixed(1)}g</span>
                                                    </div>
                                                    <div className="flex justify-between items-center text-sm">
                                                        <span className="font-semibold text-gray-600">Carbs</span>
                                                        <span className="font-black text-blue-600">{cartTotals.carbs.toFixed(1)}g</span>
                                                    </div>
                                                    <div className="flex justify-between items-center text-sm">
                                                        <span className="font-semibold text-gray-600">Fat</span>
                                                        <span className="font-black text-orange-500">{cartTotals.fat.toFixed(1)}g</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Delivery Address Input */}
                                            <div className="mb-4">
                                                <label className="text-xs font-black text-gray-500 uppercase tracking-wider block mb-1.5">
                                                    📍 Delivery Address <span className="text-red-500">*</span>
                                                </label>
                                                <textarea
                                                    rows={2}
                                                    placeholder="Enter your full delivery address..."
                                                    value={deliveryAddress}
                                                    onChange={(e) => setDeliveryAddress(e.target.value)}
                                                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm font-medium text-gray-800 placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 resize-none transition-all"
                                                />
                                            </div>

                                            <div className="flex justify-between items-end mb-4">
                                                <div>
                                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-0.5">Amount to pay</p>
                                                    <p className="text-2xl font-black text-gray-900">₹{cartTotals.price}</p>
                                                </div>
                                            </div>
                                            <button onClick={handlePlaceOrder} disabled={orderPlacing} className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-xl transition-colors disabled:opacity-60">
                                                {orderPlacing ? 'Processing...' : 'Place Order (COD)'}
                                            </button>
                                        </div>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

        </div>
    );
}
