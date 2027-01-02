<#
.SYNOPSIS
  1) Replaces the accidental F1 engine-revving audio in public/portals/robo-soccer/bgm.mp3
     with clean, crackle-free stadium trailer music (Final Attack / Epic Drums) mastered to -15 LUFS.
  2) Exports crisp, zero-grain (`transition=fade`, never `dissolve`!) 20fps WebP frames +
     exact non-bleeding chapterRanges in v2/manifest.json for Robo Soccer.
#>
param(
  [string]$RawDir = "$env:USERPROFILE\Downloads\arenas-raw"
)

$ErrorActionPreference = "Stop"
$dlDir   = "$env:USERPROFILE\Downloads"
$repoDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

# ------------------------------------------------------------------------------
# STAGE 1: Fix Robo Soccer BGM (SKIP videoplayback (1).m4a which is F1 engine revving!)
# ------------------------------------------------------------------------------
Write-Host "=== STAGE 1/2: FIXING ROBO SOCCER BGM (CLEAN STADIUM MUSIC, ZERO ENGINE/CRACKLE) ==="
$audExts = @(".mp3", ".m4a", ".webm", ".wav", ".opus", ".aac", ".mp4")
$rsBgmOut = Join-Path $repoDir "public\portals\robo-soccer\bgm.mp3"

function Pick-CleanSoccerAudio {
  # Priority 1: Explicit Final Attack / KoPgUohcs1g / Soundridemusic / rs_bgm
  $namedPats = @("rs_bgm*", "*Final Attack*", "*KoPgUohcs1g*", "*Soundridemusic*")
  foreach ($pat in $namedPats) {
    $hit = Get-ChildItem -Path $dlDir -File -ErrorAction SilentlyContinue | Where-Object {
      $_.Name -like $pat -and ($audExts -contains $_.Extension.ToLower())
    } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($hit) {
      $hasA = (& ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 $hit.FullName) -match "audio"
      if ($hasA) { return @{ File = $hit; StartAt = 0.5; Label = "Final Attack" } }
    }
  }
  # Priority 2: Yesterday's videoplayback (5) if it is audio-only (~60-65s Final Attack)
  $vp5 = Get-ChildItem -Path $dlDir -File -Filter "videoplayback (5)*" -ErrorAction SilentlyContinue | Where-Object {
    @(".m4a", ".mp3", ".webm", ".opus", ".wav") -contains $_.Extension.ToLower()
  } | Sort-Object LastWriteTime | Select-Object -First 1
  if ($vp5) {
    $hasV = (& ffprobe -v error -select_streams v:0 -show_entries stream=codec_type -of csv=p=0 $vp5.FullName) -match "video"
    $hasA = (& ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 $vp5.FullName) -match "audio"
    if ((-not $hasV) -and $hasA) {
      return @{ File = $vp5; StartAt = 0.5; Label = "Yesterday Audio (Final Attack)" }
    }
  }
  # Priority 3: Epic Drums (`videoplayback (2).m4a`, 67.2s) - clean percussion trailer track, zero engine revs!
  $vp2 = Get-ChildItem -Path $dlDir -File -ErrorAction SilentlyContinue | Where-Object {
    ($_.Name -like "videoplayback (2)*" -or $_.Name -like "*Epic Drums*" -or $_.Name -like "*TsfNsd-hLv8*") -and
    (@(".m4a", ".mp3", ".webm", ".opus", ".wav") -contains $_.Extension.ToLower())
  } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($vp2) {
    $hasA = (& ffprobe -v error -select_streams a:0 -show_entries stream=codec_type -of csv=p=0 $vp2.FullName) -match "audio"
    if ($hasA) { return @{ File = $vp2; StartAt = 1.0; Label = "Epic Drums Percussion" } }
  }
  return $null
}

$picked = Pick-CleanSoccerAudio
if ($picked) {
  $srcF = $picked.File
  $dRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $srcF.FullName).Trim()
  $dur  = if ($dRaw -as [double]) { [double]$dRaw } else { 60.0 }
  $st   = [double]$picked.StartAt
  $keep = [math]::Max(20.0, [math]::Round($dur - $st - 1.5, 2))
  $fout = [math]::Max(10.0, [math]::Round($keep - 2.0, 2))
  Write-Host ("  Selected [{0}]: '{1}' ({2}s) -> mastering clean -15 LUFS bgm.mp3" -f $picked.Label, $srcF.Name, [math]::Round($dur, 1))
  & ffmpeg -y -hide_banner -loglevel warning -ss $st -t $keep -i $srcF.FullName `
    -af "highpass=f=38,lowpass=f=15000,loudnorm=I=-15:TP=-2.0:LRA=7,afade=t=in:st=0:d=0.8,afade=t=out:st=${fout}:d=2.0,alimiter=limit=0.84" `
    -vn -c:a libmp3lame -b:a 192k $rsBgmOut
} else {
  Write-Warning "No alternate clean audio found in Downloads - keeping existing bgm.mp3"
}

# ------------------------------------------------------------------------------
# STAGE 2: Export Crisp, Zero-Grain (`transition=fade`) Robo Soccer Frames
# ------------------------------------------------------------------------------
Write-Host "`n=== STAGE 2/2: EXPORTING ZERO-GRAIN, EXACT-TIMING ROBO SOCCER FRAMES ==="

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

$slug = "robo-soccer"
$manifestPath = Join-Path $repoDir "public\portals\$slug\footage.json"
$cfg = Get-Content $manifestPath -Raw | ConvertFrom-Json
$ver = if ($cfg.version) { $cfg.version } else { "v2" }
$fps = if ($cfg.fps) { [int]$cfg.fps } else { 20 }
$sharedGrade = $cfg.sharedGrade.ffmpegFilter

$outBase = Join-Path $repoDir "public\portals\$slug\$ver"
$outDesk = Join-Path $outBase "desktop"
$outPort = Join-Path $outBase "portrait"
$outLite = Join-Path $outBase "lite"
$tmpDir  = Join-Path $RawDir "_tmp_clean_$slug"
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

  & ffmpeg -y -hide_banner -loglevel warning -i $clipPath -vf $vf -t $outStr -an -sn -dn `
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
  # Strictly map "dissolve" -> "fade" so FFmpeg never introduces stippled pixel grain!
  $xf = if ($prevCh.xfade -and $prevCh.xfade -ne "none" -and $prevCh.xfade -ne "dissolve") { $prevCh.xfade } else { "fade" }
  $xfDur = $shotTimings[$k - 1].xfNext
  if ($xfDur -le 0) { $xfDur = 0.35 }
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
$introSec = if ($cfg.heroIntroSeconds) { [double]$cfg.heroIntroSeconds } else { 2.38 }
$introEndFrame = [math]::Min($frameCount - 1, [math]::Max(18, [int][math]::Round($introSec * $fps)))

$orderedChapters = @()
foreach ($st in $shotTimings) {
  if ($orderedChapters -notcontains $st.chapterId) { $orderedChapters += $st.chapterId }
}

# Exact non-bleeding chapter boundaries: end strictly BEFORE the crossfade into the next chapter!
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
Write-Host "  [OK] Robo Soccer clean zero-grain frames exported ($frameCount synced frames)."
