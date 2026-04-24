# Quick Fix Checklist - Code Audit

## 🚨 CRITICAL - Fix Today (Do not deploy without)

### 1. Remove Debug Code
**File:** frontend/src/pages/Cart.jsx
```diff
- React.useEffect(() => {
-   console.log('Cart component mounted/updated');
-   console.log('Cart items:', cartItems);
-   console.log('Total items:', cartItems.length);
- }, [cartItems]);

- <div style={{backgroundColor: 'yellow', padding: '10px', marginBottom: '20px', borderRadius: '4px'}}>
-   <strong>Debug:</strong> Items: {cartItems?.length || 0}, Total: R$ {getTotal().toFixed(2)}
- </div>
```

### 2. Remove Debug Import
**File:** frontend/src/pages/Cart.jsx
```diff
- import CartDebug from './CartDebug';
```

### 3. Fix Stripe Initialization
**File:** backend/src/controllers/PaymentController.js (Line 1)
```diff
+ if (!process.env.STRIPE_SECRET_KEY) {
+   throw new Error('STRIPE_SECRET_KEY environment variable is required');
+ }
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
```

### 4. Remove Hardcoded Credentials
**File:** backend/create-db.js (Line 7)
```diff
- password: 'Uivbw9ja@',
+ password: process.env.DB_PASSWORD,
```

**File:** backend/test-db.js (Line 6)
```diff
- password: 'root',
+ password: process.env.DB_PASSWORD,
```

### 5. Fix Password Hash Error Handling
**File:** backend/src/models/User.js (Line 43)
```diff
User.beforeCreate(async (user) => {
+ try {
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(user.password, salt);
+ } catch (error) {
+   throw new Error('Password hashing failed: ' + error.message);
+ }
});
```

### 6. Fix N+1 Query
**File:** backend/src/controllers/CategoryController.js (Line 5)
```diff
const categories = await Category.findAll();
- // Remove or optimize this:
-   include: [
-     {
-       model: Product,
-       attributes: ['id'],
-     },
-   ],
```

### 7. Add File Upload Validation
**File:** backend/src/controllers/UploadController.js (Line 10)
```javascript
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

if (imageData.length > MAX_FILE_SIZE * 1.33) {
  return res.status(413).json({ message: 'File too large (max 5MB)' });
}
```

### 8. Add Error Boundary to Admin
**File:** frontend/src/pages/AdminProducts.jsx
```javascript
// Wrap entire export with:
import { CartErrorBoundary } from './CartErrorBoundary';

export default function AdminProducts() {
  return <CartErrorBoundary>
    {/* existing code */}
  </CartErrorBoundary>;
}
```

---

## ⚠️ HIGH PRIORITY - Fix This Week

### 1. Fix useEffect Dependencies
**File:** frontend/src/pages/Checkout.jsx (Line 37)
```diff
useEffect(() => {
  if (cartItems.length === 0) {
    navigate('/cart');
    return;
  }
  fetchAddresses();
-}, []);
+}, [cartItems, navigate]);
```

### 2. Fix Header Memory Leak
**File:** frontend/src/components/Header.jsx
```javascript
// Replace lastScrollY state with useRef
import { useRef } from 'react';

const lastScrollYRef = useRef(0);

useEffect(() => {
  const handleScroll = () => {
    const currentScrollY = window.scrollY;
    if (currentScrollY < 50) setIsHeaderVisible(true);
    else if (currentScrollY > lastScrollYRef.current) setIsHeaderVisible(false);
    else setIsHeaderVisible(true);
    lastScrollYRef.current = currentScrollY;
  };
  
  window.addEventListener('scroll', handleScroll);
  return () => window.removeEventListener('scroll', handleScroll);
}, []); // Empty dependencies now
```

### 3. Add Input Validation
**File:** backend/src/controllers/UserController.js (Line 13)
```javascript
const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
const validatePhone = (phone) => phone && /^(\d{10,11})$/.test(phone.replace(/\D/g, ''));

if (!validateEmail(email)) {
  return res.status(400).json({ message: 'Invalid email format' });
}
if (phone && !validatePhone(phone)) {
  return res.status(400).json({ message: 'Invalid phone format' });
}
```

### 4. Fix Cart localStorage Error
**File:** frontend/src/context/CartContext.jsx (Line 8)
```javascript
try {
  const savedCart = localStorage.getItem('cart');
  if (savedCart) setCartItems(JSON.parse(savedCart));
} catch (error) {
  console.error('Cart loading error:', error);
  localStorage.removeItem('cart');
}
```

### 5. Fix Race Condition in Orders
**File:** backend/src/controllers/OrderController.js (Line 30)
```javascript
const transaction = await sequelize.transaction();
try {
  for (const item of orderItems) {
    const product = await Product.findByPk(item.productId, { transaction });
    product.stock -= item.quantity;
    await product.save({ transaction });
  }
  await transaction.commit();
} catch (error) {
  await transaction.rollback();
  throw error;
}
```

---

## Summary

**Total Fixes:** 13 items  
**Estimated Time:** 4-6 hours  
**Difficulty:** Medium  
**Impact:** High (Security + Performance)
