<#
.SYNOPSIS
  OPTIONAL: Re-exports darker arena chapters with a gentle ffmpeg curves exposure lift
  into a new `public/portals/<slug>/v3/` folder, leaving existing `v2/` frames untouched.
  Only run this if any chapter still feels too dark after the PORTAL_TEXT_V3 canvas lift.
#>
param(
  [string]$RawDir = "$env:USERPROFILE\Downloads\arenas-raw",
  [string[]]$Slugs = @("line-follower", "robo-sumo", "robo-race")
)

$ErrorActionPreference = "Stop"
$repoDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

foreach ($slug in $Slugs) {
  $masterMp4 = Join-Path $RawDir "_tmp_final_$slug\master_1080p.mp4"
  $v2ManifestPath = Join-Path $repoDir "public\portals\$slug\v2\manifest.json"
  if (-not (Test-Path $masterMp4)) {
    Write-Warning "Master video not found for ${slug}: $masterMp4 (skipping)"
    continue
  }

  $outBase = Join-Path $repoDir "public\portals\$slug\v3"
  $outDesk = Join-Path $outBase "desktop"
  $outPort = Join-Path $outBase "portrait"
  $outLite = Join-Path $outBase "lite"
  New-Item -ItemType Directory -Path $outDesk, $outPort, $outLite -Force | Out-Null

  # Gentle photographic shadow/midtone curves lift (keeps black floor clean, lifts shadows +25%)
  $liftCurve = "curves=all='0/0 0.15/0.22 0.35/0.46 0.65/0.74 1/1',eq=saturation=1.06"
  Write-Host "Exporting lifted v3 frames for $slug -> $outBase"

  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=20,${liftCurve},scale=1280:720" -c:v libwebp -quality 78 "$outDesk\frame_%03d.webp"
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=20,${liftCurve},scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280" -c:v libwebp -quality 74 "$outPort\frame_%03d.webp"
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=20,${liftCurve},scale=540:960:force_original_aspect_ratio=increase,crop=540:960" -c:v libwebp -quality 70 "$outLite\frame_%03d.webp"

  if (Test-Path $v2ManifestPath) {
    $m = Get-Content $v2ManifestPath -Raw | ConvertFrom-Json
    $m.version = "v3"
    $m.desktopPath = "/portals/$slug/v3/desktop/frame_"
    $m.portraitPath = "/portals/$slug/v3/portrait/frame_"
    $m.litePath = "/portals/$slug/v3/lite/frame_"
    Set-Content -Path (Join-Path $outBase "manifest.json") -Value ($m | ConvertTo-Json -Depth 5) -Encoding ASCII
  }
  Write-Host "  [OK] $slug v3 exported (v2 untouched)."
}
