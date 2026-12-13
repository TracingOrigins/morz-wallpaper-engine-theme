# Resize wallpaper source images into *_s.jpg copies for CSS reference.
# Morz inlines relative url(...) as data URLs with a size cap; oversized images
# make the whole CSS rule get dropped. See docs for details. Originals are kept.

param(
  [int]$MaxSize = 1920,
  [int]$Quality = 6,
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

$ffmpeg = (Get-Command ffmpeg -ErrorAction SilentlyContinue).Source
if (-not $ffmpeg) {
  $wingetLink = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\ffmpeg.exe'
  if (Test-Path $wingetLink) { $ffmpeg = $wingetLink }
}
if (-not $ffmpeg) {
  Write-Error 'ffmpeg not found. Install it or add it to PATH.'
  exit 1
}

$assetsDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'assets'
if (-not (Test-Path $assetsDir)) {
  Write-Error "assets directory not found: $assetsDir"
  exit 1
}

$total = 0
foreach ($mode in @('light', 'dark')) {
  $dir = Join-Path $assetsDir $mode
  if (-not (Test-Path $dir)) { Write-Warning "Skip missing dir: $dir"; continue }

  Get-ChildItem -Path $dir -File | Where-Object {
    $_.Extension -match '^\.(jpg|jpeg|png|webp)$' -and $_.BaseName -notlike '*_s'
  } | ForEach-Object {
    $src = $_
    $out = Join-Path $dir ($src.BaseName + '_s.jpg')

    if ((Test-Path $out) -and -not $Force) {
      $kb = [math]::Round((Get-Item $out).Length / 1KB)
      Write-Output ("SKIP  {0}/{1}  (exists {2} KB; use -Force to overwrite)" -f $mode, (Split-Path $out -Leaf), $kb)
      return
    }

    $vf = 'scale=' + [char]39 + 'min(' + $MaxSize + ',iw)' + [char]39 + ':-2'
    & $ffmpeg -y -loglevel error -i $src.FullName -vf $vf -q:v $Quality $out

    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $out)) {
      Write-Warning ("FAIL  {0}/{1}" -f $mode, $src.Name)
      return
    }

    $newKb = [math]::Round((Get-Item $out).Length / 1KB)
    $oldKb = [math]::Round($src.Length / 1KB)
    Write-Output ("MADE  {0}/{1}  {2} KB -> {3} KB" -f $mode, (Split-Path $out -Leaf), $oldKb, $newKb)
    $total++
  }
}

Write-Output "Done: $total copies generated/updated."
