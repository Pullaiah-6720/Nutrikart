import React, { createContext, useContext, useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
    const [activeInAppNotification, setActiveInAppNotification] = useState(null);
    const [triggeredToday, setTriggeredToday] = useState(() => {
        try {
            const saved = localStorage.getItem('nutrikart_meal_triggered_days_v3');
            const todayStr = getLocalTodayStr();
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed.date === todayStr) return parsed.triggers;
            }
            return { breakfast: false, lunch: false, dinner: false };
        } catch (e) {
            return { breakfast: false, lunch: false, dinner: false };
        }
    });

    function getLocalTodayStr() {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // Request Browser Permission
    useEffect(() => {
        if ("Notification" in window) {
            if (Notification.permission !== "granted" && Notification.permission !== "denied") {
                Notification.requestPermission();
            }
        }
    }, []);

    const triggerNotification = (mealType, items) => {
        // 1. Browser Notification
        if ("Notification" in window && Notification.permission === "granted") {
            new Notification(`NutriKart: ${mealType} Time! 🍽️`, {
                body: `Stay healthy! It's time for your ${mealType}.`,
                icon: '/favicon.ico'
            });
        }

        // 2. In-App Notification (Global Popup)
        setActiveInAppNotification({ type: mealType, items });
        
        // 3. Fallback Toast
        toast(`⏰ ${mealType} Reminder!`, { icon: '🍽️', duration: 6000 });
    };

    useEffect(() => {
        const checkMealNotifications = () => {
            try {
                const now = new Date();
                const currentHour24 = now.getHours();
                const currentMinute = now.getMinutes();
                const todayStr = getLocalTodayStr();

                const savedPlan = JSON.parse(localStorage.getItem('nutrikart_meal_plan') || '{}');
                const savedReminders = JSON.parse(localStorage.getItem('nutrikart_meal_reminders_v3') || 'null');
                
                if (!savedReminders) return;

                const lastReset = localStorage.getItem('nutrikart_last_midnight_reset');
                if (lastReset !== todayStr) {
                    setTriggeredToday({ breakfast: false, lunch: false, dinner: false });
                    localStorage.setItem('nutrikart_last_midnight_reset', todayStr);
                }

                Object.entries(savedReminders).forEach(([type, data]) => {
                    if (!data.active || triggeredToday[type]) return;

                    let rHour24 = parseInt(data.hour);
                    if (data.period === 'PM' && rHour24 < 12) rHour24 += 12;
                    if (data.period === 'AM' && rHour24 === 12) rHour24 = 0;

                    if (currentHour24 === rHour24 && currentMinute === parseInt(data.minute)) {
                        const mealType = type.charAt(0).toUpperCase() + type.slice(1);
                        const dayPlan = savedPlan[todayStr] || { Breakfast: [], Lunch: [], Dinner: [] };
                        const items = dayPlan[mealType] || [];

                        triggerNotification(mealType, items);
                        
                        setTriggeredToday(prev => {
                            const next = { ...prev, [type]: true };
                            localStorage.setItem('nutrikart_meal_triggered_days_v3', JSON.stringify({ date: todayStr, triggers: next }));
                            return next;
                        });
                    }
                });
            } catch (e) {
                console.error("Meal Notification Error:", e);
            }
        };

        const interval = setInterval(checkMealNotifications, 30000); // Check every 30 seconds (Production level reliability)
        return () => clearInterval(interval);
    }, [triggeredToday]);

    return (
        <NotificationContext.Provider value={{ activeInAppNotification, setActiveInAppNotification, setTriggeredToday }}>
            {children}
            
            {/* GLOBAL IN-APP POPUP COMPONENT */}
            {activeInAppNotification && (
                <div className="fixed top-6 left-6 z-[9999] w-80 bg-white rounded-[24px] shadow-[0_20px_60px_rgba(0,0,0,0.2)] border border-orange-100 p-6 animate-in slide-in-from-left duration-500">
                    <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-orange-100 rounded-2xl flex items-center justify-center text-xl">⏰</div>
                            <div>
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-[#ea5f07]">Global Reminder</h4>
                                <h3 className="font-black text-gray-900 leading-tight">{activeInAppNotification.type} Time!</h3>
                            </div>
                        </div>
                    </div>
                    
                    <div className="space-y-3 mb-6">
                        <p className="text-[11px] font-black text-gray-400 uppercase tracking-widest">Items:</p>
                        {activeInAppNotification.items && activeInAppNotification.items.length > 0 ? (
                            <div className="space-y-1">
                                {activeInAppNotification.items.map((item, idx) => (
                                    <div key={idx} className="flex items-center gap-2 text-sm font-bold text-gray-700">
                                        <span className="text-[#ea5f07]">•</span>
                                        {item.name}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-gray-500 italic">No specific items in your plan today.</p>
                        )}
                    </div>

                    <button 
                        onClick={() => setActiveInAppNotification(null)}
                        className="w-full py-3 bg-[#ea5f07] text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-[#d65e20] transition-colors shadow-lg shadow-orange-100"
                    >
                        Got it
                    </button>
                </div>
            )}
        </NotificationContext.Provider>
    );
};
