param(
  [ValidateSet("Start", "Stop", "Status")]
  [string]$Action = "Start"
)

$ErrorActionPreference = "Stop"

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$workRoot = Split-Path $repoRoot -Parent
$toolRoot = Join-Path $workRoot "lumeine-day10-toolchains"
$runtimeRoot = Join-Path $workRoot "lumeine-day10-runtime"
$mysqlRoot = Join-Path $toolRoot "mysql-8.4.9-winx64"
$mysqlData = Join-Path $runtimeRoot "mysql-data"
$mysqlLog = Join-Path $runtimeRoot "mysql-error.log"
$mysqlPid = Join-Path $runtimeRoot "mysql.pid"
$mailpitRoot = Join-Path $toolRoot "mailpit-v1.30.6-windows-amd64"
$mailpitPid = Join-Path $runtimeRoot "mailpit.pid"
$mailpitDatabase = Join-Path $runtimeRoot "mailpit.db"
$mailpitLog = Join-Path $runtimeRoot "mailpit.log"

$mysqld = Join-Path $mysqlRoot "bin\mysqld.exe"
$mysql = Join-Path $mysqlRoot "bin\mysql.exe"
$mysqlAdmin = Join-Path $mysqlRoot "bin\mysqladmin.exe"
$mailpit = Join-Path $mailpitRoot "mailpit.exe"

function Test-TcpPort([int]$Port) {
  $client = [System.Net.Sockets.TcpClient]::new()
  try {
    $task = $client.ConnectAsync("127.0.0.1", $Port)
    return $task.Wait(250) -and $client.Connected
  } catch {
    return $false
  } finally {
    $client.Dispose()
  }
}

function Wait-TcpPort([int]$Port, [int]$Seconds) {
  $deadline = [DateTime]::UtcNow.AddSeconds($Seconds)
  while ([DateTime]::UtcNow -lt $deadline) {
    if (Test-TcpPort $Port) { return }
    Start-Sleep -Milliseconds 250
  }
  throw "Timed out waiting for 127.0.0.1:$Port"
}

function Read-Pid([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return $null }
  $value = (Get-Content -LiteralPath $Path -Raw).Trim()
  if ($value -notmatch "^\d+$") { return $null }
  return [int]$value
}

function Stop-TrackedProcess([string]$PidPath) {
  $processId = Read-Pid $PidPath
  if ($null -eq $processId) { return }
  $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
  if ($process) { Stop-Process -Id $processId -Force }
  Remove-Item -LiteralPath $PidPath -Force -ErrorAction SilentlyContinue
}

if ($Action -eq "Status") {
  [pscustomobject]@{
    MySQL = Test-TcpPort 3307
    MailpitSMTP = Test-TcpPort 1025
    MailpitHTTP = Test-TcpPort 8025
    RuntimeRoot = $runtimeRoot
  }
  exit 0
}

if ($Action -eq "Stop") {
  if (Test-TcpPort 3307) {
    & $mysqlAdmin --protocol=tcp --host=127.0.0.1 --port=3307 --user=root shutdown 2>$null
  }
  Stop-TrackedProcess $mailpitPid
  Remove-Item -LiteralPath $mysqlPid -Force -ErrorAction SilentlyContinue
  [pscustomobject]@{ MySQL = Test-TcpPort 3307; MailpitHTTP = Test-TcpPort 8025 }
  exit 0
}

foreach ($required in @($mysqld, $mysql, $mysqlAdmin, $mailpit)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Missing Day 10 native dependency: $required"
  }
}

New-Item -ItemType Directory -Force -Path $runtimeRoot | Out-Null
if (-not (Test-Path -LiteralPath (Join-Path $mysqlData "mysql"))) {
  New-Item -ItemType Directory -Force -Path $mysqlData | Out-Null
  & $mysqld --no-defaults --initialize-insecure "--basedir=$mysqlRoot" "--datadir=$mysqlData"
  if ($LASTEXITCODE -ne 0) { throw "MySQL initialization failed with exit code $LASTEXITCODE" }
}

if (-not (Test-TcpPort 3307)) {
  $mysqlProcess = Start-Process -FilePath $mysqld -ArgumentList @(
    "--no-defaults",
    "--basedir=$mysqlRoot",
    "--datadir=$mysqlData",
    "--port=3307",
    "--bind-address=127.0.0.1",
    "--mysqlx=0",
    "--character-set-server=utf8mb4",
    "--collation-server=utf8mb4_0900_ai_ci",
    "--log-error=$mysqlLog",
    "--pid-file=$mysqlPid"
  ) -WindowStyle Hidden -PassThru
  Wait-TcpPort 3307 45
}

$bootstrapSql = @"
CREATE DATABASE IF NOT EXISTS lumeine CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS lumeine_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'lumeine'@'127.0.0.1' IDENTIFIED BY 'lumeine_local_only';
CREATE USER IF NOT EXISTS 'lumeine'@'localhost' IDENTIFIED BY 'lumeine_local_only';
GRANT ALL PRIVILEGES ON lumeine.* TO 'lumeine'@'127.0.0.1';
GRANT ALL PRIVILEGES ON lumeine_restore.* TO 'lumeine'@'127.0.0.1';
GRANT ALL PRIVILEGES ON lumeine.* TO 'lumeine'@'localhost';
GRANT ALL PRIVILEGES ON lumeine_restore.* TO 'lumeine'@'localhost';
FLUSH PRIVILEGES;
"@
& $mysql --protocol=tcp --host=127.0.0.1 --port=3307 --user=root "--execute=$bootstrapSql"
if ($LASTEXITCODE -ne 0) { throw "MySQL bootstrap failed with exit code $LASTEXITCODE" }

if (-not (Test-TcpPort 8025)) {
  $mailpitProcess = Start-Process -FilePath $mailpit -ArgumentList @(
    "--database", $mailpitDatabase,
    "--listen", "127.0.0.1:8025",
    "--smtp", "127.0.0.1:1025",
    "--max", "500",
    "--max-age", "7d",
    "--disable-version-check",
    "--log-file", $mailpitLog
  ) -WindowStyle Hidden -PassThru
  Set-Content -LiteralPath $mailpitPid -Value $mailpitProcess.Id -Encoding ascii
  Wait-TcpPort 8025 20
  Wait-TcpPort 1025 20
}

[pscustomobject]@{
  MySQL = Test-TcpPort 3307
  MailpitSMTP = Test-TcpPort 1025
  MailpitHTTP = Test-TcpPort 8025
  DatabaseUrl = "mysql://lumeine:***@127.0.0.1:3307/lumeine"
  RuntimeRoot = $runtimeRoot
}
