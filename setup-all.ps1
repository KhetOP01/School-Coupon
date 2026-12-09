$ErrorActionPreference = 'Stop'

Write-Host '=== 1/4 Building and starting Docker containers ===' -ForegroundColor Cyan
docker compose up -d --build
if ($LASTEXITCODE -ne 0) {
  throw 'docker compose up failed'
}

Write-Host '=== 2/4 Waiting for PostgreSQL to be ready ===' -ForegroundColor Cyan
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  docker exec school_coupon_postgres pg_isready -U school_coupon -d school_coupon | Out-Null
  if ($LASTEXITCODE -eq 0) {
    $ready = $true
    break
  }
  Start-Sleep -Seconds 2
}
if (-not $ready) {
  throw 'PostgreSQL did not become ready in time'
}

Write-Host '=== 3/4 Applying database migrations ===' -ForegroundColor Cyan
@"
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
"@ | docker exec -i school_coupon_postgres psql -U school_coupon -d school_coupon -v ON_ERROR_STOP=1 | Out-Null

$migrations = Get-ChildItem -Path 'db\migrations' -Filter '*.sql' | Sort-Object Name
foreach ($file in $migrations) {
  $exists = docker exec school_coupon_postgres psql -U school_coupon -d school_coupon -tAc "SELECT 1 FROM schema_migrations WHERE version = '$($file.Name)';"
  if ($exists.Trim() -ne '1') {
    Write-Host "Applying $($file.Name)..." -ForegroundColor Yellow
    Get-Content -Raw $file.FullName | docker exec -i school_coupon_postgres psql -U school_coupon -d school_coupon -v ON_ERROR_STOP=1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
      throw "Migration failed: $($file.Name)"
    }
    docker exec school_coupon_postgres psql -U school_coupon -d school_coupon -c "INSERT INTO schema_migrations (version) VALUES ('$($file.Name)') ON CONFLICT (version) DO NOTHING;" | Out-Null
  }
}

$merchantCount = docker exec school_coupon_postgres psql -U school_coupon -d school_coupon -tAc "SELECT COUNT(*) FROM merchants;"
if ([int]($merchantCount.Trim()) -eq 0 -and (Test-Path 'db\seed.sql')) {
  Write-Host 'Seeding initial data (db\seed.sql)...' -ForegroundColor Yellow
  Get-Content -Raw 'db\seed.sql' | docker exec -i school_coupon_postgres psql -U school_coupon -d school_coupon -v ON_ERROR_STOP=1 | Out-Null
}

Write-Host '=== 4/4 Restarting nginx proxy to reload config and container IPs ===' -ForegroundColor Cyan
docker compose restart nginx | Out-Null

Write-Host ''
Write-Host 'Setup complete! Open http://localhost/admin/login (admin / admin1234)' -ForegroundColor Green
