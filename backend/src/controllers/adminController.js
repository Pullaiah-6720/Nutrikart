const supabase = require('../config/db');

exports.getAllRestaurants = async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '', status = 'all' } = req.query;
        const from = (page - 1) * limit;
        const to = from + limit - 1;

        let query = supabase
            .from('restaurants')
            .select(`
                *,
                vendor:users(full_name, email, phone_number)
            `, { count: 'exact' });

        if (status && status !== 'all') {
            query = query.eq('status', status);
        }

        if (search) {
            query = query.ilike('name', `%${search}%`);
        }

        const { data, count, error } = await query.order('created_at', { ascending: false }).range(from, to);

        if (error) throw error;

        res.status(200).json({
            data,
            total: count,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: Math.ceil(count / limit)
        });
    } catch (error) {
        console.error('getAllRestaurants Error:', error);
        res.status(500).json({ error: error.message || 'Failed to fetch restaurants.' });
    }
};

exports.getPendingRestaurants = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('restaurants')
            .select(`
                *,
                vendor:users(full_name, email, phone_number)
            `)
            .eq('status', 'pending');

        if (error) throw error;

        res.status(200).json(data);
    } catch (error) {
        console.error('getPendingRestaurants Error:', error);
        res.status(500).json({ error: error.message || 'Failed to fetch pending restaurants.' });
    }
};

exports.approveRestaurant = async (req, res) => {
    try {
        const { id } = req.params;

        const { data, error } = await supabase
            .from('restaurants')
            .update({ status: 'approved' })
            .eq('id', id)
            .select();

        if (error) throw error;

        res.status(200).json({ message: 'Restaurant Approved Successfully.', restaurant: data[0] });
    } catch (error) {
        res.status(500).json({ error: 'Failed to approve restaurant.' });
    }
};

exports.rejectRestaurant = async (req, res) => {
    try {
        const { id } = req.params;

        const { data, error } = await supabase
            .from('restaurants')
            .update({ status: 'rejected' })
            .eq('id', id)
            .select();

        if (error) throw error;

        res.status(200).json({ message: 'Restaurant Rejected.', restaurant: data[0] });
    } catch (error) {
        res.status(500).json({ error: 'Failed to reject restaurant.' });
    }
};

exports.getAllCustomers = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select('id, full_name, email, phone_number, created_at')
            .eq('role', 'customer');

        if (error) throw error;
        
        console.log('Fetched Customers from Real DB:', data);

        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch customers.' });
    }
};

exports.getAllVendors = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('users')
            .select(`
                id, full_name, email, phone_number, created_at,
                restaurants(*)
            `)
            .eq('role', 'vendor');

        if (error) throw error;
        
        console.log('Fetched Vendors from Real DB:', data);

        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch vendors.' });
    }
};

exports.getAllOrders = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('orders')
            .select(`
                *,
                user:users!customer_id(full_name, email, phone_number),
                restaurant:restaurants(name),
                rider:users!delivery_boy_id(full_name),
                order_items(
                    id, quantity, price,
                    food_items(name, weight)
                )
            `)
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch orders.' });
    }
};

exports.getAllDishes = async (req, res) => {
    try {
        const { data, error } = await supabase
            .from('food_items')
            .select(`*, restaurant:restaurants(name)`)
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch dishes.' });
    }
};

exports.deleteOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase.from('orders').delete().eq('id', id);
        if (error) throw error;
        res.status(200).json({ message: 'Order deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete order.' });
    }
};

exports.deleteDish = async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase.from('food_items').delete().eq('id', id);
        if (error) throw error;
        res.status(200).json({ message: 'Dish deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete dish.' });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { error } = await supabase.auth.admin.deleteUser(id);
        if (error) {
            // Local fallback if admin deletion fails/not configured
            const { error: dbError } = await supabase.from('users').delete().eq('id', id);
            if (dbError) throw dbError;
        }
        res.status(200).json({ message: 'User deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete user.' });
    }
};

exports.getMetrics = async (req, res) => {
    try {
        // 1. Vendors: Total & Active Items Count
        const { data: vendors, error: vendorErr } = await supabase
            .from('users')
            .select(`
                id, 
                full_name,
                food_items(id, is_available)
            `)
            .eq('role', 'vendor');
        
        const vendorMetrics = (vendors || []).map(v => ({
            id: v.id,
            name: v.full_name,
            totalItems: v.food_items?.length || 0,
            activeItems: v.food_items?.filter(fi => fi.is_available).length || 0
        }));

        // 2. Customers: Total Orders Count
        const { data: customers, error: customerErr } = await supabase
            .from('users')
            .select(`
                id,
                full_name,
                orders(id)
            `)
            .eq('role', 'customer');

        const customerMetrics = (customers || []).map(c => ({
            id: c.id,
            name: c.full_name,
            totalOrders: c.orders?.length || 0
        }));

        // 3. Delivery Partners: Total Delivered Orders Count
        const { data: riders, error: riderErr } = await supabase
            .from('users')
            .select(`
                id,
                full_name,
                delivery_orders:orders!delivery_boy_id(id, status)
            `)
            .eq('role', 'delivery');

        const riderMetrics = (riders || []).map(r => ({
            id: r.id,
            name: r.full_name,
            deliveredOrders: r.delivery_orders?.filter(o => o.status === 'delivered').length || 0
        }));

        res.status(200).json({
            vendors: vendorMetrics,
            customers: customerMetrics,
            riders: riderMetrics,
            summary: {
                totalVendors: (vendors || []).length,
                totalCustomers: (customers || []).length,
                totalRiders: (riders || []).length
            }
        });
    } catch (error) {
        console.error('Admin Metrics Error:', error);
        res.status(500).json({ error: 'Failed to fetch metrics.' });
    }
};
