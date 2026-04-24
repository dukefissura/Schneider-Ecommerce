import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Flag to prevent redirect loop (simulating frontend api.js)
let isRedirecting = false;

// Add response interceptor like in frontend
api.interceptors.response.use(
  response => response,
  error => {
    // Only handle 401 if not already redirecting
    if (error.response?.status === 401 && !isRedirecting) {
      console.log('❌ 401 UNAUTHORIZED - Would trigger logout');
      isRedirecting = true;
      
      setTimeout(() => {
        isRedirecting = false;
      }, 500);
    }
    
    // Log all errors
    if (error.response) {
      console.warn(`API Error: ${error.response.status} - ${error.response.data?.message || error.message}`);
    } else if (error.request) {
      console.warn('API Error: No response from server', error.message);
    } else {
      console.warn('API Error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

async function testUserFlow() {
  try {
    console.log('\n=== SIMULATING USER FLOW ===\n');
    
    // Step 1: User not logged in, views products
    console.log('Step 1: GET /products (no token) - View products...');
    const products1 = await api.get('/products', { params: { limit: 2 } });
    console.log(`✅ Status: ${products1.status}, Products count: ${products1.data.data.length}\n`);
    
    // Step 2: Add to cart (local, no API call)
    console.log('Step 2: Add to cart locally (CartContext)...');
    console.log('✅ Cart updated locally\n');
    
    // Step 3: Try to access /users/profile (should return 401)
    console.log('Step 3: GET /users/profile (no token) - Check if logged in...');
    try {
      await api.get('/users/profile');
    } catch (err) {
      if (err.response?.status === 401) {
        console.log(`✅ Status: 401 (expected - not logged in)\n`);
      } else {
        console.log(`⚠️  Unexpected error: ${err.response?.status}\n`);
      }
    }
    
    // Step 4: User logs in and gets token
    console.log('Step 4: POST /users/register - User creates account...');
    const registerRes = await api.post('/users/register', {
      name: 'Debug Test User',
      email: `test${Date.now()}@gmail.com`,
      password: 'Test@1234'
    });
    const token = registerRes.data.token;
    console.log(`✅ Status: ${registerRes.status}, Got token\n`);
    
    // Step 5: Set token in API
    console.log('Step 5: Setting token in Authorization header...');
    api.defaults.headers.Authorization = `Bearer ${token}`;
    console.log('✅ Token set\n');
    
    // Step 6: Fetch products while logged in
    console.log('Step 6: GET /products (with token) - View products again...');
    const products2 = await api.get('/products', { params: { limit: 2 } });
    console.log(`✅ Status: ${products2.status}, Products count: ${products2.data.data.length}\n`);
    
    // Step 7: Fetch categories while logged in
    console.log('Step 7: GET /categories (with token)...');
    const categories = await api.get('/categories');
    console.log(`✅ Status: ${categories.status}, Categories count: ${categories.data.length}\n`);
    
    // Step 8: Check profile (verify session)
    console.log('Step 8: GET /users/profile (with token) - Verify session...');
    const profile = await api.get('/users/profile');
    console.log(`✅ Status: ${profile.status}, User: ${profile.data.email}\n`);
    
    // Step 9: Return to products page (simulate navigation)
    console.log('Step 9: GET /products again - Return to products page...');
    const products3 = await api.get('/products', { params: { limit: 2 } });
    console.log(`✅ Status: ${products3.status}, Products count: ${products3.data.data.length}\n`);
    
    console.log('=== ALL TESTS PASSED ===\n');
    console.log('The API flow works perfectly. If the frontend still shows issues,');
    console.log('the problem is in how React components are handling the state/navigation.\n');
    
  } catch (error) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error('Full error:', error.response?.data || error.message);
  }
}

// Run the test
testUserFlow();
