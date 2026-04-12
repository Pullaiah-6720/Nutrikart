import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingCart, Plus } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import Auth from './pages/Auth';
import AdminDashboard from './pages/AdminDashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import VendorDashboard from './pages/VendorDashboard';
import DeliveryDashboard from './pages/DeliveryDashboard';
import MealPlanner from './pages/MealPlanner';
import DishDetails from './pages/DishDetails';
import NutritionTracker from './pages/NutritionTracker';
import { NotificationProvider } from './context/NotificationContext';
import { Toaster } from 'react-hot-toast';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, role, loading } = useAuth();

    if (loading) return <div>Auth Checking...</div>;

    if (!user) {
        return <Navigate to="/login" />;
    }

    if (allowedRoles && !allowedRoles.includes(role)) {
        return <Navigate to="/" />;
    }

    return children;
};

const AppContent = () => {
    const { signOut, user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    // Hide the global navbar on Customer routes because CustomerDashboard has its own navbar
    const hideGlobalNav = ['/', '/home', '/restaurants', '/menu', '/search', '/dish', '/cart', '/checkout', '/orders', '/profile', '/nutrition-tracker'].includes(location.pathname) || location.pathname.startsWith('/customer') || location.pathname.startsWith('/dish');

    return (
        <>
            {!hideGlobalNav && (
                <nav className="navbar" style={{ background: '#111', padding: '15px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="brand-text" style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#ffb347' }}>
                        <span style={{ color: 'white' }}>Nutri</span>Kart
                    </div>
                    <div className="nav-links" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
                        {user ? (
                            <button
                                onClick={signOut}
                                className="btn btn-secondary"
                                style={{ padding: '8px 16px', background: '#333', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            >
                                Sign Out
                            </button>
                        ) : (
                            <>
                                <a href="/login" style={{ color: 'white', textDecoration: 'none' }}>Log In</a>
                                <a href="/register" style={{ padding: '8px 16px', background: '#ea5f07', color: 'white', textDecoration: 'none', borderRadius: '4px', fontWeight: 'bold' }}>Sign Up</a>
                            </>
                        )}
                    </div>
                </nav>
            )}

            <Routes>
                <Route path="/" element={<Navigate to="/home" />} />
                <Route path="/home" element={<CustomerDashboard />} />
                <Route path="/restaurants" element={<CustomerDashboard />} />
                <Route path="/search" element={<CustomerDashboard />} />
                <Route path="/restaurant/:restaurantId" element={<CustomerDashboard />} />
                <Route path="/dish/:id" element={<DishDetails />} />

                <Route path="/login" element={<Auth isLogin={true} />} />
                <Route path="/register" element={<Auth isLogin={false} />} />

                <Route path="/cart" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
                <Route path="/checkout" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
                <Route path="/orders" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute allowedRoles={['customer']}><CustomerDashboard /></ProtectedRoute>} />

                <Route
                    path="/customer/meal-planner"
                    element={<ProtectedRoute allowedRoles={['customer']}><MealPlanner /></ProtectedRoute>}
                />
                <Route
                    path="/nutrition-tracker"
                    element={<ProtectedRoute allowedRoles={['customer']}><NutritionTracker /></ProtectedRoute>}
                />

                <Route
                    path="/customer/dashboard"
                    element={<Navigate to="/home" replace />}
                />

                <Route
                    path="/vendor/dashboard"
                    element={<ProtectedRoute allowedRoles={['vendor']}><VendorDashboard /></ProtectedRoute>}
                />
                <Route
                    path="/admin/dashboard"
                    element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>}
                />
                <Route
                    path="/delivery-dashboard"
                    element={<ProtectedRoute allowedRoles={['delivery']}><DeliveryDashboard /></ProtectedRoute>}
                />
                <Route
                    path="/delivery/dashboard"
                    element={<Navigate to="/delivery-dashboard" replace />}
                />
                
                <Route
                    path="*"
                    element={
                        <div style={{ padding: '80px', textAlign: 'center', background: '#222', color: '#ffb347', minHeight: '100vh' }}>
                            <h1>404 NOT FOUND</h1>
                            <p>Path: {location.pathname}</p>
                            <a href="/" style={{ color: 'white' }}>Go Home</a>
                        </div>
                    }
                />
            </Routes>
            <FloatingCartButton />
        </>
    );
};

const FloatingCartButton = () => {
    const [cart, setCart] = React.useState([]);
    const location = useLocation();

    const updateCart = () => {
        try {
            const stored = localStorage.getItem('nutrikart_active_cart');
            setCart(stored ? JSON.parse(stored) : []);
        } catch (e) {
            setCart([]);
        }
    };

    React.useEffect(() => {
        updateCart();
        window.addEventListener('cart-updated', updateCart);
        window.addEventListener('storage', updateCart);
        return () => {
            window.removeEventListener('cart-updated', updateCart);
            window.removeEventListener('storage', updateCart);
        };
    }, []);

    if (cart.length === 0) return null;

    // Don't show floating button if we are on a page where the full cart might be already open or if it's not a customer page
    const hideOnPaths = ['/login', '/register', '/vendor/dashboard', '/admin/dashboard', '/delivery/dashboard', '/delivery-dashboard'];
    if (hideOnPaths.includes(location.pathname)) return null;

    const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);
    const totalPrice = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
    
    // Calculate Nutrition Summary for the button
    const totalCalories = cart.reduce((acc, item) => acc + (item.nutrients?.calories || 0) * item.qty, 0);
    const totalProtein = cart.reduce((acc, item) => acc + (item.nutrients?.protein || 0) * item.qty, 0);

    return (
        <div 
            onClick={() => window.location.href = '/home?openCart=true'}
            className="fixed bottom-[30px] left-1/2 -translate-x-1/2 z-[9990] bg-[#ea5f07] text-white px-6 py-4 rounded-full shadow-[0_10px_30px_rgba(234,95,7,0.4)] cursor-pointer hover:scale-105 active:scale-95 transition-all flex items-center gap-4 border border-orange-400/30"
            style={{ minWidth: '320px', justifyContent: 'center' }}
        >
            <div className="bg-white/20 p-2.5 rounded-full">
                <ShoppingCart size={22} strokeWidth={3} />
            </div>
            
            <div className="flex flex-col flex-1">
                <div className="flex items-center justify-between">
                    <span className="text-[12px] font-black uppercase tracking-widest opacity-90">View Cart</span>
                    <div className="flex items-center gap-2 text-[10px] font-bold bg-black/10 px-2 py-0.5 rounded-full">
                        <span>🔥 {totalCalories.toFixed(0)}</span>
                        <span className="opacity-30">|</span>
                        <span>💪 {totalProtein.toFixed(1)}g</span>
                    </div>
                </div>
                <span className="text-[16px] font-black leading-none mt-1">
                    {totalItems} {totalItems === 1 ? 'item' : 'items'} • ₹{totalPrice}
                </span>
            </div>
            
            <div className="bg-white text-orange-600 rounded-full w-8 h-8 flex items-center justify-center shadow-inner">
                <Plus size={18} strokeWidth={4} />
            </div>
        </div>
    );
};

export default function App() {
    return (
        <BrowserRouter>
            <NotificationProvider>
                <Toaster position="top-center" />
                <AppContent />
            </NotificationProvider>
        </BrowserRouter>
    );
}
