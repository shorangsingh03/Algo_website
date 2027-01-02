<#
.SYNOPSIS
  Exports BOTH Robo Race and Line Follower at fast native 30fps (~25s total)
  using the curated multi-source clips already on disk - ZERO new downloads needed!
  Preserves existing bgm.mp3 for both portals.
#>
param(
  [string]$RawDir     = "$env:USERPROFILE\Downloads\arenas-raw",
  [string]$TronSource = "C:\Users\Shorang\Downloads\videoplayback (4).mp4"
)

$ErrorActionPreference = "Stop"
$repoDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
New-Item -ItemType Directory -Path $RawDir -Force | Out-Null

# Ensure lf_01_tron_cycle.mp4 is present (reuse existing or copy videoplayback (4).mp4)
$lfTron = Join-Path $RawDir "lf_01_tron_cycle.mp4"
if (-not (Test-Path $lfTron)) {
  if (Test-Path $TronSource) {
    Write-Host "=== Copying '$TronSource' -> $lfTron ==="
    Copy-Item -Path $TronSource -Destination $lfTron -Force
  } else {
    $alt = Join-Path $RawDir "lf_space_grid.mp4"
    if (Test-Path $alt) { Copy-Item -Path $alt -Destination $lfTron -Force }
  }
}

function Parse-Ts([string]$ts) {
  $p = $ts.Split(":")
  if ($p.Length -eq 3) { return ([double]$p[0] * 3600) + ([double]$p[1] * 60) + [double]$p[2] }
  return [double]$ts
}

function Resolve-Clip([string]$dir, [string]$fileName) {
  $exact = Join-Path $dir $fileName
  if (Test-Path $exact) { return $exact }
  $stem = [System.IO.Path]::GetFileNameWithoutExtension($fileName)
  $found = Get-ChildItem -Path $dir -Filter "${stem}.*" -File -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($found) { return $found.FullName }
  return $null
}

