param(
  [string]$AvdName = "Pixel_Fold_API_35",
  [switch]$SkipBuild,
  [switch]$WebOnly
)

$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$localPropertiesPath = Join-Path $repoRoot "android\local.properties"

if (-not (Test-Path $localPropertiesPath)) {
  throw "Missing android\local.properties"
}

$sdkLine = Get-Content $localPropertiesPath | Where-Object { $_ -match "^sdk\.dir=" } | Select-Object -First 1
if (-not $sdkLine) {
  throw "sdk.dir not found in android\local.properties"
}

$sdkDir = ($sdkLine -replace "^sdk\.dir=", "") -replace "\\:", ":" -replace "\\\\", "\"
$adbPath = Join-Path $sdkDir "platform-tools\adb.exe"
$emulatorPath = Join-Path $sdkDir "emulator\emulator.exe"
$apkPath = Join-Path $repoRoot "android\app\build\outputs\apk\debug\app-debug.apk"
$activityName = "com.layersweep.game/.MainActivity"

if (-not (Test-Path $adbPath)) {
  throw "adb.exe not found: $adbPath"
}

if (-not (Test-Path $emulatorPath)) {
  throw "emulator.exe not found: $emulatorPath"
}

Push-Location $repoRoot
try {
  if (-not $SkipBuild) {
    npm run android:sync
    if ($LASTEXITCODE -ne 0) {
      throw "npm run android:sync failed"
    }

    & ".\android\gradlew.bat" assembleDebug
    if ($LASTEXITCODE -ne 0) {
      throw "assembleDebug failed"
    }
  }

  if (-not (Test-Path $apkPath)) {
    throw "Debug APK not found: $apkPath"
  }

  $serverProcess = Start-Process -FilePath python -ArgumentList "-m", "http.server", "4175", "--bind", "0.0.0.0", "--directory", "dist" -WorkingDirectory $repoRoot -PassThru
  Write-Host "Static preview server started on http://127.0.0.1:4175/"

  $existingDevice = & $adbPath devices | Select-String "emulator-"
  if (-not $existingDevice) {
    Start-Process -FilePath $emulatorPath -ArgumentList "-avd", $AvdName -PassThru | Out-Null
    Write-Host "Emulator launch requested: $AvdName"
  } else {
    Write-Host "Existing emulator detected. Reusing current device."
  }

  & $adbPath wait-for-device

  $booted = $false
  for ($index = 0; $index -lt 180; $index += 1) {
    $bootFlag = (& $adbPath shell getprop sys.boot_completed 2>$null).Trim()
    if ($bootFlag -eq "1") {
      $booted = $true
      break
    }
    Start-Sleep -Seconds 2
  }

  if (-not $booted) {
    throw "Emulator did not finish booting in time"
  }

  & $adbPath install -r $apkPath
  if ($LASTEXITCODE -ne 0) {
    throw "adb install failed"
  }

  if (-not $WebOnly) {
    & $adbPath shell am start -n $activityName
    if ($LASTEXITCODE -ne 0) {
      throw "Failed to launch Android activity"
    }
    Write-Host "Android app launched: $activityName"
  }

  Write-Host ""
  Write-Host "Fallback web preview inside emulator browser:"
  Write-Host "http://10.0.2.2:4175/"
  Write-Host ""
  Write-Host "Server PID: $($serverProcess.Id)"
} finally {
  Pop-Location
}
