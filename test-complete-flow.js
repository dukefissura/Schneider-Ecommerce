const http = require('http');

function makeRequest(path, method, data) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data);
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => { responseData += chunk; });
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          data: JSON.parse(responseData)
        });
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function test() {
  console.log('=== Testing Auth Flow ===\n');

  // Step 1: Register
  console.log('1. Registering user...');
  const registerRes = await makeRequest('/api/users/register', 'POST', {
    name: 'Test User',
    email: 'test@example.com',
    password: 'test123456',
    phone: '11999999999',
    cpf: '12345678900'
  });
  console.log(`   Status: ${registerRes.status}`);
  console.log(`   Message: ${registerRes.data.message}\n`);

  // Step 2: Login
  console.log('2. Logging in...');
  const loginRes = await makeRequest('/api/users/login', 'POST', {
    email: 'test@example.com',
    password: 'test123456'
  });
  console.log(`   Status: ${loginRes.status}`);
  
  if (loginRes.status === 200 && loginRes.data.token) {
    const token = loginRes.data.token;
    console.log(`   ✅ Token received: ${token.substring(0, 30)}...\n`);

    // Step 3: Test POST /orders
    console.log('3. Testing POST /orders with token...');
    try {
      const options = {
        hostname: 'localhost',
        port: 5000,
        path: '/api/orders',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Content-Length': Buffer.byteLength(JSON.stringify({
            items: [{ productId: 1, quantity: 1 }],
            shippingAddress: 'Test Address, 123'
          }))
        }
      };

      const orderRes = await new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            resolve({
              status: res.statusCode,
              data: JSON.parse(data)
            });
          });
        });
        req.on('error', reject);
        req.write(JSON.stringify({
          items: [{ productId: 1, quantity: 1 }],
          shippingAddress: 'Test Address, 123'
        }));
        req.end();
      });

      console.log(`   Status: ${orderRes.status}`);
      console.log(`   Message: ${orderRes.data.message || orderRes.data.error || 'Unknown'}\n`);

      if (orderRes.status === 201) {
        console.log('✅ ORDER CREATION WORKS - Token is valid!');
      } else if (orderRes.status === 401) {
        console.log('❌ CRITICAL: 401 Unauthorized on POST /orders');
        console.log('   Token is being rejected by the backend!');
      } else {
        console.log(`⚠️  Got ${orderRes.status} - Not a critical auth issue`);
      }
    } catch (err) {
      console.error('Error testing order:', err.message);
    }
  } else {
    console.log(`   ❌ Login failed: ${loginRes.data.message}`);
  }
}

test().catch(console.error);