function Export-Portal([string]$slug) {
  Write-Host "`n================================================================"
  Write-Host "  EXPORTING FAST NATIVE 30FPS FRAMES: $slug"
  Write-Host "================================================================"
  $manifestPath = Join-Path $repoDir "public\portals\$slug\footage.json"
  $cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
  $ver = if ($cfg.version) { $cfg.version } else { "v2" }
  $fps = if ($cfg.fps) { [int]$cfg.fps } else { 30 }
  $sharedGrade = $cfg.sharedGrade.ffmpegFilter

  $outBase = Join-Path $repoDir "public\portals\$slug\$ver"
  $outDesk = Join-Path $outBase "desktop"
  $outPort = Join-Path $outBase "portrait"
  $outLite = Join-Path $outBase "lite"
  $tmpDir  = Join-Path $RawDir "_tmp_multi_$slug"
  New-Item -ItemType Directory -Path $outDesk, $outPort, $outLite, $tmpDir -Force | Out-Null

  $clipFiles = @()
  $shotTimings = @()
  $tCursor = 0.0

  for ($idx = 0; $idx -lt $cfg.chapters.Count; $idx++) {
    $ch = $cfg.chapters[$idx]
    $clipPath = Resolve-Clip $RawDir $ch.sourceClip
    $inVal  = $ch.in
    $outVal = $ch.out

    if (-not $clipPath -and $ch.fallbackClip) {
      Write-Warning ("  Primary clip '{0}' not found - using fallback '{1}'" -f $ch.sourceClip, $ch.fallbackClip)
      $clipPath = Resolve-Clip $RawDir $ch.fallbackClip
      if ($ch.fallbackIn)  { $inVal  = $ch.fallbackIn }
      if ($ch.fallbackOut) { $outVal = $ch.fallbackOut }
    }
    if (-not $clipPath) {
      throw "Missing source clip '$($ch.sourceClip)' in $RawDir for portal '$slug'."
    }

    $inSec  = Parse-Ts $inVal
    $outSec = Parse-Ts $outVal
    $rawDur = [math]::Max(0.4, [math]::Round($outSec - $inSec, 3))
    $slow   = if ($ch.slowFactor -and [double]$ch.slowFactor -gt 0.2) { [double]$ch.slowFactor } else { 1.0 }
    $outDur = [math]::Round($rawDur * $slow, 3)
    $zm     = if ($ch.zoom -and [double]$ch.zoom -gt 1.0) { [double]$ch.zoom } else { 1.0 }
    $fx     = if ($ch.focusX -and $ch.focusX.desktop -ne $null) { [math]::Max(0.0, [math]::Min(1.0, [double]$ch.focusX.desktop)) } else { 0.5 }
    $fy     = if ($ch.focusY -ne $null) { [math]::Max(0.0, [math]::Min(1.0, [double]$ch.focusY)) } else { 0.5 }
    $tweak  = if ($ch.gradeTweak) { ",$($ch.gradeTweak)" } else { "" }
    $ptsExpr = if ($slow -ne 1.0) { "setpts=(PTS-STARTPTS)*${slow}" } else { "setpts=PTS-STARTPTS" }

    $scaleW = [int][math]::Ceiling(1920 * $zm)
    $scaleH = [int][math]::Ceiling(1080 * $zm)
    $inStr  = "{0:0.###}" -f $inSec
    $rawStr = "{0:0.###}" -f $rawDur
    $outStr = "{0:0.###}" -f $outDur

    $vf = "${ptsExpr},fps=${fps},scale=${scaleW}:${scaleH}:force_original_aspect_ratio=increase,crop=1920:1080:(iw-ow)*${fx}:(ih-oh)*${fy},setsar=1${tweak},format=yuv420p"
    $segOut = Join-Path $tmpDir ("seg_{0:00}_{1}.mp4" -f $idx, $ch.id)
    Write-Host ("  [{0}] {1} ({2}: {3} -> {4}, {5}s @ {6}x)" -f $ch.number, $ch.name, (Split-Path $clipPath -Leaf), $inVal, $outVal, $outDur, $slow)

    & ffmpeg -y -hide_banner -loglevel warning -ss $inStr -t $rawStr -i $clipPath -vf $vf -t $outStr -an -sn -dn `
      -c:v libx264 -preset fast -crf 15 -pix_fmt yuv420p $segOut

    $clipFiles += $segOut
    $xfDur = if ($idx -lt ($cfg.chapters.Count - 1) -and $ch.xfadeDuration -and [double]$ch.xfadeDuration -gt 0) { [double]$ch.xfadeDuration } else { 0.0 }
    $chGroup = if ($ch.chapterId) { $ch.chapterId } else { $ch.id }
    $shotTimings += [PSCustomObject]@{
      chapterId = $chGroup
      startT    = $tCursor
      endT      = [math]::Round($tCursor + $outDur, 3)
      outDur    = $outDur
      xfNext    = $xfDur
    }
    $tCursor = [math]::Round($tCursor + $outDur - $xfDur, 3)
  }

  $inputArgs = @()
  $filterLines = @()
  for ($i = 0; $i -lt $clipFiles.Count; $i++) {
    $inputArgs += @("-i", $clipFiles[$i])
    $filterLines += "[${i}:v]setpts=PTS-STARTPTS,fps=${fps},settb=AVTB,format=yuv420p[c${i}]"
  }

  $prevLabel = "[c0]"
  $accOffset = $shotTimings[0].outDur
  for ($k = 1; $k -lt $clipFiles.Count; $k++) {
    $xf = "fade"
    $xfDur = $shotTimings[$k - 1].xfNext
    if ($xfDur -le 0) { $xfDur = 0.40 }
    $offset = [math]::Round($accOffset - $xfDur, 3)
    $outLabel = if ($k -eq $clipFiles.Count - 1) { "[merged]" } else { "[x${k}]" }
    $filterLines += "${prevLabel}[c${k}]xfade=transition=${xf}:duration=${xfDur}:offset=${offset}${outLabel}"
    $prevLabel = $outLabel
    $accOffset = $offset + $shotTimings[$k].outDur
  }

  $filterLines += "[merged]${sharedGrade}[outv]"

  $masterMp4 = Join-Path $tmpDir "master_1080p.mp4"
  $fc = $filterLines -join ";"
  & ffmpeg -y -hide_banner -loglevel warning @inputArgs -filter_complex $fc -map "[outv]" -an `
    -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p $masterMp4

  $dW = [int]$cfg.exports.desktop.width;  $dH = [int]$cfg.exports.desktop.height;  $dQ = [int]$cfg.exports.desktop.quality
  $pW = [int]$cfg.exports.portrait.width; $pH = [int]$cfg.exports.portrait.height; $pQ = [int]$cfg.exports.portrait.quality
  $lW = [int]$cfg.exports.lite.width;     $lH = [int]$cfg.exports.lite.height;     $lQ = [int]$cfg.exports.lite.quality

  Remove-Item "$outDesk\*.webp", "$outPort\*.webp", "$outLite\*.webp" -ErrorAction SilentlyContinue
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${dW}:${dH}" -c:v libwebp -quality $dQ "$outDesk\frame_%03d.webp"
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${pW}:${pH}:force_original_aspect_ratio=increase,crop=${pW}:${pH}" -c:v libwebp -quality $pQ "$outPort\frame_%03d.webp"
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${lW}:${lH}:force_original_aspect_ratio=increase,crop=${lW}:${lH}" -c:v libwebp -quality $lQ "$outLite\frame_%03d.webp"

  $frameCount = (Get-ChildItem "$outDesk\*.webp").Count
  $introSec = if ($cfg.heroIntroSeconds) { [double]$cfg.heroIntroSeconds } else { 2.40 }
  $introEndFrame = [math]::Min($frameCount - 1, [math]::Max(24, [int][math]::Round($introSec * $fps)))

  $orderedChapters = @()
  foreach ($st in $shotTimings) {
    if ($orderedChapters -notcontains $st.chapterId) { $orderedChapters += $st.chapterId }
  }

  $chapterRanges = @{}
  $prevEnd = -1
  for ($ci = 0; $ci -lt $orderedChapters.Count; $ci++) {
    $cid = $orderedChapters[$ci]
    $lastShot = ($shotTimings | Where-Object { $_.chapterId -eq $cid } | Select-Object -Last 1)
    $sf = if ($ci -eq 0) { 0 } else { [math]::Min($frameCount - 1, $prevEnd + 1) }
    $ef = if ($ci -eq ($orderedChapters.Count - 1)) {
      $frameCount - 1
    } else {
      [math]::Min($frameCount - 1, [math]::Max($sf, [int][math]::Floor(($lastShot.endT - $lastShot.xfNext) * $fps)))
    }
    $chapterRanges[$cid] = @{ startFrame = $sf; endFrame = $ef }
    $prevEnd = $ef
  }

  $outManifest = @{
    slug              = $slug
    version           = $ver
    fps               = $fps
    frameCount        = $frameCount
    heroIntroEndFrame = $introEndFrame
    chapterRanges     = $chapterRanges
    desktopPath       = "/portals/$slug/$ver/desktop/frame_"
    portraitPath      = "/portals/$slug/$ver/portrait/frame_"
    litePath          = "/portals/$slug/$ver/lite/frame_"
    sharedGrade       = $sharedGrade
    generatedAt       = (Get-Date).ToString("o")
  } | ConvertTo-Json -Depth 5

  Set-Content -Path (Join-Path $outBase "manifest.json") -Value $outManifest -Encoding ASCII
  Write-Host "  [OK] $slug exported ($frameCount native ${fps}fps frames)."
}

Export-Portal "robo-race"
Export-Portal "line-follower"
Write-Host "`nALL DONE! Both Robo Race and Line Follower exported cleanly."
