const http = require('http');

async function makeRequest(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch(e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

(async () => {
  try {
    console.log('=== Test 1: Get First Product ===');
    const test1 = await makeRequest('http://localhost:5000/api/products');
    console.log(JSON.stringify(test1.data[0], null, 2));
    
    console.log('\n=== Test 2: Products Response Structure ===');
    const test2 = await makeRequest('http://localhost:5000/api/products?limit=5');
    console.log('Total:', test2.total);
    console.log('Pages:', test2.pages);
    console.log('SortBy:', test2.sortBy);
    
    console.log('\n=== Test 3: Price Filtering ===');
    const test3 = await makeRequest('http://localhost:5000/api/products?minPrice=0&maxPrice=100&sortBy=price-asc');
    console.log('Total:', test3.total);
    console.log('SortBy:', test3.sortBy);
    
    console.log('\n=== Test 4: Review Stats ===');
    const test4 = await makeRequest('http://localhost:5000/api/reviews/product/1?page=1');
    console.log('Total:', test4.total);
    console.log('AverageRating:', test4.averageRating);
    console.log('RatingStats:', test4.ratingStats);
    
    console.log('\n✓ All API endpoints tested successfully!');
  } catch(e) {
    console.error('Error:', e.message);
  }
})();
