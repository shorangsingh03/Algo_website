<#
.SYNOPSIS
  1) Detects & masters distinct BGM tracks from Downloads for Line Follower, Robo Soccer,
     Robo Race (Mech Velocity), and Robo Sumo (Steel Striker) -> public/portals/<slug>/bgm.mp3
  2) Exports PTS-exact 20fps desktop/portrait/lite WebP frames + v2/manifest.json for all 4
  3) Renders all 4 BGM-synced preview MP4s in Downloads\arenas-raw\previews_final\ and opens them
#>
param(
  [string]$RawDir = "$env:USERPROFILE\Downloads\arenas-raw"
)

$ErrorActionPreference = "Stop"

$dlDir      = "$env:USERPROFILE\Downloads"
$repoDir    = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$previewDir = Join-Path $RawDir "previews_final"
New-Item -ItemType Directory -Path $RawDir, $previewDir -Force | Out-Null

$allExts = @(".mp3", ".m4a", ".webm", ".wav", ".opus", ".aac", ".mp4", ".mkv")

# Stage 1: Scan recent audio-only files in Downloads so every single portal gets a verified BGM!
Write-Host "=== STAGE 1/3: MATCHING & MASTERING BGM FOR ALL 4 ARENAS ==="
$audioPool = @()
Get-ChildItem -Path $dlDir -File -ErrorAction SilentlyContinue | Where-Object {
  ($allExts -contains $_.Extension.ToLower()) -and
  ($_.LastWriteTime -gt (Get-Date).AddDays(-4))
} | Sort-Object LastWriteTime -Descending | ForEach-Object {
  $hasV = (& ffprobe -v error -select_streams v:0 -show_entries stream=codec_type -of csv=p=0 $_.FullName) -match "video"
  $hasA = (& ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 $_.FullName) -match "audio"
  if ((-not $hasV) -and $hasA) {
    $dRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $_.FullName).Trim()
    $dur  = if ($dRaw -as [double]) { [math]::Round([double]$dRaw, 1) } else { 0.0 }
    if ($dur -ge 25.0) {
      $audioPool += [PSCustomObject]@{ File = $_; Name = $_.Name; Dur = $dur; Used = $false }
    }
  }
}

Write-Host "Found $($audioPool.Count) recent audio tracks in Downloads:"
foreach ($a in $audioPool) {
  Write-Host ("  - {0,-58} ({1,6}s)" -f $a.Name, $a.Dur)
}

function Pick-Audio([string[]]$namePats, [double]$minD, [double]$maxD, [bool]$fallbackAny) {
  # Priority 1: Exact name match
  foreach ($pat in $namePats) {
    $m = $audioPool | Where-Object { (-not $_.Used) -and ($_.Name -like $pat) } | Select-Object -First 1
    if ($m) { $m.Used = $true; return $m }
  }
  # Priority 2: Known track duration range
  if ($maxD -gt 0) {
    $m = $audioPool | Where-Object { (-not $_.Used) -and ($_.Dur -ge $minD) -and ($_.Dur -le $maxD) } | Select-Object -First 1
    if ($m) { $m.Used = $true; return $m }
  }
  # Priority 3: Newest unused audio file from Downloads
  if ($fallbackAny) {
    $m = $audioPool | Where-Object { -not $_.Used } | Select-Object -First 1
    if ($m) { $m.Used = $true; return $m }
  }
  return $null
}

function Master-Bgm($item, [string]$slug) {
  $pubDir = Join-Path $repoDir "public\portals\$slug"
  New-Item -ItemType Directory -Path $pubDir -Force | Out-Null
  $outBgm = Join-Path $pubDir "bgm.mp3"
  if (-not $item) {
    if (Test-Path $outBgm) {
      Write-Host "  [$slug] Keeping existing mastered bgm.mp3"
    } else {
      Write-Warning "  [$slug] No audio track found!"
    }
    return
  }
  $dur = [double]$item.Dur
  $trimHead = if ($dur -gt 120.0) { 10.0 } elseif ($dur -gt 65.0) { 4.0 } else { 0.0 }
  $keepDur  = [math]::Max(20.0, [math]::Round($dur - $trimHead - 1.0, 2))
  $fadeAt   = [math]::Max(8.0, [math]::Round($keepDur - 1.8, 2))
  Write-Host ("  [{0}] Mastering '{1}' ({2}s, trimHead={3}s) -> bgm.mp3" -f $slug, $item.Name, $dur, $trimHead)
  & ffmpeg -y -hide_banner -loglevel warning -ss $trimHead -t $keepDur -i $item.File.FullName `
    -af "highpass=f=32,loudnorm=I=-14:TP=-1.5:LRA=8,afade=t=in:st=0:d=0.6,afade=t=out:st=${fadeAt}:d=1.8,alimiter=limit=0.88" `
    -vn -c:a libmp3lame -b:a 192k $outBgm
}

