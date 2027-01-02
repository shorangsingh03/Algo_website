<#
.SYNOPSIS
  1) Retunes all 4 arena BGMs (exact drop offsets, -15 LUFS balanced headroom, smooth EQ/limiter)
  2) Re-exports clean zero-human WebP frames + manifest.json for Line Follower & Robo Sumo
  3) Re-muxes all 4 preview MP4s (keeping Robo Race & Robo Soccer visuals untouched) & opens them
#>
param(
  [string]$RawDir = "$env:USERPROFILE\Downloads\arenas-raw"
)

$ErrorActionPreference = "Stop"

$dlDir      = "$env:USERPROFILE\Downloads"
$repoDir    = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$previewDir = Join-Path $RawDir "previews_tuned"
New-Item -ItemType Directory -Path $RawDir, $previewDir -Force | Out-Null

function Find-Audio([string[]]$patterns) {
  $exts = @(".mp3", ".m4a", ".webm", ".wav", ".opus", ".aac")
  foreach ($pat in $patterns) {
    $hit = Get-ChildItem -Path $dlDir -File -ErrorAction SilentlyContinue | Where-Object {
      ($_.Name -like $pat -or $_.BaseName -like $pat) -and ($exts -contains $_.Extension.ToLower())
    } | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($hit) { return $hit }
  }
  return $null
}

function Tune-Bgm([string]$slug, $srcFile, [double]$trimHead, [string]$eqFilter) {
  if (-not $srcFile) {
    Write-Warning "[$slug] Source audio not found in Downloads - keeping existing bgm.mp3"
    return
  }
  $pubDir = Join-Path $repoDir "public\portals\$slug"
  New-Item -ItemType Directory -Path $pubDir -Force | Out-Null
  $outBgm = Join-Path $pubDir "bgm.mp3"

  $dRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $srcFile.FullName).Trim()
  $dur  = if ($dRaw -as [double]) { [double]$dRaw } else { 60.0 }
  $safeHead = if ($dur -gt ($trimHead + 22.0)) { $trimHead } else { 0.0 }
  $keepDur  = [math]::Max(18.0, [math]::Round($dur - $safeHead - 1.0, 2))
  $fadeOut  = [math]::Max(8.0, [math]::Round($keepDur - 2.0, 2))

  Write-Host ("  [{0,-13}] '{1}' | start={2}s | keep={3}s" -f $slug, $srcFile.Name, $safeHead, $keepDur)
  & ffmpeg -y -hide_banner -loglevel warning -ss $safeHead -t $keepDur -i $srcFile.FullName `
    -af "highpass=f=38,${eqFilter},loudnorm=I=-15:TP=-2.0:LRA=7,afade=t=in:st=0:d=0.65,afade=t=out:st=${fadeOut}:d=2.0,alimiter=limit=0.84" `
    -vn -c:a libmp3lame -b:a 192k $outBgm
}

Write-Host "=== STAGE 1/3: TUNING ALL 4 ARENA BGMs (DROP-SYNCED, BALANCED -15 LUFS) ==="

# 1. Line Follower: skip 28s slow siren intro on High Impact -> straight into driving pulse; tame 4.5kHz sheen
$lfAudio = Find-Audio @("*High Impact*", "*Epic No Copyright*", "*cypqGpxAX_0*")
Tune-Bgm "line-follower" $lfAudio 28.0 "treble=g=-2.5:f=4500"

# 2. Robo Race: jump to 48s bass drop on Max Brhon - Cyberpunk -> instant high-RPM motorsport energy
$rrAudio = Find-Audio @("*Max Brhon*", "*Cyberpunk*", "*iqoNoU-rm14*")
Tune-Bgm "robo-race" $rrAudio 48.0 "bass=g=-1.5:f=90,treble=g=-1.0:f=6000"

# 3. Robo Soccer: start cleanly at 0.5s on Final Attack (videoplayback (1).m4a) with controlled sub-bass
$rsAudio = Find-Audio @("*Final Attack*", "*KoPgUohcs1g*", "videoplayback (1).m4a")
Tune-Bgm "robo-soccer" $rsAudio 0.5 "bass=g=-2.0:f=85,treble=g=-1.0:f=5500"

# 4. Robo Sumo: skip 12s ambient buildup on Mech Revolt -> straight into heavy industrial mech hits
$smAudio = Find-Audio @("*Mech Revolt*", "*Pd1wsmtMOH8*", "*Epic Drums*", "videoplayback (2).m4a")
Tune-Bgm "robo-sumo" $smAudio 12.0 "bass=g=-1.5:f=95,treble=g=-1.5:f=5000"

# Stage 2: Re-export WebPs + manifest.json ONLY for the 2 visually fixed arenas (line-follower & robo-sumo)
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

Write-Host "`n=== STAGE 2/3: RE-EXPORTING CLEAN LINE FOLLOWER & ROBO SUMO VISUALS ==="
foreach ($slug in @("line-follower", "robo-sumo")) {
  $manifestPath = Join-Path $repoDir "public\portals\$slug\footage.json"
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

  Write-Host "`n--- Exporting $($slug.ToUpper()) ---"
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
  Write-Host "  [OK] Re-exported $slug ($frameCount synced frames)"
}

# Stage 3: Re-mux ALL 4 previews with their newly tuned BGMs (Robo Race & Robo Soccer visuals kept intact!)
Write-Host "`n=== STAGE 3/3: RENDERING ALL 4 TUNED PREVIEW MP4s ==="
foreach ($slug in @("line-follower", "robo-soccer", "robo-race", "robo-sumo")) {
  $masterMp4 = Join-Path $RawDir "_tmp_final_$slug\master_1080p.mp4"
  $pubBgm    = Join-Path $repoDir "public\portals\$slug\bgm.mp3"
  $prevOut   = Join-Path $previewDir "${slug}_tuned_preview.mp4"
  if (-not (Test-Path $masterMp4)) {
    Write-Warning "Missing master video for $slug at $masterMp4"
    continue
  }
  $vDurRaw = (& ffprobe -v error -show_entries format=duration -of csv=p=0 $masterMp4).Trim()
  $vDur    = if ($vDurRaw -as [double]) { [double]$vDurRaw } else { 13.2 }
  $afadeAt = [math]::Max(0, [math]::Round($vDur - 1.2, 2))
  if (Test-Path $pubBgm) {
    & ffmpeg -y -hide_banner -loglevel warning -i $masterMp4 -stream_loop -1 -i $pubBgm `
      -map 0:v:0 -map 1:a:0 -t ("{0:0.##}" -f $vDur) `
      -af "volume=0.86,afade=t=in:st=0:d=0.45,afade=t=out:st=${afadeAt}:d=1.2,alimiter=limit=0.86" `
      -c:v copy -c:a aac -b:a 192k -shortest $prevOut
    Write-Host "  [OK] $prevOut"
  }
}

Start-Process $previewDir
