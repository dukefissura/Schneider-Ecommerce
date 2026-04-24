Write-Host "=== Testing E-Commerce Auth Flow ===" -ForegroundColor Cyan
Write-Host ""

# Test 1: Health check
Write-Host "1. Backend Health Check..." -ForegroundColor Yellow
$health = Invoke-WebRequest -Uri "http://localhost:5000/api/health" -Method GET
Write-Host "✅ Backend running" -ForegroundColor Green

# Test 2: Login
Write-Host ""
Write-Host "2. Login..." -ForegroundColor Yellow
$loginBody = @{
    email = "user@example.com"
    password = "password123"
} | ConvertTo-Json

try {
    $login = Invoke-WebRequest -Uri "http://localhost:5000/api/users/login" -Method POST -Body $loginBody -ContentType "application/json" -ErrorAction Stop
    $loginJson = $login.Content | ConvertFrom-Json
    $token = $loginJson.token
    Write-Host "✅ Login successful - Token: $($token.Substring(0,30))..." -ForegroundColor Green
} catch {
    Write-Host "❌ Login failed" -ForegroundColor Red
    exit
}

# Test 3: Create Order with token
Write-Host ""
Write-Host "3. Create Order (POST /orders)..." -ForegroundColor Yellow
$orderBody = @{
    items = @(@{ productId = 1; quantity = 1 })
    shippingAddress = "Test Address"
} | ConvertTo-Json

try {
    $order = Invoke-WebRequest -Uri "http://localhost:5000/api/orders" -Method POST -Body $orderBody -ContentType "application/json" -Headers @{"Authorization" = "Bearer $token"} -ErrorAction Stop
    Write-Host "✅ POST /orders successful - 201 Created" -ForegroundColor Green
    Write-Host "Response: $($order.Content | ConvertFrom-Json | ConvertTo-Json -Depth 2)" -ForegroundColor White
} catch {
    $statusCode = $_.Exception.Response.StatusCode.Value__
    Write-Host "❌ POST /orders failed - Status: $statusCode" -ForegroundColor Red
    Write-Host "Response: $($_.Exception.Response.GetResponseStream() | ReadLine)" -ForegroundColor Yellow
    
    if ($statusCode -eq 401) {
        Write-Host ""
        Write-Host "⚠️  CRITICAL: Token is being rejected by backend!" -ForegroundColor Red
        Write-Host "This is likely causing the logout issue." -ForegroundColor Red
    }
}
