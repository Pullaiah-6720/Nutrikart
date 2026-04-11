const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { authorizeRole, isAdmin } = require('../middleware/roleMiddleware');

router.use(authenticateToken);
router.use(isAdmin);

router.get('/restaurants', adminController.getAllRestaurants);
router.get('/restaurants/pending', adminController.getPendingRestaurants);
router.patch('/restaurants/:id/approve', adminController.approveRestaurant);
router.patch('/restaurants/:id/reject', adminController.rejectRestaurant);

router.get('/customers', adminController.getAllCustomers);
router.get('/vendors', adminController.getAllVendors);
router.get('/orders', adminController.getAllOrders);
router.get('/dishes', adminController.getAllDishes);
router.get('/metrics', adminController.getMetrics);
router.delete('/orders/:id', adminController.deleteOrder);
router.delete('/dishes/:id', adminController.deleteDish);
router.delete('/users/:id', adminController.deleteUser);

module.exports = router;
