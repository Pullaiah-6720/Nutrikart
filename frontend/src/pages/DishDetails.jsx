import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { VITE_API_BASE_URL } from '../services/api';
import { Plus, ChevronLeft, Target, ShoppingCart, Info, Utensils, Flame, Sparkles } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function DishDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    
    // Check if dish data was passed via router state
    const initialDish = location.state?.dish || null;
    
    const [dish, setDish] = useState(initialDish);
    const [loading, setLoading] = useState(!initialDish);
    const [error, setError] = useState(null);

    // Mock data for fallback, matching CustomerDashboard's mock data
    const mockPopularDishes = [
        { id: '5965b42d-708a-4911-956d-c97f9174dc59', name: 'Idly', restaurant_id: '1c205494-8a7e-4265-9def-ccf87283f493', restaurantName: 'Tiffin Wala', image_url: 'https://images.unsplash.com/photo-1589301760014-d929f39ce9b1?w=500&q=80', nutrients: { calories: 180, protein: 8, carbs: 32, fat: 2 }, price: 69, tags: ['Vegetarian'] },
        { id: '2f731994-7f2c-4329-9acf-6f7d5cc9dd67', name: 'Plain Dosa', restaurant_id: '1c205494-8a7e-4265-9def-ccf87283f493', restaurantName: 'Tiffin Wala', image_url: 'https://images.unsplash.com/photo-1645177628172-a94c1f96e6db?w=500&q=80', nutrients: { calories: 220, protein: 6, carbs: 45, fat: 3 }, price: 89, tags: ['Vegetarian'] },
        { id: 'f7239081-341e-4321-a3f1-283940123940', name: 'Masala Dosa', restaurant_id: '1c205494-8a7e-4265-9def-ccf87283f493', restaurantName: 'Tiffin Wala', image_url: 'https://images.unsplash.com/photo-1630383244670-b98a4e8d89a2?w=500&q=80', nutrients: { calories: 320, protein: 8, carbs: 52, fat: 12 }, price: 119, tags: ['Vegetarian'] },
        { id: 'e1239081-341e-4321-a3f1-283940123941', name: 'Chicken 65', restaurant_id: '396fb276-9bce-4fba-aeb9-ac686e13c5bf', restaurantName: 'Biryani House', image_url: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?w=500&q=80', nutrients: { calories: 420, protein: 32, carbs: 15, fat: 28 }, price: 279, tags: ['Non-Veg'] },
        { id: 'd1239081-341e-4321-a3f1-283940123942', name: 'Green Detox Juice', restaurant_id: '7bb46bb9-f86a-4f54-866a-2c316917a493', restaurantName: 'Green Leaf Restaurant', image_url: 'https://images.unsplash.com/photo-1615486171448-4df2b0dbec7a?w=500&q=80', nutrients: { calories: 120, protein: 4, carbs: 24, fat: 1 }, price: 179, tags: ['Vegan'] },
        { id: 'c1239081-341e-4321-a3f1-283940123943', name: 'Fish Fry', restaurant_id: '396fb276-9bce-4fba-aeb9-ac686e13c5bf', restaurantName: 'Biryani House', image_url: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=500&q=80', nutrients: { calories: 320, protein: 42, carbs: 8, fat: 16 }, price: 399, tags: ['Non-Veg'] },
        { id: 'b1239081-341e-4321-a3f1-283940123944', name: 'Pathar ka Gosht', restaurant_id: '396fb276-9bce-4fba-aeb9-ac686e13c5bf', restaurantName: 'Biryani House', image_url: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=500&q=80', nutrients: { calories: 540, protein: 48, carbs: 0, fat: 38 }, price: 479, tags: ['Non-Veg'] },
        { id: 'a1239081-341e-4321-a3f1-283940123945', name: 'Tandoori Roti', restaurant_id: '1c205494-8a7e-4265-9def-ccf87283f493', restaurantName: 'Punjabi Dhaba', image_url: 'https://images.unsplash.com/photo-1626200419199-391ae4be7a41?w=500&q=80', nutrients: { calories: 110, protein: 3, carbs: 22, fat: 1 }, price: 49, tags: ['Vegetarian'] },
    ];

    useEffect(() => {
        if (!dish && id) {
            const fetchDish = async () => {
                setLoading(true);
                try {
                    const response = await fetch(`${VITE_API_BASE_URL}/food/${id}`);
                    if (response.ok) {
                        const data = await response.json();
                        setDish(data);
                    } else {
                        // Check mock data as fallback
                        const mockDish = mockPopularDishes.find(d => d.id === id);
                        if (mockDish) {
                            setDish(mockDish);
                        } else {
                            setError('Dish not found');
                        }
                    }
                } catch (err) {
                    console.error('Failed to fetch dish details:', err);
                    // Check mock data as fallback
                    const mockDish = mockPopularDishes.find(d => d.id === id);
                    if (mockDish) {
                        setDish(mockDish);
                    } else {
                        setError('Failed to load dish details');
                    }
                } finally {
                    setLoading(false);
                }
            };
            fetchDish();
        }
    }, [id, dish]);

    const addToCart = () => {
        if (!dish) return;
        
        if (!user) {
            toast.error('Please login to add items to your cart.');
            navigate('/login');
            // Save to pending if needed, here keeping simple
            return;
        }

        try {
            const stored = localStorage.getItem('nutrikart_active_cart');
            let cart = stored ? JSON.parse(stored) : [];
            const rId = dish.restaurantId || dish.restaurant_id || 'generic-vendor';
            const rName = dish.restaurantName || dish.restaurant?.name || 'Direct Vendor Dish';
            
            const existing = cart.find(i => i.id === dish.id && i.restaurantId === rId);
            if (existing) {
                cart = cart.map(i => (i.id === dish.id && i.restaurantId === rId) ? { ...i, qty: i.qty + 1 } : i);
                toast.success('Quantity increased!');
            } else {
                cart = [...cart, { ...dish, qty: 1, restaurantId: rId, restaurantName: rName }];
                toast.success(`${dish.name} added to cart!`);
            }
            localStorage.setItem('nutrikart_active_cart', JSON.stringify(cart));
            window.dispatchEvent(new Event('cart-updated'));
        } catch(e) {
            console.error(e);
            toast.error('Failed to add to cart');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-gray-500 font-semibold">Loading dish details...</p>
            </div>
        );
    }

    if (error || !dish) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
                <div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-md w-full border border-gray-100">
                    <div className="bg-orange-100 text-orange-500 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Target className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-black text-gray-900 mb-2">Dish Not Found</h2>
                    <p className="text-gray-500 mb-8">{error || "The dish you're looking for doesn't exist or has been removed."}</p>
                    <button 
                        onClick={() => navigate(-1)} 
                        className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-xl transition-colors w-full flex items-center justify-center gap-2"
                    >
                        <ChevronLeft className="w-5 h-5" /> Go Back
                    </button>
                </div>
            </div>
        );
    }

    // Safely extract nutrients from backend dish object
    const calories = dish.nutrients?.calories ?? '-';
    const protein = dish.nutrients?.protein ?? '-';
    const carbs = dish.nutrients?.carbs ?? '-';
    const fat = dish.nutrients?.fat ?? dish.nutrients?.fats ?? '-';
    
    // non_veg: 0 = Veg, 1 = Non-Veg (numeric from DB nutrients JSON)
    const isVeg = dish.non_veg === 0 || dish.tags?.includes('Vegetarian') || dish.tags?.includes('Vegan');

    const fallbackDescription = "Experience a burst of flavors with this expertly crafted dish. Made with traditional recipes and the finest ingredients, it offers a perfect balance of texture, aroma, and taste that will leave you craving more.";
    const displayDescription = dish.description || fallbackDescription;

    const displayIngredients = dish.ingredients || ['Premium Spices', 'Cold-pressed Oil', 'Fresh Organic Herbs', 'Himalayan Salt'];

    const displayHighlights = dish.highlights || [
        { icon: <Flame className="w-4 h-4 text-red-500" />, label: 'Spice Level', value: 'Medium' },
        { icon: <Utensils className="w-4 h-4 text-green-500" />, label: 'Type', value: isVeg ? 'Veg' : 'Non-Veg' },
        { icon: <Sparkles className="w-4 h-4 text-yellow-500" />, label: 'Cooking Style', value: 'Freshly Prepared' }
    ];

    return (
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-20">
            <Toaster position="top-center" />
            
            {/* Header */}
            <div className="bg-white border-b border-gray-100 sticky top-0 z-50 px-4 py-3 shadow-sm flex items-center justify-between">
                <button onClick={() => navigate(-1)} className="flex items-center text-gray-600 hover:text-orange-500 transition-colors font-medium text-sm">
                    <ChevronLeft className="w-5 h-5 mr-1" /> Back
                </button>
                <div className="font-bold text-lg text-gray-900" style={{ fontFamily: 'serif' }}>NutriKart</div>
                <button onClick={() => navigate('/cart')} className="relative p-2 text-gray-600 hover:text-orange-500 transition-colors">
                    <ShoppingCart className="w-6 h-6" />
                </button>
            </div>

            <div className="max-w-4xl mx-auto p-4 md:p-8">
                <div className="bg-white rounded-3xl overflow-hidden shadow-lg border border-gray-100 flex flex-col md:flex-row">
                    
                    {/* Image Section */}
                    <div className="md:w-1/2 h-64 md:h-auto relative">
                        <img 
                            src={dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'} 
                            alt={dish.name} 
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                        <div className={`absolute top-4 left-4 px-3 py-1 rounded text-xs font-bold text-white shadow-md flex items-center gap-1.5 ${isVeg ? 'bg-green-600' : 'bg-red-500'}`}>
                            <div className="flex items-center justify-center w-3 h-3 bg-white rounded-sm border border-current">
                                <span className={`w-1.5 h-1.5 rounded-full ${isVeg ? 'bg-green-600' : 'bg-red-500'}`}></span>
                            </div>
                            {isVeg ? 'Veg' : 'Non-Veg'}
                        </div>
                    </div>

                    {/* Content Section */}
                    <div className="md:w-1/2 p-6 md:p-10 flex flex-col">
                        <div className="mb-6 border-b border-gray-100 pb-6 flex justify-between items-start">
                            <div>
                                <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-2 leading-tight">{dish.name}</h1>
                                <p className="text-gray-500 font-medium flex items-center gap-2">
                                    <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded text-sm font-bold">from</span>
                                    {dish.restaurantName || dish.restaurant?.name || 'Local Kitchen'}
                                </p>
                            </div>
                            <div className="text-right ml-4">
                                <span className="text-3xl font-black text-orange-600">₹{dish.price}</span>
                            </div>
                        </div>
                        
                        <div className="mb-6">
                            <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                                <Info className="w-5 h-5 text-orange-500" /> Description
                            </h4>
                            <p className="text-gray-600 leading-relaxed text-sm md:text-base">
                                {displayDescription}
                            </p>
                        </div>
                        
                        <div className="mb-6">
                            <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                                <Utensils className="w-5 h-5 text-orange-500" /> Key Ingredients
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                {displayIngredients.map((ingredient, idx) => (
                                    <span key={idx} className="bg-orange-50 text-orange-700 border border-orange-100 px-3 py-1.5 rounded-full text-sm font-medium">
                                        {ingredient}
                                    </span>
                                ))}
                            </div>
                        </div>
                        
                        <div className="mb-6">
                            <h4 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                                <Sparkles className="w-5 h-5 text-orange-500" /> Highlights
                            </h4>
                            <div className="grid grid-cols-3 gap-3">
                                {displayHighlights.map((highlight, idx) => (
                                    <div key={idx} className="flex flex-col items-center justify-center p-3 bg-white border border-gray-100 rounded-xl shadow-sm text-center">
                                        <div className="mb-1">{highlight.icon}</div>
                                        <span className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">{highlight.label}</span>
                                        <span className="text-sm font-bold text-gray-800">{highlight.value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="mb-8 p-5 bg-gray-50 rounded-2xl border border-gray-100">
                            <h4 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <Target className="w-5 h-5 text-orange-500" /> Nutritional Profile
                            </h4>
                            
                            {(calories === '-' && !loading) ? (
                                <div className="text-center p-4 text-gray-500 font-medium">
                                    Nutrition data unavailable
                                </div>
                            ) : (
                                <div className="grid grid-cols-4 gap-4 text-center">
                                    <div className="flex flex-col items-center p-2 bg-white rounded-xl shadow-sm border border-gray-50">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Calories</span>
                                        <span className="text-lg font-black text-gray-900">{calories}</span>
                                    </div>
                                    <div className="flex flex-col items-center p-2 bg-white rounded-xl shadow-sm border border-gray-50">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Protein</span>
                                        <span className="text-lg font-black text-green-600">{protein}{protein !== '-' && 'g'}</span>
                                    </div>
                                    <div className="flex flex-col items-center p-2 bg-white rounded-xl shadow-sm border border-gray-50">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Carbs</span>
                                        <span className="text-lg font-black text-blue-600">{carbs}{carbs !== '-' && 'g'}</span>
                                    </div>
                                    <div className="flex flex-col items-center p-2 bg-white rounded-xl shadow-sm border border-gray-50">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Fats</span>
                                        <span className="text-lg font-black text-orange-500">{fat}{fat !== '-' && 'g'}</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="mt-auto flex items-center justify-end pt-4">
                            <button 
                                onClick={addToCart} 
                                className="bg-gradient-to-r from-orange-500 to-[#ea5f07] hover:from-orange-600 hover:to-orange-700 text-white font-bold py-4 px-10 rounded-xl transition-all shadow-lg shadow-orange-500/30 flex items-center gap-2 transform hover:-translate-y-0.5 active:translate-y-0 w-full md:w-auto justify-center"
                            >
                                <Plus className="w-5 h-5" strokeWidth={3} /> Add to Cart
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