# Assign tracks deterministically: named matches first, then duration/recency for unnamed videoplayback files
$lfTrack = Pick-Audio @("*Epic No Copyright*", "*High Impact*", "*cypqGpxAX_0*") 82 88 $false
$rrTrack = Pick-Audio @("*Max Brhon*", "*Cyberpunk*", "*iqoNoU-rm14*") 210 220 $false
$smTrack = Pick-Audio @("*Mech Revolt*", "*Pd1wsmtMOH8*", "*Epic Drums*", "*TsfNsd-hLv8*") 65 73 $true
$rsTrack = Pick-Audio @("*Final Attack*", "*KoPgUohcs1g*", "*Soundridemusic*") 58 65 $true

Master-Bgm $lfTrack "line-follower"
Master-Bgm $rrTrack "robo-race"
Master-Bgm $smTrack "robo-sumo"
Master-Bgm $rsTrack "robo-soccer"

# Stage 2: Export PTS-exact 20fps WebPs + manifest.json + preview MP4s for all 4 arenas
function Parse-Ts([string]$ts) {
  $p = $ts.Split(":")
  if ($p.Length -eq 3) { return ([double]$p[0] * 3600) + ([double]$p[1] * 60) + [double]$p[2] }
  return [double]$ts
}

function Resolve-Clip([string]$dir, [string]$fileName) {
  $exact = Join-Path $dir $fileName
  if (Test-Path $exact) { return $exact }
  $stem = [System.IO.Path]::GetFileNameWithoutExtension($fileName)
  $found = Get-ChildItem -Path $dir -Filter "${stem}.*" -File | Select-Object -First 1
  if ($found) { return $found.FullName }
  throw "Missing source clip '$fileName' inside $dir"
}

Write-Host "`n=== STAGE 2/3: EXPORTING ALL 4 ARENAS (ZERO FACES, ZERO LOGOS, + BGM) ==="
$slugs = @("line-follower", "robo-soccer", "robo-race", "robo-sumo")

