const { GoogleGenerativeAI } = require('@google/generative-ai');
const supabase = require('../config/db');

exports.chat = async (req, res) => {
    try {
        const { message, history } = req.body;
        const userId = req.user?.id;

        let genAI;
        try {
            const apiKey = process.env.GEMINI_API_KEY;
            if (!apiKey) {
                return res.status(500).json({ reply: 'Sorry, my AI brain (Gemini API Key) is currently unplugged. Please configure the API Key to use NutriBot!' });
            }
            genAI = new GoogleGenerativeAI(apiKey);
        } catch (e) {
            console.error("Gemini Setup Error:", e);
            return res.status(500).json({ reply: 'Sorry, I am having trouble connecting to my AI brain.' });
        }

        // 1. Gather Context
        let contextText = "--- DATABASE CONTEXT START ---\n";

        // General Data
        try {
            const { data: restaurants } = await supabase.from('restaurants').select('name, status, rating').eq('status', 'approved');
            if (restaurants) {
                contextText += `Total Approved Restaurants: ${restaurants.length}\n`;
                const topPicks = restaurants.sort((a, b) => b.rating - a.rating).slice(0, 3);
                contextText += `Top 3 Restaurants: ${topPicks.map(r => r.name).join(', ')}\n`;
            }

            const { data: food } = await supabase.from('order_items').select('food_item_id, food_items(name)');
            // A simple proxy for popular dishes without complex group by
            contextText += `Some popular items on platform: Biryani, Dosa, Paneer Butter Masala.\n`;
        } catch (e) {
            console.error("Context fetch error:", e);
        }

        // User specific Data
        let userName = "Guest";
        if (userId) {
            try {
                const { data: userProfile } = await supabase.from('users').select('full_name').eq('id', userId).single();
                if (userProfile) userName = userProfile.full_name;

                // Orders
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                const { data: orders } = await supabase
                    .from('orders')
                    .select('id, created_at, status, order_items(quantity, food_items(name, nutrients))')
                    .eq('customer_id', userId)
                    .order('created_at', { ascending: false })
                    .limit(5);

                if (orders && orders.length > 0) {
                    contextText += `User Name: ${userName}\n`;
                    contextText += `Recent Orders for User:\n`;
                    let todayCalories = 0, todayProtein = 0, todayCarbs = 0, todayFat = 0;

                    orders.forEach((o, i) => {
                        const date = new Date(o.created_at);
                        const isToday = date >= today;
                        const itemsList = o.order_items.map(item => {
                            const name = item.food_items?.name || 'Item';
                            const qty = item.quantity || 1;
                            if (isToday) {
                                const n = item.food_items?.nutrients || {};
                                todayCalories += (n.calories || 0) * qty;
                                todayProtein += (n.protein || 0) * qty;
                                todayCarbs += (n.carbs || 0) * qty;
                                todayFat += (n.fat || 0) * qty;
                            }
                            return `${qty}x ${name}`;
                        }).join(', ');
                        contextText += `- Order on ${date.toDateString()} [${o.status}]: ${itemsList}\n`;
                    });

                    if (todayCalories > 0 || todayProtein > 0) {
                        contextText += `Today's Nutriton Intake so far: Calories: ${todayCalories} kcal, Protein: ${todayProtein}g, Carbs: ${todayCarbs}g, Fat: ${todayFat}g.\n`;
                    } else {
                        contextText += `Today's Nutrition Intake: None ordered today yet.\n`;
                    }
                } else {
                    contextText += `User Name: ${userName}. No prior order history.\n`;
                }
            } catch (e) {
                console.error("User Context fetch error:", e);
            }
        } else {
            contextText += "User is currently NOT logged in. They are browsing as a guest. Tell them they need to login to see personal orders and nutrition tracking.\n";
        }

        contextText += "--- DATABASE CONTEXT END ---\n";

        // 2. Setup Gemini
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            systemInstruction: `You are NutriBot, a highly helpful, friendly, and concise AI personal assistant exclusively for the NutriKart food delivery platform. 
            
            RULES:
            1. ONLY answer questions related to NutriKart, food, restaurants mapped in the app, nutrition, health, and the user's orders.
            2. If someone asks about general topics (politics, coding, outside world), politely decline and remind them you are NutriBot for NutriKart.
            3. Answer naturally and human-like. Keep answers concise (make good use of bullet points and emojis like 🍔, 🥗, 🚴). Use formatting (Markdown) to make responses readable.
            4. USE THE CONTEXT PROVIDED. If they ask about their orders or nutrition today, use the database context included in the prompt.
            5. Daily adult targets (for suggestions): Calories: 2000, Protein: 50g, Carbs: 250g, Fat: 65g. You can use this to advise if they have "room" left.
            6. Address them by their User Name if provided in the context.`
        });

        const chat = model.startChat({
            history: history || []
        });

        // Inject the context invisibly by wrapping the user's latest query
        const combinedMessage = `${contextText}\n\nUSER MESSAGE:\n${message}`;

        const result = await chat.sendMessage(combinedMessage);
        const response = result.response;
        const text = response.text();

        res.status(200).json({ reply: text });

    } catch (err) {
        console.error("NutriBot Chat Error:", err);
        res.status(500).json({ reply: 'Sorry, I encountered an internal error. Please try again later.', details: err.message, stack: err.stack });
    }
};
