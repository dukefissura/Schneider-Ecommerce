# ✅ ADMIN ACCESS - QUICK START

## 🚀 Setup (One-time only)

```bash
# 1. Start backend
cd backend
npm start

# 2. In another terminal, create admin user
cd backend
node create-admin.js
```

Output:
```
✅ Admin user created successfully!
📋 Admin Credentials:
  Email: admin@ferragem-schneider.com
  Password: admin123456
```

---

## 🔑 Login to Admin Panel

1. Go to: http://localhost:3000/login
2. Enter:
   - Email: `admin@ferragem-schneider.com`
   - Password: `admin123456`
3. Click "Entrar"
4. See "Painel Admin" link in header (top right)

---

## ✅ Test Admin Access

```bash
# With servers running:
cd backend
node test-admin.js
```

Expected output - all tests should ✅ pass

---

## 🐛 Troubleshooting

### "Admin not appearing in menu"

1. Check localStorage: `localStorage.getItem('user')`
2. Should show: `role: "admin"`
3. Clear and re-login: `localStorage.clear()`

### "Admin access denied (403)"

1. Verify token: `localStorage.getItem('token')`
2. Decode token in console:
```javascript
const t = localStorage.getItem('token');
const decoded = JSON.parse(atob(t.split('.')[1]));
console.log(decoded); // Must have: role: "admin"
```

3. If missing role, logout and login again

### "Cannot create products"

Ensure:
- [x] Logged in as admin
- [x] At least one category exists (create via API)
- [x] Have file for product image

---

## 🎯 Admin Features

✅ `GET /admin` - Dashboard  
✅ `GET /admin/products` - Manage products (CRUD)  
✅ `GET /admin/orders` - View orders  
✅ `GET /admin/reports` - View reports  

---

## 📋 API Endpoints (Require Admin Role)

```bash
# Products
POST   /products (create)
PUT    /products/:id (update)
DELETE /products/:id (delete)

# Users
GET    /users (list all)
DELETE /users/:id (delete user)

# Categories
POST   /categories (create)
PUT    /categories/:id (update)
DELETE /categories/:id (delete)

# Coupons
POST   /coupons (create)
PUT    /coupons/:id (update)
DELETE /coupons/:id (delete)
```

All require `Authorization: Bearer <token>` header with admin token

---

## 🔒 Security Notes

- [x] Passwords hashed with bcrypt (salt=10)
- [x] JWT tokens expire in 7 days
- [x] Admin role verified on each request
- [ ] TODO: Change default credentials in production
- [ ] TODO: Implement 2FA for admin
- [ ] TODO: Add audit logs

---

**Status:** ✅ Admin access fully functional  
**Last Updated:** 2026-04-07