foreach ($slug in $slugs) {
  $manifestPath = Join-Path $repoDir "public\portals\$slug\footage.json"
  if (-not (Test-Path $manifestPath)) {
    Write-Warning "Skipping $slug (missing $manifestPath)"
    continue
  }

  Write-Host "`n--- Exporting $($slug.ToUpper()) ---"
  $cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
  $ver = if ($cfg.version) { $cfg.version } else { "v2" }
  $fps = if ($cfg.fps) { [int]$cfg.fps } else { 20 }
  $sharedGrade = $cfg.sharedGrade.ffmpegFilter

  $outBase = Join-Path $repoDir "public\portals\$slug\$ver"
  $outDesk = Join-Path $outBase "desktop"
  $outPort = Join-Path $outBase "portrait"
  $outLite = Join-Path $outBase "lite"
  $tmpDir  = Join-Path $RawDir "_tmp_final_$slug"
  New-Item -ItemType Directory -Path $outDesk, $outPort, $outLite, $tmpDir -Force | Out-Null

  $clipFiles = @()
  $shotTimings = @()
  $tCursor = 0.0

  for ($idx = 0; $idx -lt $cfg.chapters.Count; $idx++) {
    $ch = $cfg.chapters[$idx]
    $clipPath = Resolve-Clip $RawDir $ch.sourceClip

    $inSec  = Parse-Ts $ch.in
    $outSec = Parse-Ts $ch.out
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

    $vf = "trim=start=${inStr}:duration=${rawStr},${ptsExpr},fps=${fps},scale=${scaleW}:${scaleH}:force_original_aspect_ratio=increase,crop=1920:1080:(iw-ow)*${fx}:(ih-oh)*${fy},setsar=1${tweak},format=yuv420p"

    $segOut = Join-Path $tmpDir ("seg_{0:00}_{1}.mp4" -f $idx, $ch.id)
    Write-Host ("  [{0}] {1} ({2} -> {3}, {4}s @ {5}x)" -f $ch.number, $ch.name, $ch.in, $ch.out, $outDur, $slow)

    & ffmpeg -y -hide_banner -loglevel warning `
      -i $clipPath `
      -vf $vf -t $outStr -an -sn -dn `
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
    $prevCh = $cfg.chapters[$k - 1]
    $xf = if ($prevCh.xfade -and $prevCh.xfade -ne "none") { $prevCh.xfade } else { "fadeblack" }
    $xfDur = $shotTimings[$k - 1].xfNext
    if ($xfDur -le 0) { $xfDur = 0.35 }
    $offset = [math]::Round($accOffset - $xfDur, 3)
    $outLabel = if ($k -eq $clipFiles.Count - 1) { "[merged]" } else { "[x${k}]" }
    $filterLines += "${prevLabel}[c${k}]xfade=transition=${xf}:duration=${xfDur}:offset=${offset}${outLabel}"
    $prevLabel = $outLabel
    $accOffset = $offset + $shotTimings[$k].outDur
  }

  $fadeOutStart = [math]::Max(0, [math]::Round($accOffset - 0.45, 3))
  $filterLines += "[merged]${sharedGrade},vignette=PI/5,fade=t=out:st=${fadeOutStart}:d=0.45[outv]"

  $masterMp4 = Join-Path $tmpDir "master_1080p.mp4"
  $fc = $filterLines -join ";"
  & ffmpeg -y -hide_banner -loglevel warning @inputArgs -filter_complex $fc -map "[outv]" -an `
    -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p $masterMp4

  $dW = [int]$cfg.exports.desktop.width;  $dH = [int]$cfg.exports.desktop.height;  $dQ = [int]$cfg.exports.desktop.quality
  $pW = [int]$cfg.exports.portrait.width; $pH = [int]$cfg.exports.portrait.height; $pQ = [int]$cfg.exports.portrait.quality
  $lW = [int]$cfg.exports.lite.width;     $lH = [int]$cfg.exports.lite.height;     $lQ = [int]$cfg.exports.lite.quality

  Remove-Item "$outDesk\*.webp", "$outPort\*.webp", "$outLite\*.webp" -ErrorAction SilentlyContinue
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${dW}:${dH}" -c:v libwebp -quality $dQ "$outDesk\frame_%03d.webp"
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${pW}:${pH}:force_original_aspect_ratio=increase,crop=${pW}:${pH}" -c:v libwebp -quality $pQ "$outPort\frame_%03d.webp"
  & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -vf "fps=${fps},scale=${lW}:${lH}:force_original_aspect_ratio=increase,crop=${lW}:${lH}" -c:v libwebp -quality $lQ "$outLite\frame_%03d.webp"

  $frameCount = (Get-ChildItem "$outDesk\*.webp").Count
  $introSec = if ($cfg.heroIntroSeconds) { [double]$cfg.heroIntroSeconds } else { 2.2 }
  $introEndFrame = [math]::Min($frameCount - 1, [math]::Max(18, [int][math]::Round($introSec * $fps)))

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
      [math]::Min($frameCount - 1, [math]::Max($sf, [int][math]::Round(($lastShot.endT - ($lastShot.xfNext * 0.5)) * $fps)))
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

  $pubBgm  = Join-Path $repoDir "public\portals\$slug\bgm.mp3"
  $prevOut = Join-Path $previewDir "${slug}_final_preview.mp4"
  if (Test-Path $pubBgm) {
    $afadeAt = [math]::Max(0, [math]::Round($accOffset - 1.2, 2))
    & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -stream_loop -1 -i $pubBgm `
      -map 0:v:0 -map 1:a:0 -t ("{0:0.##}" -f $accOffset) `
      -af "volume=0.92,afade=t=in:st=0:d=0.5,afade=t=out:st=${afadeAt}:d=1.2,alimiter=limit=0.90" `
      -c:v copy -c:a aac -b:a 192k -shortest $prevOut
    Write-Host "  [OK] $slug ($frameCount synced frames + BGM synced -> $prevOut)"
  } else {
    Copy-Item $masterMp4 $prevOut -Force
    Write-Warning "  [WARN] $slug ($frameCount frames, NO bgm.mp3 found)"
  }
}

Write-Host "`n=== STAGE 3/3: DONE! Opening all 4 BGM-synced preview MP4s ==="
Start-Process $previewDir
